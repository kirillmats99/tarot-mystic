import { createHmac, timingSafeEqual } from 'node:crypto';
import { createServer } from 'node:http';
import {
  checkDatabase,
  databaseConfigured,
  initializeDatabase,
  saveTelegramUser,
} from './db.js';

const PORT = Number(process.env.PORT || 3000);
const BOT_TOKEN = process.env.BOT_TOKEN;
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || 'https://lunora-xo8q.onrender.com';
const MAX_AUTH_AGE_SECONDS = 24 * 60 * 60;

function verifyTelegramInitData(initData) {
  if (!BOT_TOKEN) throw new Error('BOT_TOKEN is not configured');
  if (typeof initData !== 'string' || !initData) return null;

  const params = new URLSearchParams(initData);
  const receivedHash = params.get('hash');
  if (!receivedHash || !/^[a-f0-9]{64}$/i.test(receivedHash)) return null;

  params.delete('hash');
  const dataCheckString = [...params.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`)
    .join('\\n');

  const secretKey = createHmac('sha256', 'WebAppData').update(BOT_TOKEN).digest();
  const calculatedHash = createHmac('sha256', secretKey).update(dataCheckString).digest();
  const received = Buffer.from(receivedHash, 'hex');
  if (received.length !== calculatedHash.length || !timingSafeEqual(received, calculatedHash)) return null;

  const authDate = Number(params.get('auth_date'));
  const now = Math.floor(Date.now() / 1000);
  if (!Number.isFinite(authDate) || authDate > now + 60 || now - authDate > MAX_AUTH_AGE_SECONDS) return null;

  let user;
  try { user = JSON.parse(params.get('user') || 'null'); } catch { return null; }
  if (!user || !Number.isSafeInteger(user.id)) return null;
  return {
    id: user.id,
    first_name: user.first_name || '',
    last_name: user.last_name || null,
    username: user.username || null,
    language_code: user.language_code || null,
  };
}

function send(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(payload));
}

const server = createServer(async (req, res) => {
  const origin = req.headers.origin;
  if (origin === FRONTEND_ORIGIN) {
    res.setHeader('Access-Control-Allow-Origin', FRONTEND_ORIGIN);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  }
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    return res.end();
  }

  const url = new URL(req.url || '/', 'http://localhost');
  if (req.method === 'GET' && url.pathname === '/api/health') {
    try {
      const database = await checkDatabase();
      return send(res, 200, {
        ok: true,
        service: 'lunora-api',
        database: {
          configured: database.configured,
          connected: database.connected,
        },
      });
    } catch (error) {
      console.error('Database health check failed:', error.message);
      return send(res, 503, {
        ok: false,
        service: 'lunora-api',
        database: { configured: true, connected: false },
      });
    }
  }

  if (req.method === 'POST' && url.pathname === '/api/session/telegram') {
    let raw = '';
    for await (const chunk of req) {
      raw += chunk;
      if (raw.length > 32_768) return send(res, 413, { error: 'Request too large' });
    }

    let body;
    try { body = JSON.parse(raw || '{}'); } catch {
      return send(res, 400, { error: 'Invalid JSON' });
    }

    try {
      const user = verifyTelegramInitData(body.initData);
      if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });

      const persisted = await saveTelegramUser(user);
      return send(res, 200, { ok: true, user, persisted });
    } catch (error) {
      console.error('Telegram session error:', error.message);
      return send(res, 503, {
        error: databaseConfigured
          ? 'Database is temporarily unavailable'
          : 'Telegram authentication is not configured',
      });
    }
  }

  return send(res, 404, { error: 'Not found' });
});

async function start() {
  if (databaseConfigured) {
    await initializeDatabase();
    console.log('LUNORA PostgreSQL schema is ready');
  } else {
    console.warn('DATABASE_URL is not set; user persistence is disabled');
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`LUNORA API listening on ${PORT}`);
  });
}

start().catch((error) => {
  console.error('LUNORA API startup failed:', error);
  process.exit(1);
});
