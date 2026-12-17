import { randomUUID } from 'node:crypto';
import { pool } from './db.js';
import { awardReferralReward } from './referrals.js';

const BOT_TOKEN = process.env.BOT_TOKEN;
const PRODUCTS = {
  reading_50: { title: 'Обычный расклад', description: 'Один расклад LUNORA · стандартное толкование', amount: 50, credits: 1 },
  reading_99: { title: 'Глубокий расклад', description: 'Один расклад LUNORA · расширенное толкование', amount: 99, credits: 1 },
  reading_149: { title: 'Премиум расклад', description: 'Один расклад LUNORA · премиальное толкование', amount: 149, credits: 1 },
  bundle_3: { title: 'Пакет из 3 раскладов', description: 'Три расклада LUNORA', amount: 135, credits: 3 },
  bundle_5: { title: 'Пакет из 5 раскладов', description: 'Пять раскладов LUNORA', amount: 200, credits: 5 },
  bundle_10: { title: 'Пакет из 10 раскладов', description: 'Десять раскладов LUNORA', amount: 350, credits: 10 },
};

async function telegram(method, body) {
  if (!BOT_TOKEN) throw new Error('BOT_TOKEN is not configured');
  let response;
  try {
    response = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/${method}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch (error) {
    const cause = error?.cause;
    console.error(`Telegram API ${method} network failure:`, cause?.code || error?.name || 'unknown', cause?.message || error?.message || 'no details');
    throw new Error(`Telegram API ${method} network failure (${cause?.code || error?.name || 'unknown'})`);
  }
  let result;
  try {
    result = await response.json();
  } catch (error) {
    const cause = error?.cause;
    throw new Error(`Telegram API ${method}: invalid response (${cause?.code || error?.name || 'unknown'})`);
  }
  if (!response.ok || !result.ok) throw new Error(result.description || `Telegram API ${method} failed`);
  return result.result;
}

export async function createStarsInvoice(userId, productCode) {
  const product = PRODUCTS[productCode];
  if (!product) throw new Error('Unknown product');
  const payload = randomUUID();
  await pool.query(
    `INSERT INTO payment_transactions
      (telegram_user_id, invoice_payload, amount, currency, status, product_code)
     VALUES ($1, $2, $3, 'XTR', 'pending', $4)`,
    [String(userId), payload, product.amount, productCode],
  );
  try {
    const invoiceUrl = await telegram('createInvoiceLink', {
      title: product.title,
      description: product.description,
      payload,
      provider_token: '',
      currency: 'XTR',
      prices: [{ label: product.title, amount: product.amount }],
    });
    return { invoiceUrl, payload, amount: product.amount };
  } catch (error) {
    await pool.query("UPDATE payment_transactions SET status = 'failed' WHERE invoice_payload = $1 AND status = 'pending'", [payload]);
    throw error;
  }
}

export async function handlePreCheckoutQuery(query) {
  const result = await pool.query(
    `SELECT telegram_user_id, amount, currency, status
     FROM payment_transactions WHERE invoice_payload = $1`,
    [query.invoice_payload],
  );
  const payment = result.rows[0];
  const valid = payment &&
    String(payment.telegram_user_id) === String(query.from?.id) &&
    Number(payment.amount) === Number(query.total_amount) &&
    payment.currency === query.currency &&
    payment.status === 'pending';
  await telegram('answerPreCheckoutQuery', {
    pre_checkout_query_id: query.id,
    ok: Boolean(valid),
    ...(valid ? {} : { error_message: 'Счёт недействителен или уже обработан. Создайте новый счёт.' }),
  });
}

export async function handleSuccessfulPayment(userId, payment) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await client.query(
      `SELECT id, telegram_user_id, amount, currency, product_code, status
       FROM payment_transactions WHERE invoice_payload = $1 FOR UPDATE`,
      [payment.invoice_payload],
    );
    const order = result.rows[0];
    if (!order || String(order.telegram_user_id) !== String(userId) ||
        Number(order.amount) !== Number(payment.total_amount) ||
        order.currency !== payment.currency) {
      throw new Error('Successful payment does not match an order');
    }
    if (order.status === 'paid') {
      await client.query('COMMIT');
      return { alreadyProcessed: true };
    }
    if (order.status !== 'pending') throw new Error('Payment order is not pending');
    const product = PRODUCTS[order.product_code];
    if (!product) throw new Error('Unknown paid product');
    await client.query(
      `UPDATE payment_transactions
       SET status = 'paid', telegram_payment_charge_id = $2,
           provider_payment_charge_id = $3, paid_at = NOW()
       WHERE id = $1`,
      [order.id, payment.telegram_payment_charge_id, payment.provider_payment_charge_id || null],
    );
    await client.query(
      `INSERT INTO user_credits (telegram_user_id, balance)
       VALUES ($1, $2)
       ON CONFLICT (telegram_user_id) DO UPDATE
       SET balance = user_credits.balance + EXCLUDED.balance, updated_at = NOW()`,
      [String(userId), product.credits],
    );
    const referralRewardGranted = await awardReferralReward(client, userId);
    await client.query('COMMIT');
    return { alreadyProcessed: false, creditsAdded: product.credits, referralRewardGranted };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function getCreditBalance(userId) {
  const result = await pool.query('SELECT balance FROM user_credits WHERE telegram_user_id = $1', [String(userId)]);
  return Number(result.rows[0]?.balance || 0);
}

export async function getPaymentStatus(userId, payload) {
  const result = await pool.query(
    'SELECT status, amount, product_code FROM payment_transactions WHERE telegram_user_id = $1 AND invoice_payload = $2',
    [String(userId), payload],
  );
  return result.rows[0] || null;
}

export async function configureTelegramWebhook() {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!secret) return false;
  await telegram('setWebhook', {
    url: 'https://lunora-api.onrender.com/api/telegram/webhook',
    secret_token: secret,
    allowed_updates: ['message', 'pre_checkout_query'],
    drop_pending_updates: false,
  });
  return true;
}
