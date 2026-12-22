import { pool } from './db.js';

export function normalizePromoCode(value) {
  return typeof value === 'string' ? value.trim().toUpperCase().replace(/\\s+/g, '') : '';
}

async function getEligiblePromo(client, userId, rawCode, { lock = false } = {}) {
  const code = normalizePromoCode(rawCode);
  if (!/^[A-Z0-9_-]{3,32}$/.test(code)) throw new Error('Промокод не найден или введён неверно.');
  const result = await client.query(
    `SELECT * FROM promo_codes WHERE code = $1 AND is_active = TRUE
      AND starts_at <= NOW() AND (expires_at IS NULL OR expires_at > NOW())
      ${lock ? 'FOR UPDATE' : ''}`,
    [code],
  );
  const promo = result.rows[0];
  if (!promo) throw new Error('Промокод не найден, отключён или срок его действия истёк.');

  const user = await client.query('SELECT created_at FROM users WHERE telegram_id = $1', [String(userId)]);
  if (!user.rowCount) throw new Error('Сначала открой приложение через Telegram.');
  if (promo.new_users_only && user.rows[0].created_at < promo.created_at) {
    throw new Error('Этот промокод доступен только новым пользователям.');
  }

  const usage = await client.query(
    `SELECT
       COUNT(*) FILTER (WHERE status = 'redeemed' OR (status = 'reserved' AND reserved_until > NOW()))::int AS total,
       COUNT(*) FILTER (WHERE telegram_user_id = $2 AND (status = 'redeemed' OR (status = 'reserved' AND reserved_until > NOW())))::int AS mine
     FROM promo_redemptions WHERE promo_id = $1`,
    [promo.id, String(userId)],
  );
  if (promo.max_uses !== null && Number(usage.rows[0].total) >= Number(promo.max_uses)) {
    throw new Error('Лимит активаций этого промокода исчерпан.');
  }
  if (Number(usage.rows[0].mine) >= Number(promo.per_user_limit || 1)) {
    throw new Error('Ты уже использовал этот промокод.');
  }
  return promo;
}

export async function previewPromoCode(userId, rawCode) {
  if (!pool) throw new Error('Database is not configured');
  const client = await pool.connect();
  try {
    const promo = await getEligiblePromo(client, userId, rawCode);
    return {
      code: promo.code,
      type: promo.promo_type,
      value: Number(promo.value),
      description: promo.promo_type === 'discount'
        ? `Скидка ${Number(promo.value)}% на расклад`
        : `Бесплатных раскладов: ${Number(promo.value)}`,
    };
  } finally { client.release(); }
}

export async function redeemFreePromo(userId, rawCode) {
  if (!pool) throw new Error('Database is not configured');
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const promo = await getEligiblePromo(client, userId, rawCode, { lock: true });
    if (promo.promo_type !== 'free_reading') throw new Error('Этот промокод даёт скидку. Примени его при оплате расклада.');
    const credits = Number(promo.value);
    await client.query(
      `INSERT INTO promo_redemptions (promo_id, telegram_user_id, status, redeemed_at)
       VALUES ($1, $2, 'redeemed', NOW())`,
      [promo.id, String(userId)],
    );
    const balance = await client.query(
      `INSERT INTO user_credits (telegram_user_id, balance)
       VALUES ($1, $2)
       ON CONFLICT (telegram_user_id) DO UPDATE
       SET balance = user_credits.balance + EXCLUDED.balance, updated_at = NOW()
       RETURNING balance`,
      [String(userId), credits],
    );
    await client.query('COMMIT');
    return { creditsAdded: credits, balance: Number(balance.rows[0].balance) };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally { client.release(); }
}

export async function reservePromoForInvoice(client, userId, rawCode, payload, productCode, baseAmount) {
  const promo = await getEligiblePromo(client, userId, rawCode, { lock: true });
  if (promo.promo_type !== 'discount') throw new Error('Этот промокод даёт бесплатный расклад. Активируй его отдельно.');
  if (!String(productCode).startsWith('reading_')) throw new Error('Промокод действует только на покупку раскладов.');
  const percent = Number(promo.value);
  const amount = Math.max(1, Math.round(Number(baseAmount) * (100 - percent) / 100));
  await client.query(
    `INSERT INTO promo_redemptions (promo_id, telegram_user_id, payment_payload, status, reserved_until)
     VALUES ($1, $2, $3, 'reserved', NOW() + INTERVAL '15 minutes')`,
    [promo.id, String(userId), payload],
  );
  return { id: promo.id, code: promo.code, discountPercent: percent, amount };
}

