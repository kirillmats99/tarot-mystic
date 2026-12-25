import {track,redeem,report} from './universe.js';
import { listReservedReadings } from './reservedReadings.js';
import { createHmac, timingSafeEqual, randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import {
  checkDatabase,
  databaseConfigured,
  initializeDatabase,
  saveTelegramUser,
  saveReading,
  listReadings,
  pool,
} from './db.js';
import { getReferralOverview, handleReferralStart } from './referrals.js';
import { getAdminAnalytics } from './admin.js';
import {
  createStarsInvoice,
  getPaymentCatalog,
  handlePreCheckoutQuery,
  handleSuccessfulPayment,
  getCreditBalance,
  getPaymentStatus,
  getSubscriptionStatus,
  cancelMysticPlusAutoRenewal,
  configureTelegramWebhook,
} from './payments.js';
import { getWheelStatus, spinWheel, grantDailyReadingSpin } from './wheel.js';
import { getStreakStatus, claimDailyStreak } from './streaks.js';
import { searchBirthPlaces } from './astro.js';
import { normalizePeopleProfiles } from './people.js';
import { previewPromoCode, redeemFreePromo, releasePromoReservation, listPromoCodes, createPromoCode, setPromoCodeActive } from './promos.js';
import { createRateLimiter } from './rateLimit.js';
import { buildPersonalReminder } from './reminders.js';
import { normalizeNatalChart } from './natalCharts.js';
import { STORY_IMAGE_MAX_BYTES, STORY_IMAGE_TTL_MS, isValidPngImage } from './storyMedia.js';
import { normalizeCustomSpread, normalizeLearningProgress } from './tarotAcademy.js';

const PORT = Number(process.env.PORT || 3000);
const BOT_TOKEN = process.env.BOT_TOKEN;
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || 'https://lunora-xo8q.onrender.com';
const API_PUBLIC_ORIGIN = process.env.API_PUBLIC_ORIGIN || 'https://lunora-api.onrender.com';
const rateLimiters = { support: createRateLimiter({ limit: 4, windowMs: 5 * 60_000 }), promos: createRateLimiter({ limit: 8, windowMs: 60_000 }), story: createRateLimiter({ limit: 6, windowMs: 60_000 }), invoices: createRateLimiter({ limit: 5, windowMs: 60_000 }), geocode: createRateLimiter({ limit: 12, windowMs: 60_000 }), subscriptions: createRateLimiter({ limit: 3, windowMs: 60_000 }), natalCharts: createRateLimiter({ limit: 12, windowMs: 60_000 }), userState: createRateLimiter({ limit: 20, windowMs: 60_000 }) };
function isRateLimited(res, limiter, userId, message) {
  const result = limiter.consume(userId);
  if (result.allowed) return false;
  send(res, 429, { error: message, retryAfterSeconds: Math.max(1, Math.ceil(result.retryAfterMs / 1000)) });
  return true;
}
const MAX_AUTH_AGE_SECONDS = 24 * 60 * 60;
const TELEGRAM_WEBHOOK_SECRET = process.env.TELEGRAM_WEBHOOK_SECRET;
const REMINDER_CRON_SECRET = process.env.REMINDER_CRON_SECRET;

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
    .join('\n');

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


function getZodiacSign(dateValue) {
  const [year, month, day] = dateValue.split('-').map(Number);
  if ((month === 3 && day >= 21) || (month === 4 && day <= 19)) return 'Овен';
  if ((month === 4 && day >= 20) || (month === 5 && day <= 20)) return 'Телец';
  if ((month === 5 && day >= 21) || (month === 6 && day <= 20)) return 'Близнецы';
  if ((month === 6 && day >= 21) || (month === 7 && day <= 22)) return 'Рак';
  if ((month === 7 && day >= 23) || (month === 8 && day <= 22)) return 'Лев';
  if ((month === 8 && day >= 23) || (month === 9 && day <= 22)) return 'Дева';
  if ((month === 9 && day >= 23) || (month === 10 && day <= 22)) return 'Весы';
  if ((month === 10 && day >= 23) || (month === 11 && day <= 21)) return 'Скорпион';
  if ((month === 11 && day >= 22) || (month === 12 && day <= 21)) return 'Стрелец';
  if ((month === 12 && day >= 22) || (month === 1 && day <= 19)) return 'Козерог';
  if ((month === 1 && day >= 20) || (month === 2 && day <= 18)) return 'Водолей';
  return 'Рыбы';
}

function getDateKeyInTimezone(timeZone = 'UTC', date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return values.year + '-' + values.month + '-' + values.day;
}

function isValidTimezone(timeZone) {
  if (typeof timeZone !== 'string' || !timeZone || timeZone.length > 80) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone }).format(new Date());
    return true;
  } catch {
    return false;
  }
}

function send(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(payload));
}

async function sendTelegramNotice(chatId, message) {
  if (!BOT_TOKEN || !chatId) return false;
  try {
    const response = await fetch('https://api.telegram.org/bot' + BOT_TOKEN + '/sendMessage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: String(chatId), text: message, disable_web_page_preview: true }),
      signal: AbortSignal.timeout(5000),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) {
      console.warn('Telegram support notification was not delivered:', data.description || response.status);
      return false;
    }
    return true;
  } catch (error) {
    console.warn('Telegram support notification failed:', error.message);
    return false;
  }
}


async function readRawBody(req, res, maxBytes) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > maxBytes) {
      send(res, 413, { error: 'Image is too large' });
      return null;
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks, size);
}

async function readJsonBody(req, res) {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 65_536) {
      send(res, 413, { error: 'Request too large' });
      return null;
    }
  }
  try { return JSON.parse(raw || '{}'); } catch {
    send(res, 400, { error: 'Invalid JSON' });
    return null;
  }
}

function formatReading(row) {
  return {
    id: String(row.id),
    title: row.title,
    question: row.question || '',
    spread: row.spread_id,
    tier: row.tier_stars,
    cards: row.cards,
    date: new Date(row.created_at).toLocaleString('ru-RU'),
    createdAt: row.created_at,
    personalNote: row.personal_note || '',
    isFavorite: Boolean(row.is_favorite),
  };
}

