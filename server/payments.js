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
  mystic_plus: { title: 'MYSTIC PLUS', description: 'Подписка LUNORA на 30 дней · 5 раскладов в месяц', amount: 299, subscriptionPeriod: 2592000, subscription: true },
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
      ...(product.subscriptionPeriod ? { subscription_period: product.subscriptionPeriod } : {}),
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

    // Telegram sends a new successful_payment for every automatic renewal.
    if (payment.is_recurring && !payment.is_first_recurring) {
      if (payment.currency !== 'XTR' || Number(payment.total_amount) !== 299 ||
          !payment.telegram_payment_charge_id || !payment.subscription_expiration_date) {
        throw new Error('Invalid MYSTIC PLUS renewal payment');
      }
      const subResult = await client.query(
        `SELECT id FROM subscriptions
         WHERE telegram_user_id = $1 AND plan_code = 'mystic_plus'
         ORDER BY created_at DESC LIMIT 1 FOR UPDATE`,
        [String(userId)],
      );
      const subscription = subResult.rows[0];
      if (!subscription) throw new Error('MYSTIC PLUS subscription not found for renewal');
      const expiresAt = new Date(Number(payment.subscription_expiration_date) * 1000);
      const inserted = await client.query(
        `INSERT INTO subscription_payments
          (subscription_id, telegram_user_id, telegram_payment_charge_id, amount, currency, expires_at)
         VALUES ($1, $2, $3, 299, 'XTR', $4)
         ON CONFLICT (telegram_payment_charge_id) DO NOTHING
         RETURNING id`,
        [subscription.id, String(userId), payment.telegram_payment_charge_id, expiresAt],
      );
      if (!inserted.rowCount) {
        await client.query('COMMIT');
        return { alreadyProcessed: true, subscription: true };
      }
      await client.query(
        `UPDATE subscriptions
         SET status = 'active', expires_at = $2, credits_remaining = 0, last_daily_credit_date = NULL,
             last_payment_at = NOW(), updated_at = NOW()
         WHERE id = $1`,
        [subscription.id, expiresAt],
      );
      await client.query('COMMIT');
      return { alreadyProcessed: false, subscription: true, renewed: true };
    }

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

    if (product.subscription) {
      if (!payment.is_recurring || !payment.subscription_expiration_date ||
          !payment.telegram_payment_charge_id) {
        throw new Error('Telegram did not confirm a recurring MYSTIC PLUS subscription');
      }
      const expiresAt = new Date(Number(payment.subscription_expiration_date) * 1000);
      const sub = await client.query(
        `INSERT INTO subscriptions
          (telegram_user_id, plan_code, status, starts_at, expires_at,
           telegram_payment_charge_id, credits_remaining, last_daily_credit_date, last_payment_at)
         VALUES ($1, 'mystic_plus', 'active', NOW(), $2, $3, 0, NULL, NOW())
         RETURNING id`,
        [String(userId), expiresAt, payment.telegram_payment_charge_id],
      );
      await client.query(
        `INSERT INTO subscription_payments
          (subscription_id, telegram_user_id, telegram_payment_charge_id, amount, currency, expires_at)
         VALUES ($1, $2, $3, 299, 'XTR', $4)
         ON CONFLICT (telegram_payment_charge_id) DO NOTHING`,
        [sub.rows[0].id, String(userId), payment.telegram_payment_charge_id, expiresAt],
      );
      const referralRewardGranted = await awardReferralReward(client, userId);
      await client.query('COMMIT');
      return { alreadyProcessed: false, subscription: true, creditsAdded: 5, referralRewardGranted };
    }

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
  const result = await pool.query(
    `SELECT
       COALESCE((SELECT balance FROM user_credits WHERE telegram_user_id = $1), 0)
       + CASE WHEN EXISTS (
          SELECT 1 FROM subscriptions
          WHERE telegram_user_id = $1 AND plan_code = 'mystic_plus'
            AND status = 'active' AND expires_at > NOW()
            AND (last_daily_credit_date IS NULL OR last_daily_credit_date < (NOW() AT TIME ZONE 'UTC')::date)
        ) THEN 1 ELSE 0 END AS balance`,
    [String(userId)],
  );
  return Number(result.rows[0]?.balance || 0);
}

export async function getSubscriptionStatus(userId) {
  const result = await pool.query(
    `SELECT status, starts_at, expires_at, last_daily_credit_date, telegram_payment_charge_id
     FROM subscriptions
     WHERE telegram_user_id = $1 AND plan_code = 'mystic_plus'
     ORDER BY created_at DESC LIMIT 1`,
    [String(userId)],
  );
  const row = result.rows[0];
  const active = Boolean(row && row.status === 'active' && new Date(row.expires_at) > new Date());
  const dailyAvailable = Boolean(active && (
    !row.last_daily_credit_date ||
    new Date(row.last_daily_credit_date).toISOString().slice(0, 10) <
      new Date().toISOString().slice(0, 10)
  ));
  return row ? {
    active,
    status: active ? 'active' : 'expired',
    expiresAt: row.expires_at,
    dailyAvailable,
    dailyAllowance: 1,
    autoRenew: active,
  } : { active: false, status: 'inactive', expiresAt: null, dailyAvailable: false, dailyAllowance: 1, autoRenew: false };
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