export async function releasePromoReservation(payload) {
  if (!pool || !payload) return;
  await pool.query(
    `UPDATE promo_redemptions SET status = 'released', reserved_until = NULL
     WHERE payment_payload = $1 AND status = 'reserved'`,
    [payload],
  );
}

export async function finalizePromoReservation(client, userId, payload) {
  const result = await client.query(
    `UPDATE promo_redemptions SET status = 'redeemed', redeemed_at = NOW(), reserved_until = NULL
     WHERE payment_payload = $1 AND telegram_user_id = $2 AND status = 'reserved'
       AND reserved_until > NOW() RETURNING id`,
    [payload, String(userId)],
  );
  if (!result.rowCount) throw new Error('Промокод больше не зарезервирован для этого платежа.');
}

export async function listPromoCodes() {
  if (!pool) throw new Error('Database is not configured');
  const result = await pool.query(
    `SELECT p.id, p.code, p.promo_type AS type, p.value, p.max_uses AS "maxUses",
       p.per_user_limit AS "perUserLimit", p.new_users_only AS "newUsersOnly",
       p.starts_at AS "startsAt", p.expires_at AS "expiresAt", p.is_active AS "isActive",
       p.created_at AS "createdAt",
       COUNT(r.id) FILTER (WHERE r.status = 'redeemed')::int AS "usedCount"
     FROM promo_codes p LEFT JOIN promo_redemptions r ON r.promo_id = p.id
     GROUP BY p.id ORDER BY p.created_at DESC LIMIT 100`,
  );
  return result.rows;
}

export async function createPromoCode(input) {
  if (!pool) throw new Error('Database is not configured');
  const code = normalizePromoCode(input.code);
  const type = input.type === 'free_reading' ? 'free_reading' : input.type === 'discount' ? 'discount' : '';
  const value = Number(input.value);
  const maxUses = input.maxUses === '' || input.maxUses == null ? null : Number(input.maxUses);
  const perUserLimit = Number(input.perUserLimit || 1);
  if (!/^[A-Z0-9_-]{3,32}$/.test(code)) throw new Error('Код: от 3 до 32 символов, латинские буквы и цифры.');
  if (!type || !Number.isInteger(value) || (type === 'discount' ? value < 1 || value > 90 : value < 1 || value > 10)) {
    throw new Error('Проверь тип и размер вознаграждения.');
  }
  if (maxUses !== null && (!Number.isInteger(maxUses) || maxUses < 1 || maxUses > 1000000)) throw new Error('Некорректный общий лимит активаций.');
  if (!Number.isInteger(perUserLimit) || perUserLimit < 1 || perUserLimit > 10) throw new Error('Лимит на пользователя должен быть от 1 до 10.');
  const startsAt = input.startsAt ? new Date(input.startsAt) : new Date();
  const expiresAt = input.expiresAt ? new Date(input.expiresAt) : null;
  if (Number.isNaN(startsAt.getTime()) || (expiresAt && (Number.isNaN(expiresAt.getTime()) || expiresAt <= startsAt))) {
    throw new Error('Проверь даты действия промокода.');
  }
  const result = await pool.query(
    `INSERT INTO promo_codes (code, promo_type, value, max_uses, per_user_limit, new_users_only, starts_at, expires_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING id`,
    [code, type, value, maxUses, perUserLimit, Boolean(input.newUsersOnly), startsAt, expiresAt],
  );
  return result.rows[0];
}

export async function setPromoCodeActive(id, active) {
  if (!pool) throw new Error('Database is not configured');
  if (!/^\\d+$/.test(String(id))) throw new Error('Invalid promo id');
  const result = await pool.query(
    'UPDATE promo_codes SET is_active = $2 WHERE id = $1 RETURNING id, is_active AS "isActive"',
    [id, Boolean(active)],
  );
  if (!result.rowCount) throw new Error('Промокод не найден.');
  return result.rows[0];
}