const server = createServer(async (req, res) => {
  const origin = req.headers.origin;
  if (origin === FRONTEND_ORIGIN) {
    res.setHeader('Access-Control-Allow-Origin', FRONTEND_ORIGIN);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Telegram-Init-Data');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  }
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    return res.end();
  }

  const url = new URL(req.url || '/', 'http://localhost');
  if(url.pathname==='/api/universe'){
    try{
      const user=verifyTelegramInitData(req.headers['x-telegram-init-data']);
      if(!user)return send(res,401,{error:'Сессия истекла'});
      const id=String(user.id);
      if(req.method==='POST'){
        if(isRateLimited(res,rateLimiters.promos,id,'Повтори позже'))return;
        const body=await readJsonBody(req,res);
        if(!body)return;
        if(!await redeem(pool,id,body.key))return send(res,400,{error:'Код недоступен или принадлежит тебе'});
      }else if(req.method!=='GET')return send(res,405,{});
      const {rows}=await pool.query('SELECT DISTINCT product,gift_key FROM universe_access WHERE owner_id=$1 AND recipient IS NULL AND product<>\'u_year\' ORDER BY product',[id]);
      const weekly=await pool.query("SELECT spread_id,max(title) AS title,count(*) FILTER(WHERE personal_note<>'')::int AS notes,count(*)::int AS total FROM readings WHERE telegram_user_id=$1 AND created_at>=now()-interval '7 days' GROUP BY spread_id ORDER BY total DESC",[id]);
      return send(res,200,{ok:true,items:rows,weekly:weekly.rows,plus:(await getSubscriptionStatus(id)).active,credits:await getCreditBalance(id)});
    }catch{return send(res,503,{error:'Не удалось обновить покупки'})}
  }
  if (req.method === 'POST' && url.pathname === '/api/share/story') {
    try {
      const user = verifyTelegramInitData(req.headers['x-telegram-init-data'] || '');
      if (!user) return send(res, 401, { error: 'Telegram session expired. Restart LUNORA and try again.' });
      if (isRateLimited(res, rateLimiters.story, user.id, 'Слишком много изображений. Подожди минуту и попробуй снова.')) return;
      if (!String(req.headers['content-type'] || '').toLowerCase().startsWith('image/png')) {
        return send(res, 415, { error: 'Only PNG images are accepted' });
      }
      const image = await readRawBody(req, res, STORY_IMAGE_MAX_BYTES);
      if (!image) return;
      if (!isValidPngImage(image)) {
        return send(res, 400, { error: 'Invalid PNG image' });
      }
      const id = randomUUID();
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        await client.query('SELECT pg_advisory_xact_lock(73190421)');
        await client.query('DELETE FROM story_media WHERE expires_at <= NOW()');
        await client.query(
          `DELETE FROM story_media
           WHERE id IN (
             SELECT id FROM story_media
             ORDER BY created_at DESC
             OFFSET 199
           )`,
        );
        await client.query(
          `INSERT INTO story_media (id, telegram_user_id, image, expires_at)
           VALUES ($1, $2, $3, NOW() + ($4 * INTERVAL '1 millisecond'))`,
          [id, String(user.id), image, STORY_IMAGE_TTL_MS],
        );
        await client.query('COMMIT');
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
      return send(res, 201, { ok: true, mediaUrl: API_PUBLIC_ORIGIN + '/api/share/story/' + id });
    } catch (error) {
      console.error('Story image upload failed:', error.message);
      return send(res, 503, { error: 'Не удалось подготовить изображение для истории.' });
    }
  }

  if (req.method === 'GET' && /^\/api\/share\/story\/[a-f0-9-]{36}$/i.test(url.pathname)) {
    const id = url.pathname.split('/').pop();
    try {
      const result = await pool.query(
        'SELECT image FROM story_media WHERE id = $1 AND expires_at > NOW()',
        [id],
      );
      const item = result.rows[0];
      if (!item) {
        await pool.query('DELETE FROM story_media WHERE id = $1 AND expires_at <= NOW()', [id]);
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
        return res.end('Story image expired');
      }
      res.writeHead(200, {
        'Content-Type': 'image/png',
        'Content-Length': item.image.length,
        'Cache-Control': 'public, max-age=900',
        'X-Content-Type-Options': 'nosniff'
      });
      return res.end(item.image);
    } catch (error) {
      console.error('Story image retrieval failed:', error.message);
      res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
      return res.end('Story image temporarily unavailable');
    }
  }


  if (req.method === 'POST' && url.pathname === '/api/reminders/dispatch') {
    const authorization = String(req.headers.authorization || '');
    const suppliedSecret = authorization.replace(/^Bearer\s+/i, '');
    if (!REMINDER_CRON_SECRET || suppliedSecret !== REMINDER_CRON_SECRET) {
      return send(res, 403, { error: 'Forbidden' });
    }
    try {
      await deliverDueReminders();
      return send(res, 200, { ok: true });
    } catch (error) {
      console.error('Reminder dispatch failed:', error.message);
      return send(res, 503, { error: 'Reminder dispatch failed' });
    }
  }

  if (req.method === 'POST' && url.pathname === '/api/reminders/test') {
    const body = await readJsonBody(req, res);
    if (!body) return;
    try {
      const user = verifyTelegramInitData(body.initData);
      if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
      const adminId = process.env.ADMIN_TELEGRAM_ID;
      if (!adminId || String(user.id) !== String(adminId)) return send(res, 403, { error: 'Forbidden' });
      if (!BOT_TOKEN) return send(res, 503, { error: 'Telegram bot is not configured' });
      const profileResult = pool
        ? await pool.query('SELECT display_name, birth_date, zodiac_sign, reminder_timezone FROM users WHERE telegram_id = $1 LIMIT 1', [String(user.id)])
        : { rows: [] };
      const profile = profileResult.rows[0] || {};
      const response = await fetch('https://api.telegram.org/bot' + BOT_TOKEN + '/sendMessage', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: String(user.id), text: '🧪 ТЕСТ ПЕРСОНАЛЬНОГО НАПОМИНАНИЯ\n\n' + buildPersonalReminder({ ...profile, reminder_timezone: profile.reminder_timezone || 'UTC' }), reply_markup: { inline_keyboard: [[{ text: 'Открыть мой космос', web_app: { url: 'https://lunora-xo8q.onrender.com' } }]] } })
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.ok) {
        console.warn('Telegram test reminder failed:', result.description || response.status);
        return send(res, 502, { error: 'Telegram не смог доставить тестовое сообщение. Открой бота и нажми Start, затем повтори.' });
      }
      return send(res, 200, { ok: true });
    } catch (error) {
      console.error('Test reminder failed:', error.message);
      return send(res, 503, { error: 'Не удалось отправить тестовое напоминание.' });
    }
  }
  if (req.method === 'GET' && url.pathname === '/api/reminders') {
    try {
      const user = verifyTelegramInitData(req.headers['x-telegram-init-data'] || url.searchParams.get('initData') || '');
      if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
      const result = await pool.query(
        "SELECT reminder_enabled, to_char(reminder_time, 'HH24:MI') AS reminder_time, reminder_timezone FROM users WHERE telegram_id = $1",
        [String(user.id)]
      );
      const row = result.rows[0] || {};
      return send(res, 200, { ok: true, reminder: {
        enabled: Boolean(row.reminder_enabled), time: row.reminder_time || '09:00', timezone: row.reminder_timezone || 'UTC'
      }});
    } catch (error) {
      console.error('Reminder settings load failed:', error.message);
      return send(res, 503, { error: 'Reminder settings are temporarily unavailable' });
    }
  }

  if (req.method === 'PUT' && url.pathname === '/api/reminders') {
    const body = await readJsonBody(req, res);
    if (!body) return;
    try {
      const user = verifyTelegramInitData(body.initData);
      if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
      if (typeof body.enabled !== 'boolean') return send(res, 400, { error: 'Invalid reminder setting' });
      const time = typeof body.time === 'string' ? body.time : '09:00';
      const timezone = typeof body.timezone === 'string' ? body.timezone : 'UTC';
      if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time) || timezone.length > 80) return send(res, 400, { error: 'Invalid reminder time or timezone' });
      try { new Intl.DateTimeFormat('en-US', { timeZone: timezone }).format(new Date()); }
      catch { return send(res, 400, { error: 'Invalid timezone' }); }
      const result = await pool.query(
        `UPDATE users SET reminder_enabled = $2, reminder_time = $3::time, reminder_timezone = $4,
          next_reminder_at = CASE WHEN $2 THEN
            CASE WHEN (((NOW() AT TIME ZONE $4)::date + $3::time) AT TIME ZONE $4) <= NOW()
              THEN ((((NOW() AT TIME ZONE $4)::date + 1) + $3::time) AT TIME ZONE $4)
              ELSE (((NOW() AT TIME ZONE $4)::date + $3::time) AT TIME ZONE $4)
            END
          ELSE NULL END,
          updated_at = NOW()
         WHERE telegram_id = $1
         RETURNING reminder_enabled, to_char(reminder_time, 'HH24:MI') AS reminder_time, reminder_timezone`,
        [String(user.id), body.enabled, time, timezone]
      );
      const row = result.rows[0] || {};
      return send(res, 200, { ok: true, reminder: {
        enabled: Boolean(row.reminder_enabled), time: row.reminder_time || time, timezone: row.reminder_timezone || timezone
      }});
    } catch (error) {
      console.error('Reminder settings save failed:', error.message);
      return send(res, 503, { error: 'Не удалось сохранить напоминание.' });
    }
  }

  if (req.method === 'GET' && url.pathname === '/api/admin/access') {
    const user = verifyTelegramInitData(req.headers['x-telegram-init-data'] || url.searchParams.get('initData') || '');
    if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
    const adminId = process.env.ADMIN_TELEGRAM_ID;
    return send(res, 200, { ok: true, allowed: Boolean(adminId && String(user.id) === String(adminId)) });
  }

  if (req.method === 'GET' && url.pathname === '/api/admin/broadcast') {
    try {
      const user = verifyTelegramInitData(req.headers['x-telegram-init-data'] || url.searchParams.get('initData') || '');
      if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
      const adminId = process.env.ADMIN_TELEGRAM_ID;
      if (!adminId || String(user.id) !== String(adminId)) return send(res, 403, { error: 'Forbidden' });
      const campaignId = 'daily-card-invite-2026-12';
      const [audience, progress, campaign] = await Promise.all([
        pool.query('SELECT COUNT(*)::int AS total FROM users'),
        pool.query(`SELECT COUNT(*) FILTER (WHERE status='sent')::int AS sent,
          COUNT(*) FILTER (WHERE status='failed')::int AS failed,
          COUNT(*) FILTER (WHERE status='pending')::int AS remaining
          FROM broadcast_deliveries WHERE campaign_id=$1`, [campaignId]),
        pool.query('SELECT EXISTS (SELECT 1 FROM broadcast_campaigns WHERE campaign_id=$1) AS started', [campaignId]),
      ]);
      const p = progress.rows[0] || {};
      const total = Number(audience.rows[0]?.total || 0);
      const started = Boolean(campaign.rows[0]?.started);
      const pending = Number(p.remaining || 0);
      return send(res, 200, { ok: true, campaignId, audience: total,
        sent: Number(p.sent || 0), failed: Number(p.failed || 0),
        remaining: started ? pending : total, started });
    } catch (error) {
      console.error('Broadcast preview failed:', error.message);
      return send(res, 503, { error: 'Не удалось подготовить рассылку.' });
    }
  }

  if (req.method === 'POST' && url.pathname === '/api/admin/broadcast/send') {
    const body = await readJsonBody(req, res);
    if (!body) return;
    try {
      const user = verifyTelegramInitData(body.initData);
      if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
      const adminId = process.env.ADMIN_TELEGRAM_ID;
      if (!adminId || String(user.id) !== String(adminId)) return send(res, 403, { error: 'Forbidden' });
      if (body.campaignId !== 'daily-card-invite-2026-12' || body.confirm !== true) {
        return send(res, 400, { error: 'Требуется явное подтверждение рассылки.' });
      }
      if (!pool || !BOT_TOKEN) return send(res, 503, { error: 'Рассылка временно недоступна.' });
      const campaignId = body.campaignId;
      await pool.query(`INSERT INTO broadcast_campaigns (campaign_id, title, created_by)
        VALUES ($1, 'Открой Карту дня', $2) ON CONFLICT (campaign_id) DO NOTHING`, [campaignId, String(user.id)]);
      await pool.query(`INSERT INTO broadcast_deliveries (campaign_id, telegram_user_id)
        SELECT $1, telegram_id FROM users ON CONFLICT DO NOTHING`, [campaignId]);
      const batch = await pool.query(`SELECT d.telegram_user_id, u.language_code
        FROM broadcast_deliveries d JOIN users u ON u.telegram_id=d.telegram_user_id
        WHERE d.campaign_id=$1 AND d.status='pending'
        ORDER BY d.telegram_user_id LIMIT 50`, [campaignId]);
      let sentNow = 0;
      let failedNow = 0;
      for (const recipient of batch.rows) {
        const english = String(recipient.language_code || '').toLowerCase().startsWith('en');
        const message = english
          ? '🌙 Today, the cards have a message for you.\n\nOne card can help you look at familiar things from a new perspective. What deserves your attention today? What might be worth noticing?\n\n✨ Open LUNORA and reveal your Card of the Day. Your journey begins with one card.'
          : '🌙 Сегодня карты приготовили для тебя послание.\n\nОдна карта поможет взглянуть на привычные вещи под другим углом. Что сегодня стоит заметить? На что обратить внимание?\n\n✨ Загляни в LUNORA и открой свою Карту дня. Твой путь начинается с одной карты.';
        let status = 'failed';
        let errorText = null;
        try {
          const response = await fetch('https://api.telegram.org/bot' + BOT_TOKEN + '/sendMessage', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              chat_id: String(recipient.telegram_user_id),
              text: message,
              disable_web_page_preview: true,
              reply_markup: { inline_keyboard: [[{ text: english ? 'Open Card of the Day' : 'Открыть Карту дня', web_app: { url: FRONTEND_ORIGIN } }]] },
            }),
            signal: AbortSignal.timeout(8000),
          });
          const result = await response.json().catch(() => ({}));
          if (response.ok && result.ok) status = 'sent';
          else errorText = String(result.description || 'Telegram delivery failed').slice(0, 300);
        } catch (error) {
          errorText = String(error.message || 'Network error').slice(0, 300);
        }
        await pool.query(`UPDATE broadcast_deliveries SET status=$3, error=$4,
          sent_at=CASE WHEN $3='sent' THEN NOW() ELSE NULL END
          WHERE campaign_id=$1 AND telegram_user_id=$2`,
          [campaignId, String(recipient.telegram_user_id), status, errorText]);
        if (status === 'sent') sentNow += 1;
        else failedNow += 1;
        await new Promise(resolve => setTimeout(resolve, 45));
      }
      const totals = await pool.query(`SELECT COUNT(*) FILTER (WHERE status='sent')::int AS sent,
        COUNT(*) FILTER (WHERE status='failed')::int AS failed,
        COUNT(*) FILTER (WHERE status='pending')::int AS remaining
        FROM broadcast_deliveries WHERE campaign_id=$1`, [campaignId]);
      const t = totals.rows[0] || {};
      return send(res, 200, { ok: true, sentNow, failedNow, sent: Number(t.sent || 0),
        failed: Number(t.failed || 0), remaining: Number(t.remaining || 0) });
    } catch (error) {
      console.error('Admin broadcast failed:', error.message);
      return send(res, 503, { error: 'Не удалось выполнить рассылку. Проверь состояние и повтори попытку.' });
    }
  }

  if (req.method === 'GET' && url.pathname === '/api/admin/analytics') {
    try {
      const user = verifyTelegramInitData(req.headers['x-telegram-init-data'] || url.searchParams.get('initData') || '');
      if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
      const adminId = process.env.ADMIN_TELEGRAM_ID;
      if (!adminId || String(user.id) !== String(adminId)) return send(res, 403, { error: 'Forbidden' });
      const analytics = await getAdminAnalytics();
      analytics.channels=(await pool.query(report)).rows;
      return send(res, 200, { ok: true, analytics });
    } catch (error) {
      console.error('Admin analytics failed:', error.message);
      return send(res, 503, { error: 'Admin analytics are temporarily unavailable' });
    }
  }

  if (req.method === 'POST' && /^\/api\/support\/tickets\/\d+\/messages$/.test(url.pathname)) {
    const body = await readJsonBody(req, res);
    if (!body) return;
    try {
      const user = verifyTelegramInitData(body.initData);
      if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
      if (isRateLimited(res, rateLimiters.support, user.id, 'Слишком много сообщений. Попробуй позже.')) return;
      const ticketId = Number(url.pathname.split('/')[4]);
      const message = typeof body.message === 'string' ? body.message.trim() : '';
      if (!Number.isSafeInteger(ticketId) || ticketId <= 0 || message.length < 10 || message.length > 3000) {
        return send(res, 400, { error: 'Сообщение должно содержать от 10 до 3000 символов.' });
      }
      const ticket = await pool.query(
        'SELECT id, subject, status FROM support_tickets WHERE id = $1 AND telegram_user_id = $2 LIMIT 1',
        [ticketId, String(user.id)]
      );
      if (!ticket.rowCount) return send(res, 404, { error: 'Обращение не найдено.' });
      if (ticket.rows[0].status === 'closed') return send(res, 409, { error: 'Обращение закрыто. Создай новое, если вопрос остался.' });
      await pool.query(
        "INSERT INTO support_messages (ticket_id, sender_role, sender_telegram_id, message) VALUES ($1, 'user', $2, $3)",
        [ticketId, String(user.id), message]
      );
      await pool.query(
        "UPDATE support_tickets SET status = 'new', updated_at = NOW() WHERE id = $1",
        [ticketId]
      );
      await sendTelegramNotice(process.env.ADMIN_TELEGRAM_ID,
        'Новое сообщение в поддержке LUNORA\nОбращение #' + ticketId + ' · ' + ticket.rows[0].subject +
        '\nПользователь: ' + (user.username ? '@' + user.username : user.first_name || user.id) +
        '\n\n' + message.slice(0, 2500));
      return send(res, 201, { ok: true });
    } catch (error) {
      console.error('Support reply failed:', error.message);
      return send(res, 503, { error: 'Не удалось отправить сообщение. Попробуй позже.' });
    }
  }

  if (req.method === 'POST' && url.pathname === '/api/admin/mystic-plus/grant-self') {
    const body = await readJsonBody(req, res);
    if (!body) return;
    try {
      const user = verifyTelegramInitData(body.initData);
      if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
      const adminId = process.env.ADMIN_TELEGRAM_ID;
      if (!adminId || String(user.id) !== String(adminId)) return send(res, 403, { error: 'Forbidden' });
      if (!pool) return send(res, 503, { error: 'Database is not configured' });
      const result = await pool.query(
        `INSERT INTO subscriptions
          (telegram_user_id, plan_code, status, starts_at, expires_at, credits_remaining, last_daily_credit_date, last_payment_at, auto_renew)
         VALUES ($1, 'mystic_plus', 'active', NOW(), NOW() + INTERVAL '30 days', 0, NULL, NULL, FALSE)
         RETURNING expires_at`,
        [String(user.id)],
      );
      return send(res, 200, { ok: true, expiresAt: result.rows[0].expires_at });
    } catch (error) {
      console.error('Admin MYSTIC PLUS grant failed:', error.message);
      return send(res, 503, { error: 'Не удалось выдать MYSTIC PLUS.' });
    }
  }

  if (req.method === 'GET' && url.pathname === '/api/support/tickets') {
    try {
      const user = verifyTelegramInitData(req.headers['x-telegram-init-data'] || url.searchParams.get('initData') || '');
      if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
      const result = await pool.query(
        `SELECT t.id, t.subject, t.status, t.created_at AS "createdAt", t.updated_at AS "updatedAt",
          COALESCE(json_agg(json_build_object(
            'id', m.id, 'senderRole', m.sender_role, 'message', m.message, 'createdAt', m.created_at
          ) ORDER BY m.created_at) FILTER (WHERE m.id IS NOT NULL), '[]'::json) AS messages
         FROM support_tickets t
         LEFT JOIN support_messages m ON m.ticket_id = t.id
         WHERE t.telegram_user_id = $1
         GROUP BY t.id
         ORDER BY t.updated_at DESC
         LIMIT 50`,
        [String(user.id)]
      );
      return send(res, 200, { ok: true, tickets: result.rows });
    } catch (error) {
      console.error('Support tickets load failed:', error.message);
      return send(res, 503, { error: 'Не удалось загрузить обращения.' });
    }
  }

  if (req.method === 'POST' && url.pathname === '/api/support/tickets') {
    const body = await readJsonBody(req, res);
    if (!body) return;
    try {
      const user = verifyTelegramInitData(body.initData);
      if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
      if (isRateLimited(res, rateLimiters.support, user.id, 'Слишком много обращений. Попробуй позже.')) return;
      const subject = typeof body.subject === 'string' ? body.subject.trim().slice(0, 100) : '';
      const message = typeof body.message === 'string' ? body.message.trim() : '';
      if (subject.length < 3 || message.length < 10 || message.length > 3000) {
        return send(res, 400, { error: 'Укажи тему (от 3 символов) и сообщение (от 10 до 3000 символов).' });
      }
      const ticket = await pool.query(
        'INSERT INTO support_tickets (telegram_user_id, subject) VALUES ($1, $2) RETURNING id, subject, status, created_at AS "createdAt", updated_at AS "updatedAt"',
        [String(user.id), subject]
      );
      await pool.query(
        "INSERT INTO support_messages (ticket_id, sender_role, sender_telegram_id, message) VALUES ($1, 'user', $2, $3)",
        [ticket.rows[0].id, String(user.id), message]
      );
      await sendTelegramNotice(process.env.ADMIN_TELEGRAM_ID,
        'Новое обращение в поддержку LUNORA\n#' + ticket.rows[0].id + ' · ' + subject +
        '\nПользователь: ' + (user.username ? '@' + user.username : user.first_name || user.id) +
        '\n\n' + message.slice(0, 2500));
      return send(res, 201, { ok: true, ticket: { ...ticket.rows[0], messages: [{ senderRole: 'user', message }] } });
    } catch (error) {
      console.error('Support ticket create failed:', error.message);
      return send(res, 503, { error: 'Не удалось отправить обращение. Попробуй позже.' });
    }
  }

  if (req.method === 'GET' && url.pathname === '/api/admin/support') {
    try {
      const user = verifyTelegramInitData(req.headers['x-telegram-init-data'] || url.searchParams.get('initData') || '');
      if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
      const adminId = process.env.ADMIN_TELEGRAM_ID;
      if (!adminId || String(user.id) !== String(adminId)) return send(res, 403, { error: 'Forbidden' });
      const result = await pool.query(
        `SELECT t.id, t.telegram_user_id AS "telegramUserId", t.subject, t.status,
          t.created_at AS "createdAt", t.updated_at AS "updatedAt",
          COALESCE(u.display_name, NULLIF(u.first_name, ''), 'Пользователь') AS "userName",
          u.username,
          COALESCE(json_agg(json_build_object(
            'id', m.id, 'senderRole', m.sender_role, 'message', m.message, 'createdAt', m.created_at
          ) ORDER BY m.created_at) FILTER (WHERE m.id IS NOT NULL), '[]'::json) AS messages
         FROM support_tickets t
         LEFT JOIN users u ON u.telegram_id = t.telegram_user_id
         LEFT JOIN support_messages m ON m.ticket_id = t.id
         GROUP BY t.id, u.display_name, u.first_name, u.username
         ORDER BY CASE t.status WHEN 'new' THEN 0 WHEN 'in_progress' THEN 1 WHEN 'answered' THEN 2 ELSE 3 END,
           t.updated_at DESC
         LIMIT 100`
      );
      return send(res, 200, { ok: true, tickets: result.rows });
    } catch (error) {
      console.error('Admin support list failed:', error.message);
      return send(res, 503, { error: 'Не удалось загрузить обращения поддержки.' });
    }
  }

  if (req.method === 'PATCH' && url.pathname.startsWith('/api/admin/support/')) {
    const body = await readJsonBody(req, res);
    if (!body) return;
    try {
      const user = verifyTelegramInitData(body.initData);
      if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
      const adminId = process.env.ADMIN_TELEGRAM_ID;
      if (!adminId || String(user.id) !== String(adminId)) return send(res, 403, { error: 'Forbidden' });
      const ticketId = Number(url.pathname.split('/').pop());
      const reply = typeof body.reply === 'string' ? body.reply.trim() : '';
      const status = typeof body.status === 'string' ? body.status : (reply ? 'answered' : '');
      if (!Number.isSafeInteger(ticketId) || ticketId <= 0 ||
          (status && !['new', 'in_progress', 'answered', 'closed'].includes(status)) ||
          reply.length > 3000) {
        return send(res, 400, { error: 'Некорректные данные обращения.' });
      }
      const existing = await pool.query('SELECT id FROM support_tickets WHERE id = $1', [ticketId]);
      if (!existing.rows.length) return send(res, 404, { error: 'Обращение не найдено.' });
      if (reply.length < 10 && reply.length > 0) return send(res, 400, { error: 'Ответ должен содержать не менее 10 символов.' });
      if (reply) {
        await pool.query(
          "INSERT INTO support_messages (ticket_id, sender_role, sender_telegram_id, message) VALUES ($1, 'admin', $2, $3)",
          [ticketId, String(user.id), reply]
        );
        const owner = await pool.query('SELECT telegram_user_id, subject FROM support_tickets WHERE id = $1', [ticketId]);
        if (owner.rows[0]) {
          await sendTelegramNotice(owner.rows[0].telegram_user_id,
            'Ответ поддержки LUNORA · обращение #' + ticketId + '\n' + owner.rows[0].subject +
            '\n\n' + reply.slice(0, 2500));
        }
      }
      if (status) {
        await pool.query('UPDATE support_tickets SET status = $2, updated_at = NOW() WHERE id = $1', [ticketId, status]);
      } else {
        await pool.query('UPDATE support_tickets SET updated_at = NOW() WHERE id = $1', [ticketId]);
      }
      return send(res, 200, { ok: true });
    } catch (error) {
      console.error('Admin support update failed:', error.message);
      return send(res, 503, { error: 'Не удалось обновить обращение.' });
    }
  }

  if (req.method === 'POST' && url.pathname === '/api/promos/preview') {
    const body = await readJsonBody(req, res);
    if (!body) return;
    try {
      const user = verifyTelegramInitData(body.initData);
      if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
      if (isRateLimited(res, rateLimiters.promos, user.id, 'Слишком много попыток. Попробуй позже.')) return;
      const promo = await previewPromoCode(user.id, body.code);
      return send(res, 200, { ok: true, promo });
    } catch (error) {
      return send(res, 400, { error: error.message || 'Не удалось проверить промокод.' });
    }
  }

  if (req.method === 'POST' && url.pathname === '/api/promos/redeem') {
    const body = await readJsonBody(req, res);
    if (!body) return;
    try {
      const user = verifyTelegramInitData(body.initData);
      if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
      if (isRateLimited(res, rateLimiters.promos, user.id, 'Слишком много попыток. Попробуй позже.')) return;
      const result = await redeemFreePromo(user.id, body.code);
      return send(res, 200, { ok: true, ...result });
    } catch (error) {
      return send(res, 400, { error: error.message || 'Не удалось активировать промокод.' });
    }
  }

  if (req.method === 'POST' && url.pathname === '/api/promos/release') {
    const body = await readJsonBody(req, res);
    if (!body) return;
    try {
      const user = verifyTelegramInitData(body.initData);
      if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
      await releasePromoReservation(body.payload, user.id);
      return send(res, 200, { ok: true });
    } catch (error) {
      return send(res, 400, { error: 'Не удалось освободить промокод.' });
    }
  }

  if (req.method === 'GET' && url.pathname === '/api/admin/promos') {
    try {
      const user = verifyTelegramInitData(req.headers['x-telegram-init-data'] || url.searchParams.get('initData') || '');
      if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
      const adminId = process.env.ADMIN_TELEGRAM_ID;
      if (!adminId || String(user.id) !== String(adminId)) return send(res, 403, { error: 'Forbidden' });
      return send(res, 200, { ok: true, promos: await listPromoCodes() });
    } catch (error) {
      console.error('Admin promo list failed:', error.message);
      return send(res, 503, { error: 'Не удалось загрузить промокоды.' });
    }
  }

  if (req.method === 'POST' && url.pathname === '/api/admin/promos') {
    const body = await readJsonBody(req, res);
    if (!body) return;
    try {
      const user = verifyTelegramInitData(body.initData);
      if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
      const adminId = process.env.ADMIN_TELEGRAM_ID;
      if (!adminId || String(user.id) !== String(adminId)) return send(res, 403, { error: 'Forbidden' });
      await createPromoCode(body);
      return send(res, 201, { ok: true, promos: await listPromoCodes() });
    } catch (error) {
      return send(res, 400, { error: error.message || 'Не удалось создать промокод.' });
    }
  }

  if (req.method === 'PATCH' && url.pathname.startsWith('/api/admin/promos/')) {
    const body = await readJsonBody(req, res);
    if (!body) return;
    try {
      const user = verifyTelegramInitData(body.initData);
      if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
      const adminId = process.env.ADMIN_TELEGRAM_ID;
      if (!adminId || String(user.id) !== String(adminId)) return send(res, 403, { error: 'Forbidden' });
      const id = url.pathname.split('/').pop();
      const promo = await setPromoCodeActive(id, body.active);
      return send(res, 200, { ok: true, promo, promos: await listPromoCodes() });
    } catch (error) {
      return send(res, 400, { error: error.message || 'Не удалось изменить промокод.' });
    }
  }

  if (req.method === 'POST' && url.pathname === '/api/telegram/webhook') {
    if (!TELEGRAM_WEBHOOK_SECRET ||
        req.headers['x-telegram-bot-api-secret-token'] !== TELEGRAM_WEBHOOK_SECRET) {
      return send(res, 403, { error: 'Forbidden' });
    }
    const update = await readJsonBody(req, res);
    if (!update) return;
    try {
      if (update.pre_checkout_query) {
        await handlePreCheckoutQuery(update.pre_checkout_query);
      } else if (update.message?.successful_payment) {
        await handleSuccessfulPayment(update.message.from.id, update.message.successful_payment);
      } else if (update.message?.text?.startsWith('/start')) {
        const startPayload = update.message.text.trim().split(/\s+/, 2)[1] || '';
        const referralMatch = startPayload.match(/^ref_([a-f0-9]{12})$/i);
        await handleReferralStart(update.message, referralMatch?.[1] || '');
        await track(pool,update.message.from.id,startPayload,false).catch(()=>{});
      }
      return send(res, 200, { ok: true });
    } catch (error) {
      console.error('Telegram payment webhook failed:', error.message);
      return send(res, 500, { error: 'Webhook processing failed' });
    }
  }

  if (req.method === 'GET' && url.pathname === '/api/payments/catalog') {
    return send(res, 200, {
      ok: true,
      paymentMethods: ['telegram_stars'],
      products: getPaymentCatalog(),
    });
  }

  if (req.method === 'POST' && url.pathname === '/api/payments/invoice') {
    const body = await readJsonBody(req, res);
    if (!body) return;
    try {
      const user = verifyTelegramInitData(body.initData);
      if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
      if (isRateLimited(res, rateLimiters.invoices, user.id, 'Слишком много запросов на оплату. Подожди минуту.')) return;
      const invoice = await createStarsInvoice(user.id, body.productCode, body.promoCode || '');
      return send(res, 200, { ok: true, ...invoice });
    } catch (error) {
      console.error('Stars invoice creation failed:', error.message);
      return send(res, 400, { error: 'Не удалось создать счёт. Попробуй ещё раз.' });
    }
  }

  if (req.method === 'GET' && url.pathname === '/api/payments/status') {
    try {
      const user = verifyTelegramInitData(req.headers['x-telegram-init-data'] || url.searchParams.get('initData') || '');
      if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
      const payload = url.searchParams.get('payload') || '';
      if (!payload || payload.length > 100) return send(res, 400, { error: 'Invalid payment payload' });
      const payment = await getPaymentStatus(user.id, payload);
      if (!payment) return send(res, 404, { error: 'Payment not found' });
      return send(res, 200, { ok: true, payment, credits: await getCreditBalance(user.id) });
    } catch (error) {
      console.error('Stars payment status failed:', error.message);
      return send(res, 503, { error: 'Payment status is temporarily unavailable' });
    }
  }

  if (req.method === 'GET' && url.pathname === '/api/readings/reserved') {
    try {
      const user = verifyTelegramInitData(req.headers['x-telegram-init-data'] || '');
      if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
      const reservations = await listReservedReadings(pool, user.id);
      return send(res, 200, { ok: true, reservations });
    } catch {
      return send(res, 503, { error: 'Reserved readings are temporarily unavailable' });
    }
  }

  if (req.method === 'POST' && url.pathname === '/api/credits/use') {
    const body = await readJsonBody(req, res);
    if (!body) return;
    try {
      const user = verifyTelegramInitData(body.initData);
      if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
      const allowedSpreads = new Set(['love', 'past', 'money', 'choice', 'cross']);
      const spreadId = body.spreadId;
      const customMatch = typeof spreadId === 'string' ? spreadId.match(/^custom_([0-9a-f-]{36})$/i) : null;
      let customSpreadAllowed = false;
      if (customMatch) {
        const owned = await pool.query('SELECT id FROM custom_spreads WHERE id = $1 AND telegram_user_id = $2', [customMatch[1], String(user.id)]);
        customSpreadAllowed = owned.rowCount > 0;
      }
      const tier = Number(body.tier);
      const preferPaidCredit = body.preferPaidCredit === true;
      const useSubscriptionDaily = body.useSubscriptionDaily === true;
      if (!(allowedSpreads.has(spreadId) || customSpreadAllowed) || ![50, 99, 149].includes(tier)) {
        return send(res, 400, { error: 'Invalid reading selection' });
      }
      if (tier > 50 && !preferPaidCredit && !(tier === 99 && useSubscriptionDaily)) {
        return send(res, 409, { error: 'Глубокий и премиальный уровни требуют отдельной оплаты или доступного дневного расклада MYSTIC PLUS.' });
      }
      if (useSubscriptionDaily && (tier !== 99 || preferPaidCredit)) {
        return send(res, 400, { error: 'MYSTIC PLUS daily allowance is available for Deep readings only' });
      }
      if (preferPaidCredit && (typeof body.paymentPayload !== 'string' || !body.paymentPayload || body.paymentPayload.length > 100)) {
        return send(res, 400, { error: 'A verified payment is required for this reading tier' });
      }

      const client = await pool.connect();
      const claimToken = randomUUID();
      try {
        await client.query('BEGIN');
        let paymentTransactionId = null;

        if (preferPaidCredit) {
          const payment = await client.query(
            `SELECT id FROM payment_transactions
             WHERE telegram_user_id = $1 AND invoice_payload = $2
               AND product_code = $3 AND status = 'paid'
             FOR UPDATE`,
            [String(user.id), body.paymentPayload, `reading_${tier}`],
          );
          if (!payment.rowCount) {
            await client.query('ROLLBACK');
            return send(res, 409, { error: 'Платёж за этот уровень ещё не подтверждён или уже использован.' });
          }
          paymentTransactionId = payment.rows[0].id;
          const previousClaim = await client.query(
            'SELECT claim_token, status, spread_id, tier_stars FROM reading_claims WHERE payment_transaction_id = $1 LIMIT 1 FOR UPDATE',
            [paymentTransactionId],
          );
          if (previousClaim.rowCount) {
            const existing = previousClaim.rows[0];
            if (existing.status === 'reserved' && existing.spread_id === spreadId && Number(existing.tier_stars) === tier) {
              await client.query('COMMIT');
              return send(res, 200, { ok: true, balance: await getCreditBalance(user.id), claimToken: existing.claim_token });
            }
            await client.query('ROLLBACK');
            return send(res, 409, { error: 'Этот платёж уже использован для расклада.' });
          }
          const paidCredit = await client.query(
            `UPDATE user_credits SET balance = balance - 1, updated_at = NOW()
             WHERE telegram_user_id = $1 AND balance > 0 RETURNING balance`,
            [String(user.id)],
          );
          if (!paidCredit.rowCount) {
            await client.query('ROLLBACK');
            return send(res, 409, { error: 'Оплата подтверждена, но кредит ещё не зачислен. Повтори попытку через несколько секунд.' });
          }
        } else if (useSubscriptionDaily) {
          const sub = await client.query(
            `SELECT id FROM subscriptions
             WHERE telegram_user_id = $1 AND plan_code = 'mystic_plus'
               AND status = 'active' AND expires_at > NOW()
               AND (last_daily_credit_date IS NULL OR last_daily_credit_date < (NOW() AT TIME ZONE 'UTC')::date)
             ORDER BY expires_at DESC LIMIT 1 FOR UPDATE`,
            [String(user.id)],
          );
          if (!sub.rowCount) {
            await client.query('ROLLBACK');
            return send(res, 409, { error: 'Сегодняшний глубокий расклад MYSTIC PLUS уже использован или подписка неактивна.' });
          }
          await client.query(
            `UPDATE subscriptions
             SET last_daily_credit_date = (NOW() AT TIME ZONE 'UTC')::date, updated_at = NOW()
             WHERE id = $1`,
            [sub.rows[0].id],
          );
        } else {
          const sub = await client.query(
            `SELECT id FROM subscriptions
             WHERE telegram_user_id = $1 AND plan_code = 'mystic_plus'
               AND status = 'active' AND expires_at > NOW()
               AND (last_daily_credit_date IS NULL OR last_daily_credit_date < (NOW() AT TIME ZONE 'UTC')::date)
             ORDER BY expires_at DESC LIMIT 1 FOR UPDATE`,
            [String(user.id)],
          );
          if (sub.rowCount) {
            await client.query(
              `UPDATE subscriptions
               SET last_daily_credit_date = (NOW() AT TIME ZONE 'UTC')::date, updated_at = NOW()
               WHERE id = $1`,
              [sub.rows[0].id],
            );
          } else {
            const wheelCredit = await client.query(
              `SELECT id FROM wheel_rewards
               WHERE telegram_user_id = $1 AND reward_type = 'free_reading' AND used_at IS NULL
               ORDER BY created_at ASC LIMIT 1 FOR UPDATE`,
              [String(user.id)],
            );
            if (wheelCredit.rowCount) {
              await client.query('UPDATE wheel_rewards SET used_at = NOW() WHERE id = $1', [wheelCredit.rows[0].id]);
            }
            const result = await client.query(
              `UPDATE user_credits SET balance = balance - 1, updated_at = NOW()
               WHERE telegram_user_id = $1 AND balance > 0 RETURNING balance`,
              [String(user.id)],
            );
            if (!result.rowCount) {
              await client.query('ROLLBACK');
              return send(res, 409, { error: 'No reading credits available' });
            }
          }
        }

        await client.query(
          `INSERT INTO reading_claims
            (claim_token, telegram_user_id, spread_id, tier_stars, payment_transaction_id)
           VALUES ($1, $2, $3, $4, $5)`,
          [claimToken, String(user.id), spreadId, tier, paymentTransactionId],
        );
        await client.query('COMMIT');
        return send(res, 200, { ok: true, balance: await getCreditBalance(user.id), claimToken });
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    } catch (error) {
      console.error('Credit use failed:', error.message);
      return send(res, 503, { error: 'Could not activate this reading' });
    }
  }


  if (req.method === 'GET' && url.pathname === '/api/tarot/academy/access') {
    try {
      const user = verifyTelegramInitData(req.headers['x-telegram-init-data'] || url.searchParams.get('initData') || '');
      if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
      const result = await pool.query(
        `SELECT EXISTS (
           SELECT 1 FROM subscriptions
           WHERE telegram_user_id = $1 AND plan_code = 'mystic_plus'
             AND status = 'active' AND expires_at > NOW()
         ) AS plus_active`,
        [String(user.id)],
      );
      return send(res, 200, { ok: true, plusActive: Boolean(result.rows[0]?.plus_active) });
    } catch (error) {
      console.error('Tarot Academy access check failed:', error.message);
      return send(res, 503, { error: 'Не удалось проверить доступ к Академии.' });
    }
  }

  if (req.method === 'GET' && url.pathname === '/api/tarot/learning') {
    try {
      const user = verifyTelegramInitData(req.headers['x-telegram-init-data'] || url.searchParams.get('initData') || '');
      if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
      const result = await pool.query(
        'SELECT learned_cards, quiz_correct, quiz_attempts FROM tarot_learning_progress WHERE telegram_user_id = $1',
        [String(user.id)],
      );
      const row = result.rows[0] || {};
      return send(res, 200, { ok: true, progress: {
        learnedCards: Array.isArray(row.learned_cards) ? row.learned_cards : [],
        quizCorrect: Number(row.quiz_correct) || 0,
        quizAttempts: Number(row.quiz_attempts) || 0,
      }});
    } catch (error) {
      console.error('Tarot learning progress load failed:', error.message);
      return send(res, 503, { error: 'Не удалось загрузить прогресс обучения.' });
    }
  }

  if (req.method === 'PUT' && url.pathname === '/api/tarot/learning') {
    const body = await readJsonBody(req, res);
    if (!body) return;
    const user = verifyTelegramInitData(body.initData);
    if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
    let progress;
    try { progress = normalizeLearningProgress(body); }
    catch (error) { return send(res, 400, { error: error.message || 'Проверь прогресс обучения.' }); }
    try {
      await pool.query(
        `INSERT INTO tarot_learning_progress (telegram_user_id, learned_cards, quiz_correct, quiz_attempts, updated_at)
         VALUES ($1, $2::jsonb, $3, $4, NOW())
         ON CONFLICT (telegram_user_id) DO UPDATE SET learned_cards = EXCLUDED.learned_cards,
           quiz_correct = EXCLUDED.quiz_correct, quiz_attempts = EXCLUDED.quiz_attempts, updated_at = NOW()`,
        [String(user.id), JSON.stringify(progress.learnedCards), progress.quizCorrect, progress.quizAttempts],
      );
      return send(res, 200, { ok: true, progress });
    } catch (error) {
      console.error('Tarot learning progress save failed:', error.message);
      return send(res, 503, { error: 'Не удалось сохранить прогресс обучения.' });
    }
  }

  if (req.method === 'GET' && url.pathname === '/api/tarot/spreads') {
    try {
      const user = verifyTelegramInitData(req.headers['x-telegram-init-data'] || url.searchParams.get('initData') || '');
      if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
      const result = await pool.query(
        'SELECT id, title, positions, created_at FROM custom_spreads WHERE telegram_user_id = $1 ORDER BY created_at DESC LIMIT 20',
        [String(user.id)],
      );
      return send(res, 200, { ok: true, spreads: result.rows.map((row) => ({ id: row.id, title: row.title, positions: row.positions, createdAt: row.created_at })) });
    } catch (error) {
      console.error('Custom tarot spreads load failed:', error.message);
      return send(res, 503, { error: 'Не удалось загрузить авторские расклады.' });
    }
  }

  if (req.method === 'POST' && url.pathname === '/api/tarot/spreads') {
    const body = await readJsonBody(req, res);
    if (!body) return;
    const user = verifyTelegramInitData(body.initData);
    if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
    let spread;
    try { spread = normalizeCustomSpread(body); }
    catch (error) { return send(res, 400, { error: error.message || 'Проверь параметры расклада.' }); }
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      // Serialize per-user inserts so parallel requests cannot exceed the 20-spread limit.
      await client.query('SELECT pg_advisory_xact_lock(73190422, hashtext($1))', [String(user.id)]);
      const count = await client.query('SELECT COUNT(*)::int AS total FROM custom_spreads WHERE telegram_user_id = $1', [String(user.id)]);
      if (Number(count.rows[0]?.total || 0) >= 20) {
        await client.query('ROLLBACK');
        return send(res, 409, { error: 'Можно сохранить не более 20 авторских раскладов.' });
      }
      const result = await client.query(
        'INSERT INTO custom_spreads (id, telegram_user_id, title, positions) VALUES ($1, $2, $3, $4::jsonb) RETURNING id, title, positions, created_at',
        [randomUUID(), String(user.id), spread.title, JSON.stringify(spread.positions)],
      );
      await client.query('COMMIT');
      const row = result.rows[0];
      return send(res, 201, { ok: true, spread: { id: row.id, title: row.title, positions: row.positions, createdAt: row.created_at } });
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      console.error('Custom tarot spread save failed:', error.message);
      return send(res, 503, { error: 'Не удалось сохранить авторский расклад.' });
    } finally {
      client.release();
    }
  }

  if (req.method === 'DELETE' && /^\/api\/tarot\/spreads\/[0-9a-f-]{36}$/i.test(url.pathname)) {
    const body = await readJsonBody(req, res);
    if (!body) return;
    const user = verifyTelegramInitData(body.initData);
    if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
    try {
      const id = url.pathname.split('/').pop();
      const result = await pool.query('DELETE FROM custom_spreads WHERE id = $1 AND telegram_user_id = $2 RETURNING id', [id, String(user.id)]);
      if (!result.rowCount) return send(res, 404, { error: 'Расклад не найден.' });
      return send(res, 200, { ok: true, deleted: true });
    } catch (error) {
      console.error('Custom tarot spread delete failed:', error.message);
      return send(res, 503, { error: 'Не удалось удалить авторский расклад.' });
    }
  }

  if (req.method === 'GET' && url.pathname === '/api/referrals') {
    try {
      const user = verifyTelegramInitData(req.headers['x-telegram-init-data'] || url.searchParams.get('initData') || '');
      if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
      return send(res, 200, { ok: true, referral: await getReferralOverview(user.id) });
    } catch (error) {
      console.error('Referral overview failed:', error.message);
      return send(res, 503, { error: 'Referral information is temporarily unavailable' });
    }
  }

  if (req.method === 'GET' && url.pathname === '/api/subscription') {
    try {
      const user = verifyTelegramInitData(req.headers['x-telegram-init-data'] || url.searchParams.get('initData') || '');
      if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
      return send(res, 200, { ok: true, subscription: await getSubscriptionStatus(user.id) });
    } catch (error) {
      console.error('Subscription status load failed:', error.message);
      return send(res, 503, { error: 'Subscription status is temporarily unavailable' });
    }
  }

  if (req.method === 'POST' && url.pathname === '/api/subscription/cancel') {
    const body = await readJsonBody(req, res);
    if (!body) return;
    try {
      const user = verifyTelegramInitData(body.initData);
      if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
      if (isRateLimited(res, rateLimiters.subscriptions, user.id, 'Слишком много запросов. Подожди минуту.')) return;
      const subscription = await cancelMysticPlusAutoRenewal(user.id);
      return send(res, 200, { ok: true, subscription });
    } catch (error) {
      console.error('MYSTIC PLUS cancellation failed:', error.message);
      return send(res, 503, { error: 'Не удалось отключить автопродление. Попробуй ещё раз или обратись в поддержку Telegram.' });
    }
  }

  if (req.method === 'GET' && url.pathname === '/api/streak') {
    try {
      const user = verifyTelegramInitData(req.headers['x-telegram-init-data'] || url.searchParams.get('initData') || '');
      if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
      return send(res, 200, { ok: true, streak: await getStreakStatus(user.id) });
    } catch (error) {
      console.error('Streak status load failed:', error.message);
      return send(res, 503, { error: 'Streak information is temporarily unavailable' });
    }
  }

  if (req.method === 'POST' && url.pathname === '/api/streak/claim') {
    const body = await readJsonBody(req, res);
    if (!body) return;
    try {
      const user = verifyTelegramInitData(body.initData);
      if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
      const result = await claimDailyStreak(user.id);
      return send(res, 200, { ok: true, ...result });
    } catch (error) {
      console.error('Daily streak claim failed:', error.message);
      return send(res, 503, { error: 'Не удалось получить ежедневную награду.' });
    }
  }

  if (req.method === 'GET' && url.pathname === '/api/wheel') {
    try {
      const user = verifyTelegramInitData(req.headers['x-telegram-init-data'] || url.searchParams.get('initData') || '');
      if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
      return send(res, 200, { ok: true, wheel: await getWheelStatus(user.id) });
    } catch (error) {
      console.error('Wheel status load failed:', error.message);
      return send(res, 503, { error: 'Wheel information is temporarily unavailable' });
    }
  }

  if (req.method === 'POST' && url.pathname === '/api/wheel/spin') {
    const body = await readJsonBody(req, res);
    if (!body) return;
    try {
      const user = verifyTelegramInitData(body.initData);
      if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
      const result = await spinWheel(user.id);
      if (result.error === 'NO_SPINS') return send(res, 409, { error: 'Нет доступных попыток' });
      return send(res, 200, { ok: true, result, wheel: await getWheelStatus(user.id), credits: await getCreditBalance(user.id) });
    } catch (error) {
      console.error('Wheel spin failed:', error.message);
      return send(res, 503, { error: 'Не удалось запустить колесо. Попробуй ещё раз.' });
    }
  }

  if (req.method === 'GET' && url.pathname === '/api/credits') {
    try {
      const user = verifyTelegramInitData(req.headers['x-telegram-init-data'] || url.searchParams.get('initData') || '');
      if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
      return send(res, 200, { ok: true, balance: await getCreditBalance(user.id) });
    } catch (error) {
      console.error('Credit balance load failed:', error.message);
      return send(res, 503, { error: 'Credit balance is temporarily unavailable' });
    }
  }

  if (req.method === 'GET' && url.pathname === '/api/astro/report/access') {
    try {
      const user = verifyTelegramInitData(req.headers['x-telegram-init-data'] || url.searchParams.get('initData') || '');
      if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
      const result = await pool.query(
        `SELECT EXISTS (
           SELECT 1 FROM payment_transactions
           WHERE telegram_user_id = $1 AND product_code = 'astro_report_99' AND status = 'paid'
         ) AS unlocked`,
        [String(user.id)],
      );
      return send(res, 200, { ok: true, unlocked: Boolean(result.rows[0]?.unlocked) });
    } catch (error) {
      console.error('Astro natal report access check failed:', error.message);
      return send(res, 503, { error: 'Natal report access is temporarily unavailable' });
    }
  }

  if (req.method === 'GET' && url.pathname === '/api/astro/compatibility/access') {
    try {
      const user = verifyTelegramInitData(req.headers['x-telegram-init-data'] || url.searchParams.get('initData') || '');
      if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
      const result = await pool.query(
        `SELECT EXISTS (
           SELECT 1 FROM payment_transactions
           WHERE telegram_user_id = $1 AND product_code = 'astro_compat_99' AND status = 'paid'
         ) AS unlocked`,
        [String(user.id)],
      );
      return send(res, 200, { ok: true, unlocked: Boolean(result.rows[0]?.unlocked) });
    } catch (error) {
      console.error('Astro compatibility access check failed:', error.message);
      return send(res, 503, { error: 'Compatibility access is temporarily unavailable' });
    }
  }

  if (req.method === 'GET' && url.pathname === '/api/horoscopes/access') {
    try {
      const user = verifyTelegramInitData(req.headers['x-telegram-init-data'] || url.searchParams.get('initData') || '');
      if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
      const result = await pool.query(
        `SELECT
          EXISTS (
            SELECT 1 FROM payment_transactions
            WHERE telegram_user_id = $1 AND product_code = 'horoscope_week_29'
              AND status = 'paid' AND paid_at >= NOW() - INTERVAL '7 days'
          ) AS week_unlocked,
          EXISTS (
            SELECT 1 FROM payment_transactions
            WHERE telegram_user_id = $1 AND product_code = 'horoscope_month_59'
              AND status = 'paid' AND paid_at >= NOW() - INTERVAL '30 days'
          ) AS month_unlocked,
          EXISTS (
            SELECT 1 FROM subscriptions
            WHERE telegram_user_id = $1 AND plan_code = 'mystic_plus'
              AND status = 'active' AND expires_at > NOW()
          ) AS plus_active`,
        [String(user.id)],
      );
      const access = result.rows[0] || {};
      return send(res, 200, { ok: true, weekUnlocked: Boolean(access.week_unlocked), monthUnlocked: Boolean(access.month_unlocked), plusActive: Boolean(access.plus_active) });
    } catch (error) {
      console.error('Horoscope access check failed:', error.message);
      return send(res, 503, { error: 'Horoscope access is temporarily unavailable' });
    }
  }

  if (req.method === 'GET' && url.pathname === '/api/astro/natal-chart') {
    try {
      const user = verifyTelegramInitData(req.headers['x-telegram-init-data'] || url.searchParams.get('initData') || '');
      if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
      if (isRateLimited(res, rateLimiters.natalCharts, user.id, 'Слишком много запросов. Попробуй позже.')) return;
      const result = await pool.query(
        'SELECT chart_data, updated_at FROM natal_charts WHERE telegram_user_id = $1 LIMIT 1',
        [String(user.id)],
      );
      const row = result.rows[0];
      return send(res, 200, { ok: true, chart: row?.chart_data || null, updatedAt: row?.updated_at || null });
    } catch (error) {
      console.error('Natal chart load failed:', error.message);
      return send(res, 503, { error: 'Не удалось загрузить сохранённую натальную карту.' });
    }
  }

  if (req.method === 'PUT' && url.pathname === '/api/astro/natal-chart') {
    const body = await readJsonBody(req, res);
    if (!body) return;
    try {
      const user = verifyTelegramInitData(body.initData);
      if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
      if (isRateLimited(res, rateLimiters.natalCharts, user.id, 'Слишком много запросов. Попробуй позже.')) return;
      let chart;
      try { chart = normalizeNatalChart(body.chart); }
      catch (error) { return send(res, 400, { error: error.message || 'Проверь данные натальной карты.' }); }
      const result = await pool.query(
        `INSERT INTO natal_charts (telegram_user_id, chart_data, updated_at)
         VALUES ($1, $2::jsonb, NOW())
         ON CONFLICT (telegram_user_id) DO UPDATE SET chart_data = EXCLUDED.chart_data, updated_at = NOW()
         RETURNING updated_at`,
        [String(user.id), JSON.stringify(chart)],
      );
      return send(res, 200, { ok: true, chart, updatedAt: result.rows[0]?.updated_at || null });
    } catch (error) {
      console.error('Natal chart save failed:', error.message);
      return send(res, 503, { error: 'Не удалось сохранить натальную карту. Попробуй ещё раз.' });
    }
  }

  if (req.method === 'DELETE' && url.pathname === '/api/astro/natal-chart') {
    const body = await readJsonBody(req, res);
    if (!body) return;
    try {
      const user = verifyTelegramInitData(body.initData);
      if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
      if (isRateLimited(res, rateLimiters.natalCharts, user.id, 'Слишком много запросов. Попробуй позже.')) return;
      await pool.query('DELETE FROM natal_charts WHERE telegram_user_id = $1', [String(user.id)]);
      return send(res, 200, { ok: true, deleted: true });
    } catch (error) {
      console.error('Natal chart delete failed:', error.message);
      return send(res, 503, { error: 'Не удалось удалить сохранённую натальную карту.' });
    }
  }

  if (req.method === 'POST' && url.pathname === '/api/astro/geocode') {
    const body = await readJsonBody(req, res);
    if (!body) return;
    try {
      const user = verifyTelegramInitData(body.initData);
      if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
      if (isRateLimited(res, rateLimiters.geocode, user.id, 'Слишком много запросов поиска города. Подожди минуту.')) return;
      const locations = await searchBirthPlaces(body.query);
      return send(res, 200, { ok: true, locations });
    } catch (error) {
      const invalidQuery = String(error.message || '').startsWith('Введите');
      if (!invalidQuery) console.error('Birth place geocoding failed:', error.message);
      return send(res, invalidQuery ? 400 : 503, {
        error: invalidQuery ? error.message : 'Поиск города временно недоступен. Попробуй позже.',
      });
    }
  }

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
    const body = await readJsonBody(req, res);
    if (!body) return;
    try {
      const user = verifyTelegramInitData(body.initData);
      if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
      const persisted = await saveTelegramUser(user);
      await track(pool,user.id,new URLSearchParams(body.initData).get('start_param'),true).catch(()=>{});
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

  if (req.method === 'GET' && url.pathname === '/api/user-state') {
    try {
      const user = verifyTelegramInitData(req.headers['x-telegram-init-data'] || url.searchParams.get('initData') || '');
      if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
      if (isRateLimited(res, rateLimiters.userState, user.id, 'Слишком много запросов синхронизации. Подожди минуту.')) return;
      const key = url.searchParams.get('key') || '';
      if (!['mood', 'quests', 'academy_lessons'].includes(key)) return send(res, 400, { error: 'Invalid state key' });
      const result = await pool.query(
        'SELECT state_data, updated_at FROM user_app_state WHERE telegram_user_id = $1 AND state_key = $2',
        [String(user.id), key]
      );
      return send(res, 200, { ok: true, state: result.rows[0]?.state_data ?? null, updatedAt: result.rows[0]?.updated_at ?? null });
    } catch (error) {
      console.error('User state load failed:', error.message);
      return send(res, 503, { error: 'Не удалось загрузить облачные данные.' });
    }
  }

  if (req.method === 'PUT' && url.pathname === '/api/user-state') {
    const body = await readJsonBody(req, res);
    if (!body) return;
    try {
      const user = verifyTelegramInitData(body.initData);
      if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
      if (isRateLimited(res, rateLimiters.userState, user.id, 'Слишком много запросов синхронизации. Подожди минуту.')) return;
      const key = body.key;
      if (!['mood', 'quests', 'academy_lessons'].includes(key)) return send(res, 400, { error: 'Invalid state key' });
      const raw = JSON.stringify(body.state);
      if (!raw || raw.length > 50_000) return send(res, 400, { error: 'State is too large or invalid' });
      if (key === 'mood' && (!Array.isArray(body.state) || body.state.length > 90)) return send(res, 400, { error: 'Invalid mood state' });
      if (key === 'quests' && (!body.state || typeof body.state !== 'object' || Array.isArray(body.state))) return send(res, 400, { error: 'Invalid quest state' });
      if (key === 'academy_lessons' && (!Array.isArray(body.state) || body.state.length > 20 || body.state.some((item) => typeof item !== 'string' || item.length > 80))) return send(res, 400, { error: 'Invalid academy state' });
      await pool.query(
        `INSERT INTO user_app_state (telegram_user_id, state_key, state_data, updated_at)
         VALUES ($1, $2, $3::jsonb, NOW())
         ON CONFLICT (telegram_user_id, state_key)
         DO UPDATE SET state_data = EXCLUDED.state_data, updated_at = NOW()`,
        [String(user.id), key, raw]
      );
      return send(res, 200, { ok: true });
    } catch (error) {
      console.error('User state save failed:', error.message);
      return send(res, 503, { error: 'Не удалось сохранить облачные данные.' });
    }
  }

  if (req.method === 'GET' && url.pathname === '/api/people') {
    try {
      const user = verifyTelegramInitData(req.headers['x-telegram-init-data'] || url.searchParams.get('initData') || '');
      if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
      const result = await pool.query('SELECT people_profiles FROM users WHERE telegram_id = $1 LIMIT 1', [String(user.id)]);
      return send(res, 200, { ok: true, people: normalizePeopleProfiles(result.rows[0]?.people_profiles || []), syncedAt: new Date().toISOString() });
    } catch (error) {
      console.error('MY PEOPLE load failed:', error.message);
      return send(res, 503, { error: 'Не удалось загрузить MY PEOPLE. Локальная копия останется доступна.' });
    }
  }

  if (req.method === 'PUT' && url.pathname === '/api/people') {
    const body = await readJsonBody(req, res);
    if (!body) return;
    const user = verifyTelegramInitData(body.initData);
    if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
    let profiles;
    try { profiles = normalizePeopleProfiles(body.people); }
    catch (error) { return send(res, 400, { error: error.message || 'Проверь данные профилей MY PEOPLE.' }); }
    try {
      await pool.query('UPDATE users SET people_profiles = $2::jsonb, updated_at = NOW() WHERE telegram_id = $1', [String(user.id), JSON.stringify(profiles)]);
      return send(res, 200, { ok: true, people: profiles, syncedAt: new Date().toISOString() });
    } catch (error) {
      console.error('MY PEOPLE save failed:', error.message);
      return send(res, 503, { error: 'Не удалось синхронизировать MY PEOPLE. Локальная копия сохранена.' });
    }
  }

  if (req.method === 'GET' && url.pathname === '/api/profile') {
    try {
      const user = verifyTelegramInitData(req.headers['x-telegram-init-data'] || url.searchParams.get('initData') || '');
      if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
      const result = await pool.query(
        `SELECT display_name, birth_date, zodiac_sign FROM users WHERE telegram_id = $1`,
        [String(user.id)],
      );
      const row = result.rows[0];
      const profile = row ? {
        name: row.display_name || '',
        birthDate: row.birth_date ? new Date(row.birth_date).toISOString().slice(0, 10) : '',
        zodiacSign: row.zodiac_sign || '',
      } : null;
      return send(res, 200, { ok: true, profile: profile && profile.name && profile.birthDate ? { ...profile, completed: true } : null });
    } catch (error) {
      console.error('Profile load failed:', error.message);
      return send(res, 503, { error: 'Profile is temporarily unavailable' });
    }
  }

  if (req.method === 'PUT' && url.pathname === '/api/profile') {
    const body = await readJsonBody(req, res);
    if (!body) return;
    try {
      const user = verifyTelegramInitData(body.initData);
      if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
      const name = typeof body.name === 'string' ? body.name.trim() : '';
      const birthDate = typeof body.birthDate === 'string' ? body.birthDate : '';
      if (!name || name.length > 40 || /[<>]/.test(name)) return send(res, 400, { error: 'Имя должно содержать от 1 до 40 символов.' });
      if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) return send(res, 400, { error: 'Укажи корректную дату рождения.' });
      const parsed = new Date(`${birthDate}T00:00:00.000Z`);
      if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== birthDate || birthDate >= new Date().toISOString().slice(0, 10) || Number(birthDate.slice(0, 4)) < 1900) {
        return send(res, 400, { error: 'Дата рождения должна быть корректной датой в прошлом.' });
      }
      const zodiacSign = getZodiacSign(birthDate);
      await pool.query(
        `UPDATE users SET display_name = $1, birth_date = $2::date, zodiac_sign = $3, updated_at = NOW()
         WHERE telegram_id = $4`,
        [name, birthDate, zodiacSign, String(user.id)],
      );
      return send(res, 200, { ok: true, profile: { name, birthDate, zodiacSign, completed: true } });
    } catch (error) {
      console.error('Profile save failed:', error.message);
      return send(res, 503, { error: 'Не удалось сохранить профиль. Попробуй ещё раз.' });
    }
  }

  if (req.method === 'GET' && url.pathname === '/api/readings/daily-status') {
    try {
      const user = verifyTelegramInitData(req.headers['x-telegram-init-data'] || url.searchParams.get('initData') || '');
      if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
      const timezone = url.searchParams.get('timezone') || 'UTC';
      if (!isValidTimezone(timezone)) return send(res, 400, { error: 'Invalid timezone' });
      const today = getDateKeyInTimezone(timezone);
      const result = await pool.query(
        'SELECT daily_card_date::text AS daily_card_date, daily_card_timezone FROM users WHERE telegram_id = $1',
        [String(user.id)],
      );
      const row = result.rows[0] || {};
      const claimTimezone = row.daily_card_timezone || timezone;
      const used = Boolean(row.daily_card_date && row.daily_card_date === getDateKeyInTimezone(claimTimezone));
      return send(res, 200, { ok: true, used, date: today });
    } catch (error) {
      console.error('Daily card status load failed:', error.message);
      return send(res, 503, { error: 'Daily card status is temporarily unavailable' });
    }
  }

  if (req.method === 'GET' && url.pathname === '/api/readings/insights') {
    try {
      const user = verifyTelegramInitData(req.headers['x-telegram-init-data'] || url.searchParams.get('initData') || '');
      if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
      const [summary, spreadRows, cardRows] = await Promise.all([
        pool.query(
          `SELECT COUNT(*)::int AS total,
             COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '7 days')::int AS last_seven_days,
             COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '30 days')::int AS last_thirty_days
           FROM readings WHERE telegram_user_id = $1`,
          [String(user.id)],
        ),
        pool.query(
          `SELECT spread_id, COUNT(*)::int AS count FROM readings
           WHERE telegram_user_id = $1 GROUP BY spread_id ORDER BY count DESC`,
          [String(user.id)],
        ),
        pool.query(
          `SELECT card->>'name' AS name, COUNT(*)::int AS count
           FROM readings, jsonb_array_elements(readings.cards) AS card
           WHERE telegram_user_id = $1
           GROUP BY card->>'name' ORDER BY count DESC, name ASC LIMIT 5`,
          [String(user.id)],
        ),
      ]);
      const stats = summary.rows[0] || {};
      return send(res, 200, { ok: true, insights: {
        total: Number(stats.total || 0),
        lastSevenDays: Number(stats.last_seven_days || 0),
        lastThirtyDays: Number(stats.last_thirty_days || 0),
        spreads: Object.fromEntries(spreadRows.rows.map((row) => [row.spread_id, Number(row.count)])),
        recurringCards: cardRows.rows,
      }});
    } catch (error) {
      console.error('Reading insights load failed:', error.message);
      return send(res, 503, { error: 'Reading insights are temporarily unavailable' });
    }
  }

  if (req.method === 'PATCH' && url.pathname.startsWith('/api/readings/') && url.pathname.endsWith('/note') && /^[0-9]+$/.test(url.pathname.split('/')[3] || '')) {
    const body = await readJsonBody(req, res);
    if (!body) return;
    try {
      const user = verifyTelegramInitData(body.initData);
      if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
      if (typeof body.note !== 'string' || body.note.length > 2000) {
        return send(res, 400, { error: 'Note must be 2000 characters or fewer' });
      }
      const readingId = url.pathname.split('/')[3];
      const saved = await pool.query(
        `UPDATE readings SET personal_note = $1
         WHERE id = $2 AND telegram_user_id = $3
         RETURNING id, personal_note`,
        [body.note.trim(), readingId, String(user.id)],
      );
      if (!saved.rowCount) return send(res, 404, { error: 'Reading not found' });
      return send(res, 200, { ok: true, id: String(saved.rows[0].id), personalNote: saved.rows[0].personal_note });
    } catch (error) {
      console.error('Reading note save failed:', error.message);
      return send(res, 503, { error: 'Reading note could not be saved' });
    }
  }

  if (req.method === 'PATCH' && /^\/api\/readings\/\d+\/favorite$/.test(url.pathname)) {
    const body = await readJsonBody(req, res);
    if (!body) return;
    try {
      const user = verifyTelegramInitData(body.initData);
      if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
      if (typeof body.favorite !== 'boolean') return send(res, 400, { error: 'Invalid favorite setting' });
      const readingId = url.pathname.split('/')[3];
      const saved = await pool.query(
        'UPDATE readings SET is_favorite = $1 WHERE id = $2 AND telegram_user_id = $3 RETURNING id, is_favorite',
        [body.favorite, readingId, String(user.id)],
      );
      if (!saved.rowCount) return send(res, 404, { error: 'Reading not found' });
      return send(res, 200, { ok: true, id: String(saved.rows[0].id), isFavorite: Boolean(saved.rows[0].is_favorite) });
    } catch (error) {
      console.error('Reading favorite update failed:', error.message);
      return send(res, 503, { error: 'Не удалось обновить избранное.' });
    }
  }

  if (req.method === 'GET' && url.pathname === '/api/readings') {
    try {
      const user = verifyTelegramInitData(req.headers['x-telegram-init-data'] || url.searchParams.get('initData') || '');
      if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
      const limit = Math.min(50, Math.max(1, Number(url.searchParams.get('limit')) || 20));
      const offset = Math.max(0, Number(url.searchParams.get('offset')) || 0);
      const rows = await listReadings(user.id, limit, offset);
      return send(res, 200, { ok: true, readings: rows.map(formatReading) });
    } catch (error) {
      console.error('Reading history load failed:', error.message);
      return send(res, 503, { error: 'Reading history is temporarily unavailable' });
    }
  }

  if (req.method === 'POST' && url.pathname === '/api/readings') {
    const body = await readJsonBody(req, res);
    if (!body) return;
    try {
      const user = verifyTelegramInitData(body.initData);
      if (!user) return send(res, 401, { error: 'Invalid or expired Telegram session' });
      const expectedCardCounts = { daily: 1, love: 3, past: 3, money: 3, choice: 3, cross: 10 };
      const { reading } = body;
      const customMatch = typeof reading?.spreadId === 'string' ? reading.spreadId.match(/^custom_([0-9a-f-]{36})$/i) : null;
      if (customMatch) {
        const owned = await pool.query('SELECT positions FROM custom_spreads WHERE id = $1 AND telegram_user_id = $2', [customMatch[1], String(user.id)]);
        if (owned.rowCount) expectedCardCounts[reading.spreadId] = Array.isArray(owned.rows[0].positions) ? owned.rows[0].positions.length : 0;
      }
      const isDaily = reading?.spreadId === 'daily';
      const validTier = isDaily ? reading?.tier === 0 : [50, 99, 149].includes(reading?.tier);
      if (!reading || !Object.hasOwn(expectedCardCounts, reading.spreadId) ||
          typeof reading.title !== 'string' || !reading.title.trim() || reading.title.length > 120 ||
          typeof reading.tier !== 'number' || !Number.isInteger(reading.tier) || !validTier ||
          !Array.isArray(reading.cards) || reading.cards.length !== expectedCardCounts[reading.spreadId]) {
        return send(res, 400, { error: 'Invalid reading data' });
      }
      const cards = reading.cards.map((card) => ({
        name: String(card?.name || '').slice(0, 100),
        en: String(card?.en || '').slice(0, 100),
        image: typeof card?.image === 'string' && card.image.startsWith('https://cdn.jsdelivr.net/')
          ? card.image.slice(0, 500) : '',
        position: Number.isInteger(card?.position) ? card.position : 0,
        positionLabel: typeof card?.positionLabel === 'string' ? card.positionLabel.slice(0, 32) : '',
        positionPrompt: typeof card?.positionPrompt === 'string' ? card.positionPrompt.slice(0, 160) : '',
      }));
      if (cards.some((card) => !card.name)) return send(res, 400, { error: 'Invalid card data' });
      const question = typeof reading.question === 'string' ? reading.question.slice(0, 500) : '';
      const normalizedReading = {
        spreadId: reading.spreadId,
        title: reading.title.trim(),
        question,
        tier: reading.tier,
        cards,
        interpretation: reading.interpretation && typeof reading.interpretation === 'object'
          ? reading.interpretation : null,
      };
      let saved;
      let dailyWheelSpinGranted = false;
      if (isDaily) {
        const timezone = body.timezone || 'UTC';
        if (!isValidTimezone(timezone)) return send(res, 400, { error: 'Invalid timezone' });
        const today = getDateKeyInTimezone(timezone);
        const client = await pool.connect();
        try {
          await client.query('BEGIN');
          const userRow = await client.query(
            'SELECT daily_card_date::text AS daily_card_date, daily_card_timezone FROM users WHERE telegram_id = $1 FOR UPDATE',
            [String(user.id)],
          );
          if (!userRow.rowCount) throw new Error('Telegram user record not found');
          const previousTimezone = userRow.rows[0].daily_card_timezone || timezone;
          if (userRow.rows[0].daily_card_date === getDateKeyInTimezone(previousTimezone)) {
            await client.query('ROLLBACK');
            return send(res, 409, { error: 'Карта дня на сегодня уже открыта. Возвращайся завтра.' });
          }
          const inserted = await client.query(
            `INSERT INTO readings (telegram_user_id, spread_id, title, question, tier_stars, cards, interpretation)
             VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7::jsonb)
             RETURNING id, spread_id, title, question, tier_stars, cards, created_at, personal_note, is_favorite`,
            [String(user.id), normalizedReading.spreadId, normalizedReading.title, question,
              normalizedReading.tier, JSON.stringify(cards), JSON.stringify(normalizedReading.interpretation)],
          );
          await client.query(
            'UPDATE users SET daily_card_date = $2::date, daily_card_timezone = $3, updated_at = NOW() WHERE telegram_id = $1',
            [String(user.id), today, timezone],
          );
          dailyWheelSpinGranted = await grantDailyReadingSpin(client, user.id);
          await client.query('COMMIT');
          saved = inserted.rows[0];
        } catch (error) {
          await client.query('ROLLBACK');
          throw error;
        } finally {
          client.release();
        }
      } else {
        if (typeof body.claimToken !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.claimToken)) {
          return send(res, 403, { error: 'Сначала активируй расклад через подтверждённый кредит или платёж.' });
        }
        const client = await pool.connect();
        try {
          await client.query('BEGIN');
          const claim = await client.query(
            `SELECT claim_token FROM reading_claims
             WHERE claim_token = $1 AND telegram_user_id = $2
               AND spread_id = $3 AND tier_stars = $4 AND status = 'reserved'
             FOR UPDATE`,
            [body.claimToken, String(user.id), normalizedReading.spreadId, normalizedReading.tier],
          );
          if (!claim.rowCount) {
            await client.query('ROLLBACK');
            return send(res, 403, { error: 'Расклад не активирован или этот доступ уже использован. Проверь баланс и попробуй снова.' });
          }
          const inserted = await client.query(
            `INSERT INTO readings (telegram_user_id, spread_id, title, question, tier_stars, cards, interpretation)
             VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7::jsonb)
             RETURNING id, spread_id, title, question, tier_stars, cards, created_at, personal_note, is_favorite`,
            [String(user.id), normalizedReading.spreadId, normalizedReading.title, question,
              normalizedReading.tier, JSON.stringify(cards), JSON.stringify(normalizedReading.interpretation)],
          );
          await client.query(
            "UPDATE reading_claims SET status = 'used', used_at = NOW() WHERE claim_token = $1",
            [body.claimToken],
          );
          await client.query('COMMIT');
          saved = inserted.rows[0];
        } catch (error) {
          await client.query('ROLLBACK');
          throw error;
        } finally {
          client.release();
        }
      }
      return send(res, 201, { ok: true, reading: formatReading(saved), dailyWheelSpinGranted });
    } catch (error) {
      console.error('Reading save failed:', error.message);
      return send(res, 503, { error: 'Reading could not be saved right now' });
    }
  }

  return send(res, 404, { error: 'Not found' });
});



