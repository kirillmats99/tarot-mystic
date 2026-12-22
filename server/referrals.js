import { randomBytes } from 'node:crypto';
import { pool, saveTelegramUser } from './db.js';
import { grantReferralSpin } from './wheel.js';

const BOT_USERNAME = 'LunoraMysticBot';
const MINI_APP_URL = 'https://lunora-xo8q.onrender.com';

export async function getReferralOverview(userId) {
  if (!pool) throw new Error('Database is not configured');
  await pool.query(
    "INSERT INTO referral_codes (owner_telegram_id, code) VALUES ($1, $2) ON CONFLICT (owner_telegram_id) DO NOTHING",
    [String(userId), randomBytes(6).toString('hex')],
  );
  const codeResult = await pool.query(
    'SELECT code FROM referral_codes WHERE owner_telegram_id = $1',
    [String(userId)],
  );
  const code = codeResult.rows[0]?.code;
  if (!code) throw new Error('Referral code could not be created');
  const stats = await pool.query(
    "SELECT COUNT(a.id)::int AS invited_count, COUNT(a.id) FILTER (WHERE a.first_paid_at IS NOT NULL)::int AS converted_count, COUNT(r.id)::int AS rewards_count FROM referral_attributions a LEFT JOIN referral_rewards r ON r.invited_telegram_id = a.invited_telegram_id WHERE a.inviter_telegram_id = $1",
    [String(userId)],
  );
  const row = stats.rows[0] || {};
  return {
    code,
    link: 'https://t.me/' + BOT_USERNAME + '?start=ref_' + code,
    invitedCount: Number(row.invited_count || 0),
    convertedCount: Number(row.converted_count || 0),
    rewardsCount: Number(row.rewards_count || 0),
  };
}

export async function attributeReferralStart(message, code) {
  const from = message?.from;
  if (!from || !Number.isSafeInteger(from.id) || !/^[a-f0-9]{12}$/i.test(code || '')) return false;
  await saveTelegramUser({
    id: from.id,
    first_name: from.first_name || '',
    last_name: from.last_name || null,
    username: from.username || null,
    language_code: from.language_code || null,
  });
  const inviter = await pool.query('SELECT owner_telegram_id FROM referral_codes WHERE code = $1', [code.toLowerCase()]);
  const inviterId = inviter.rows[0]?.owner_telegram_id;
  if (inviterId && String(inviterId) !== String(from.id)) {
    await pool.query(
      "INSERT INTO referral_attributions (inviter_telegram_id, invited_telegram_id) SELECT $1, $2 WHERE NOT EXISTS (SELECT 1 FROM payment_transactions WHERE telegram_user_id = $2 AND status = 'paid') ON CONFLICT (invited_telegram_id) DO NOTHING",
      [String(inviterId), String(from.id)],
    );
  }
  return true;
}

export async function awardReferralReward(client, invitedUserId) {
  const attribution = await client.query(
    'SELECT inviter_telegram_id, first_paid_at FROM referral_attributions WHERE invited_telegram_id = $1 FOR UPDATE',
    [String(invitedUserId)],
  );
  const row = attribution.rows[0];
  if (!row || row.first_paid_at) return false;
  await client.query(
    'UPDATE referral_attributions SET first_paid_at = NOW() WHERE invited_telegram_id = $1 AND first_paid_at IS NULL',
    [String(invitedUserId)],
  );
  const reward = await client.query(
    "INSERT INTO referral_rewards (inviter_telegram_id, invited_telegram_id, reward_type, reward_status) VALUES ($1, $2, 'free_reading', 'granted') ON CONFLICT (invited_telegram_id) DO NOTHING RETURNING id",
    [String(row.inviter_telegram_id), String(invitedUserId)],
  );
  if (!reward.rowCount) return false;
  await client.query(
    'INSERT INTO user_credits (telegram_user_id, balance) VALUES ($1, 1) ON CONFLICT (telegram_user_id) DO UPDATE SET balance = user_credits.balance + 1, updated_at = NOW()',
    [String(row.inviter_telegram_id)],
  );
  await grantReferralSpin(client, row.inviter_telegram_id, invitedUserId);
  return true;
}

export async function handleReferralStart(message, code = '') {
  if (code) await attributeReferralStart(message, code);
  const name = String(message?.from?.first_name || 'друг').slice(0, 60);
  const response = await fetch('https://api.telegram.org/bot' + process.env.BOT_TOKEN + '/sendMessage', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: message.chat.id,
      text: 'Привет, ' + name + '! Добро пожаловать в LUNORA — пространство Таро и астрологии. Здесь тебя ждут расклады, натальная карта, гороскопы и новые открытия о себе. Начни свой путь к звёздам!',
      reply_markup: { inline_keyboard: [[{ text: 'Начать путь к звёздам', web_app: { url: MINI_APP_URL } }]] },
    }),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.ok) throw new Error(result.description || 'Telegram welcome message failed');
}
