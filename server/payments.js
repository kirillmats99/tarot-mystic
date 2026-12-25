import { randomUUID } from 'node:crypto';
import { pool } from './db.js';
import { awardReferralReward } from './referrals.js';
import { buildSubscriptionStatus } from './subscriptionStatus.js';
import { isValidPreCheckoutOrder, matchesSuccessfulPaymentOrder, isValidSubscriptionPayment, isValidSubscriptionRenewal } from './paymentValidation.js';
import { reservePromoForInvoice, releasePromoReservation, finalizePromoReservation } from './promos.js';

const BOT_TOKEN = process.env.BOT_TOKEN;
import {annualReadingPrice} from '../src/annualReading.js';
import {grantPurchase} from './universe.js';
const PRODUCTS = {
  u_year: {title:'Твой 2027 год',description:'12 месяцев и тема года',amount:399,entitlement:true},
  u_gift_year: {title:'В подарок · 2027',description:'Код на 13 карт для другого аккаунта',amount:399,entitlement:true},
  u_gift: {title:'Расклад в подарок',description:'Один обычный расклад для другого аккаунта',amount:50,entitlement:true},
  u_numbers: {title:'Нумерология',description:'Расширенный разбор чисел',amount:99,entitlement:true},
  u_solar: {title:'Соляр',description:'Доступ к расчёту солнечного возвращения',amount:149,entitlement:true},
  u_transits: {title:'Календарь транзитов',description:'Расчёт аспектов на выбранную дату',amount:99,entitlement:true},
  u_deck: {title:'Палитры колоды',description:'Дополнительные цвета рубашки карт',amount:25,entitlement:true},
  u_pdf: {title:'Экспорт PDF',description:'Печать всех раскладов с сохранением в PDF',amount:25,entitlement:true},
  reading_50: { title: 'Обычный расклад', description: 'Один расклад LUNORA · стандартное толкование', amount: 50, credits: 1 },
  reading_99: { title: 'Глубокий расклад', description: 'Один расклад LUNORA · расширенное толкование', amount: 99, credits: 1 },
  reading_149: { title: 'Премиум расклад', description: 'Один расклад LUNORA · премиальное толкование', amount: 149, credits: 1 },
  bundle_3: { title: 'Пакет из 3 раскладов', description: 'Три расклада LUNORA', amount: 135, credits: 3 },
  bundle_5: { title: 'Пакет из 5 раскладов', description: 'Пять раскладов LUNORA', amount: 200, credits: 5 },
  bundle_10: { title: 'Пакет из 10 раскладов', description: 'Десять раскладов LUNORA', amount: 350, credits: 10 },
  mystic_plus: { title: 'MYSTIC PLUS', description: 'Подписка LUNORA на 30 дней · один расклад каждый день', amount: 299, subscriptionPeriod: 2592000, subscription: true },
  astro_report_99: { title: 'Полная расшифровка натальной карты', description: 'Персональная подробная расшифровка натальной карты LUNORA ASTRO', amount: 99, entitlement: true },
  astro_compat_99: { title: 'Полная совместимость LUNORA ASTRO', description: 'Подробный разбор совместимости двух натальных карт', amount: 99, entitlement: true },
  horoscope_week_29: { title: 'Гороскоп на неделю LUNORA', description: 'Расширенный прогноз на неделю по знаку зодиака', amount: 29, entitlement: true },
  horoscope_month_59: { title: 'Гороскоп на месяц LUNORA', description: 'Расширенный прогноз на месяц по знаку зодиака', amount: 59, entitlement: true },
};

export function getPaymentCatalog() {
  return Object.entries(PRODUCTS).map(([code, product]) => ({
    code,
    title: product.title,
    description: product.description,
    amount: product.amount,
    currency: 'XTR',
    paymentMethods: ['telegram_stars'],
    billingType: product.subscription ? 'recurring' : 'one_time',
    ...(product.subscriptionPeriod ? { subscriptionPeriod: product.subscriptionPeriod } : {}),
  }));
}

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