async function deliverDueReminders() {
  if (!pool || !BOT_TOKEN) return;
  const client = await pool.connect();
  let due = [];
  try {
    await client.query('BEGIN');
    const selected = await client.query(`SELECT telegram_id, display_name, birth_date, zodiac_sign, reminder_timezone FROM users
      WHERE reminder_enabled = TRUE AND next_reminder_at <= NOW()
      ORDER BY next_reminder_at LIMIT 25 FOR UPDATE SKIP LOCKED`);
    due = selected.rows;
    for (const row of due) {
      // Temporary lease: if the process exits before delivery, the reminder is retried.
      await client.query(
        "UPDATE users SET next_reminder_at = NOW() + INTERVAL '5 minutes', updated_at = NOW() WHERE telegram_id = $1",
        [String(row.telegram_id)],
      );
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Reminder scheduler claim failed:', error.message);
    return;
  } finally { client.release(); }

  for (const row of due) {
    try {
      const response = await fetch('https://api.telegram.org/bot' + BOT_TOKEN + '/sendMessage', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: String(row.telegram_id),
          text: buildPersonalReminder(row),
          reply_markup: { inline_keyboard: [[{ text: 'Открыть мой космос', web_app: { url: 'https://lunora-xo8q.onrender.com' } }]] }
        })
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.ok) {
        if (result.error_code === 403) {
          await pool.query('UPDATE users SET reminder_enabled = FALSE, next_reminder_at = NULL WHERE telegram_id = $1', [String(row.telegram_id)]);
        } else {
          await pool.query("UPDATE users SET next_reminder_at = NOW() + INTERVAL '5 minutes' WHERE telegram_id = $1 AND reminder_enabled = TRUE", [String(row.telegram_id)]);
        }
        console.warn('Telegram reminder delivery failed:', result.description || response.status);
      } else {
        await pool.query(
          `UPDATE users SET next_reminder_at =
            ((((NOW() AT TIME ZONE reminder_timezone)::date + 1) + reminder_time) AT TIME ZONE reminder_timezone),
            updated_at = NOW()
           WHERE telegram_id = $1 AND reminder_enabled = TRUE`,
          [String(row.telegram_id)],
        );
      }
    } catch (error) {
      await pool.query(
        "UPDATE users SET next_reminder_at = NOW() + INTERVAL '5 minutes' WHERE telegram_id = $1 AND reminder_enabled = TRUE",
        [String(row.telegram_id)],
      );
      console.error('Telegram reminder delivery failed:', error.message);
    }
  }
}

async function start() {
  if (databaseConfigured) {
    await initializeDatabase();
    console.log('LUNORA PostgreSQL schema is ready');
  } else {
    console.warn('DATABASE_URL is not set; user persistence is disabled');
  }

  if (TELEGRAM_WEBHOOK_SECRET) {
    try {
      await configureTelegramWebhook();
      console.log('Telegram payment webhook is configured');
    } catch (error) {
      console.error('Telegram webhook setup failed:', error.message);
    }
  }

  if (pool && BOT_TOKEN) {
    setInterval(() => { deliverDueReminders().catch(error => console.error('Reminder scheduler error:', error.message)); }, 60_000);
    deliverDueReminders().catch(error => console.error('Reminder scheduler startup error:', error.message));
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`LUNORA API listening on ${PORT}`);
  });
}

start().catch((error) => {
  console.error('LUNORA API startup failed:', error);
  process.exit(1);
});