export async function createStarsInvoice(userId, productCode, promoCode = '') {
  if(typeof productCode!=='string'||!Object.hasOwn(PRODUCTS,productCode)) throw Error('Unknown product');
  let product = PRODUCTS[productCode];
  if(productCode.startsWith('u_') && promoCode) throw Error('Промокод недоступен');
  if(['u_year','u_gift_year'].includes(productCode)){
    product={...product,amount:annualReadingPrice({subscribed:(await getSubscriptionStatus(userId)).active})};
  }
  if (!product) throw new Error('Unknown product');
  const payload = randomUUID();
  let amount = product.amount;
  let wheelRewardId = null;
  let discountPercent = null;
  let promoDiscount = null;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    if (promoCode) {
      promoDiscount = await reservePromoForInvoice(client, userId, promoCode, payload, productCode, product.amount);
      amount = promoDiscount.amount;
      discountPercent = promoDiscount.discountPercent;
    }
    if (!promoCode && productCode.startsWith('reading_')) {
      const reward = await client.query(
        `SELECT id, reward_value FROM wheel_rewards
         WHERE telegram_user_id = $1 AND reward_type = 'discount'
           AND used_at IS NULL AND expires_at > NOW()
           AND (reserved_until IS NULL OR reserved_until < NOW())
         ORDER BY created_at ASC LIMIT 1 FOR UPDATE`,
        [String(userId)],
      );
      if (reward.rowCount) {
        wheelRewardId = reward.rows[0].id;
        discountPercent = Number(reward.rows[0].reward_value);
        amount = Math.max(1, Math.round(product.amount * (100 - discountPercent) / 100));
        await client.query(
          'UPDATE wheel_rewards SET reserved_payload = $2, reserved_until = NOW() + INTERVAL \'15 minutes\' WHERE id = $1',
          [wheelRewardId, payload],
        );
      }
    }
    await client.query(
      `INSERT INTO payment_transactions
        (telegram_user_id, invoice_payload, amount, currency, status, product_code, wheel_reward_id)
       VALUES ($1, $2, $3, 'XTR', 'pending', $4, $5)`,
      [String(userId), payload, amount, productCode, wheelRewardId],
    );
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }

  try {
    const description = discountPercent
      ? product.description + (promoDiscount ? ` · промокод ${promoDiscount.code}, скидка ${discountPercent}%` : ` · скидка ${discountPercent}% от колеса удачи`)
      : product.description;
    const invoiceUrl = await telegram('createInvoiceLink', {
      title: product.title,
      description,
      payload,
      provider_token: '',
      currency: 'XTR',
      prices: [{ label: product.title, amount }],
      ...(product.subscriptionPeriod ? { subscription_period: product.subscriptionPeriod } : {}),
    });
    return { invoiceUrl, payload, amount, originalAmount: product.amount, discountPercent, promoCode: promoDiscount?.code || null };
  } catch (error) {
    await pool.query("UPDATE payment_transactions SET status = 'failed' WHERE invoice_payload = $1 AND status = 'pending'", [payload]);
    if (promoDiscount) await releasePromoReservation(payload, userId);
    if (wheelRewardId) {
      await pool.query(
        'UPDATE wheel_rewards SET reserved_payload = NULL, reserved_until = NULL WHERE id = $1 AND reserved_payload = $2 AND used_at IS NULL',
        [wheelRewardId, payload],
      );
    }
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
  let valid = isValidPreCheckoutOrder(payment, query);
  const promoReservation = await pool.query('SELECT status, reserved_until > NOW() AS active FROM promo_redemptions WHERE payment_payload = $1', [query.invoice_payload]);
  if (promoReservation.rowCount && (promoReservation.rows[0].status !== 'reserved' || !promoReservation.rows[0].active)) valid = false;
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
      if (!isValidSubscriptionRenewal(payment)) {
        throw new Error('Invalid MYSTIC PLUS renewal payment');
      }
      const subResult = await client.query(
        `SELECT s.id FROM subscriptions s
         JOIN payment_transactions p ON p.telegram_payment_charge_id = s.telegram_payment_charge_id
         WHERE s.telegram_user_id = $1 AND s.plan_code = 'mystic_plus'
           AND p.telegram_user_id = $1 AND p.invoice_payload = $2
           AND p.product_code = 'mystic_plus' AND p.status = 'paid'
         FOR UPDATE OF s`,
        [String(userId), payment.invoice_payload],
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
         WHERE id = $1 AND expires_at < $2`,
        [subscription.id, expiresAt],
      );
      await client.query('COMMIT');
      return { alreadyProcessed: false, subscription: true, renewed: true };
    }

    const result = await client.query(
      `SELECT id, telegram_user_id, amount, currency, product_code, status, wheel_reward_id
       FROM payment_transactions WHERE invoice_payload = $1 FOR UPDATE`,
      [payment.invoice_payload],
    );
    const order = result.rows[0];
    if (!matchesSuccessfulPaymentOrder(order, payment, userId)) {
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
    await finalizePromoReservation(client, userId, payment.invoice_payload).catch((error) => {
      if (!/not reserved/i.test(error.message)) throw error;
    });
    if (order.wheel_reward_id) {
      const consumed = await client.query(
        `UPDATE wheel_rewards SET used_at = NOW(), reserved_payload = NULL, reserved_until = NULL
         WHERE id = $1 AND telegram_user_id = $2 AND used_at IS NULL
           AND reserved_payload = $3 RETURNING id`,
        [order.wheel_reward_id, String(userId), payment.invoice_payload],
      );
      if (!consumed.rowCount) throw new Error('Reserved wheel discount is no longer available');
    }

    if (product.entitlement) {
      await grantPurchase(client,order);
      const referralRewardGranted = await awardReferralReward(client, userId);
      await client.query('COMMIT');
      return { alreadyProcessed: false, entitlementGranted: true, referralRewardGranted };
    }

    if (product.subscription) {
      if (!isValidSubscriptionPayment(payment)) {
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
      return { alreadyProcessed: false, subscription: true, creditsAdded: 0, referralRewardGranted };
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

export async function getPaymentStatus(userId, payload) {
  const result = await pool.query(
    `SELECT status, amount, currency, product_code, paid_at
     FROM payment_transactions
     WHERE telegram_user_id = $1 AND invoice_payload = $2
     LIMIT 1`,
    [String(userId), payload],
  );
  const row = result.rows[0];
  return row ? {
    status: row.status,
    amount: Number(row.amount),
    currency: row.currency,
    productCode: row.product_code,
    paidAt: row.paid_at,
  } : null;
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
    `SELECT status, starts_at, expires_at, last_daily_credit_date,
            telegram_payment_charge_id, auto_renew, auto_renew_disabled_at
     FROM subscriptions
     WHERE telegram_user_id = $1 AND plan_code = 'mystic_plus'
     ORDER BY created_at DESC LIMIT 1`,
    [String(userId)],
  );
  return buildSubscriptionStatus(result.rows[0], new Date());
}

export async function cancelMysticPlusAutoRenewal(userId) {
  const result = await pool.query(
    `SELECT id, status, expires_at, telegram_payment_charge_id, auto_renew
     FROM subscriptions
     WHERE telegram_user_id = $1 AND plan_code = 'mystic_plus'
     ORDER BY created_at DESC LIMIT 1`,
    [String(userId)],
  );
  const row = result.rows[0];
  const currentStatus = await getSubscriptionStatus(userId);
  if (!currentStatus.active) return currentStatus;
  if (!row?.telegram_payment_charge_id) throw new Error('MYSTIC PLUS subscription charge is unavailable');
  if (row.auto_renew === false) return currentStatus;

  await telegram('editUserStarSubscription', {
    user_id: Number(userId),
    telegram_payment_charge_id: row.telegram_payment_charge_id,
    is_canceled: true,
  });
  await pool.query(
    `UPDATE subscriptions
     SET auto_renew = FALSE, auto_renew_disabled_at = NOW(), updated_at = NOW()
     WHERE id = $1 AND telegram_user_id = $2`,
    [row.id, String(userId)],
  );
  return getSubscriptionStatus(userId);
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

