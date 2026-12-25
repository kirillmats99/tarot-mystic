import pg from 'pg';

const { Pool } = pg;
export const databaseConfigured = Boolean(process.env.DATABASE_URL);

export const pool = databaseConfigured
  ? new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.NODE_ENV === 'production'
        ? { rejectUnauthorized: false }
        : undefined,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
    })
  : null;

export async function initializeDatabase() {
  if (!pool) return false;

  await pool.query(`
    CREATE TABLE IF NOT EXISTS story_media (
      id UUID PRIMARY KEY,
      telegram_user_id BIGINT NOT NULL,
      image BYTEA NOT NULL,
      expires_at TIMESTAMPTZ NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS story_media_expiry_idx
      ON story_media (expires_at);
    CREATE INDEX IF NOT EXISTS story_media_created_idx
      ON story_media (created_at DESC);

    CREATE TABLE IF NOT EXISTS users (
      telegram_id BIGINT PRIMARY KEY,
      first_name TEXT NOT NULL DEFAULT '',
      last_name TEXT,
      username TEXT,
      language_code TEXT,
      display_name TEXT,
      birth_date DATE,
      zodiac_sign TEXT,
      people_profiles JSONB NOT NULL DEFAULT '[]'::jsonb,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      reminder_enabled BOOLEAN NOT NULL DEFAULT FALSE,
      reminder_time TIME NOT NULL DEFAULT '09:00',
      reminder_timezone TEXT NOT NULL DEFAULT 'UTC',
      next_reminder_at TIMESTAMPTZ,
      daily_card_date DATE,
      daily_card_timezone TEXT NOT NULL DEFAULT 'UTC'
    );

    ALTER TABLE users ADD COLUMN IF NOT EXISTS daily_card_date DATE;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS daily_card_timezone TEXT NOT NULL DEFAULT 'UTC';
    ALTER TABLE users ADD COLUMN IF NOT EXISTS display_name TEXT;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS birth_date DATE;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS zodiac_sign TEXT;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS people_profiles JSONB NOT NULL DEFAULT '[]'::jsonb;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS reminder_enabled BOOLEAN NOT NULL DEFAULT FALSE;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS reminder_time TIME NOT NULL DEFAULT '09:00';
    ALTER TABLE users ADD COLUMN IF NOT EXISTS reminder_timezone TEXT NOT NULL DEFAULT 'UTC';
    ALTER TABLE users ADD COLUMN IF NOT EXISTS next_reminder_at TIMESTAMPTZ;
    CREATE INDEX IF NOT EXISTS users_due_reminders_idx ON users (next_reminder_at) WHERE reminder_enabled = TRUE;

    CREATE TABLE IF NOT EXISTS natal_charts (
      telegram_user_id BIGINT PRIMARY KEY REFERENCES users(telegram_id) ON DELETE CASCADE,
      chart_data JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS readings (
      id BIGSERIAL PRIMARY KEY,
      telegram_user_id BIGINT NOT NULL REFERENCES users(telegram_id) ON DELETE CASCADE,
      spread_id TEXT NOT NULL,
      title TEXT NOT NULL,
      question TEXT,
      tier_stars INTEGER NOT NULL DEFAULT 0,
      cards JSONB NOT NULL DEFAULT '[]'::jsonb,
      interpretation JSONB,
      is_favorite BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    ALTER TABLE readings ADD COLUMN IF NOT EXISTS personal_note TEXT NOT NULL DEFAULT '';
    ALTER TABLE readings ADD COLUMN IF NOT EXISTS is_favorite BOOLEAN NOT NULL DEFAULT FALSE;
    CREATE INDEX IF NOT EXISTS readings_user_created_idx
      ON readings (telegram_user_id, created_at DESC);

    CREATE TABLE IF NOT EXISTS tarot_learning_progress (
      telegram_user_id BIGINT PRIMARY KEY REFERENCES users(telegram_id) ON DELETE CASCADE,
      learned_cards JSONB NOT NULL DEFAULT '[]'::jsonb,
      quiz_correct INTEGER NOT NULL DEFAULT 0 CHECK (quiz_correct >= 0),
      quiz_attempts INTEGER NOT NULL DEFAULT 0 CHECK (quiz_attempts >= quiz_correct),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS custom_spreads (
      id UUID PRIMARY KEY,
      telegram_user_id BIGINT NOT NULL REFERENCES users(telegram_id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      positions JSONB NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS custom_spreads_user_created_idx
      ON custom_spreads (telegram_user_id, created_at DESC);

    CREATE TABLE IF NOT EXISTS referral_codes (
      id BIGSERIAL PRIMARY KEY,
      owner_telegram_id BIGINT NOT NULL UNIQUE REFERENCES users(telegram_id) ON DELETE CASCADE,
      code TEXT NOT NULL UNIQUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS referral_attributions (
      id BIGSERIAL PRIMARY KEY,
      inviter_telegram_id BIGINT NOT NULL REFERENCES users(telegram_id) ON DELETE CASCADE,
      invited_telegram_id BIGINT NOT NULL UNIQUE REFERENCES users(telegram_id) ON DELETE CASCADE,
      first_paid_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      CHECK (inviter_telegram_id <> invited_telegram_id)
    );

    CREATE TABLE IF NOT EXISTS referral_rewards (
      id BIGSERIAL PRIMARY KEY,
      inviter_telegram_id BIGINT NOT NULL REFERENCES users(telegram_id) ON DELETE CASCADE,
      invited_telegram_id BIGINT NOT NULL UNIQUE REFERENCES users(telegram_id) ON DELETE CASCADE,
      reward_type TEXT NOT NULL DEFAULT 'free_reading',
      reward_status TEXT NOT NULL DEFAULT 'granted',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS payment_transactions (
      id BIGSERIAL PRIMARY KEY,
      telegram_user_id BIGINT NOT NULL REFERENCES users(telegram_id) ON DELETE CASCADE,
      invoice_payload TEXT NOT NULL,
      telegram_payment_charge_id TEXT UNIQUE,
      provider_payment_charge_id TEXT,
      amount INTEGER NOT NULL,
      currency TEXT NOT NULL DEFAULT 'XTR',
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      paid_at TIMESTAMPTZ
    );

    CREATE TABLE IF NOT EXISTS subscriptions (
      id BIGSERIAL PRIMARY KEY,
      telegram_user_id BIGINT NOT NULL REFERENCES users(telegram_id) ON DELETE CASCADE,
      plan_code TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      starts_at TIMESTAMPTZ,
      expires_at TIMESTAMPTZ,
      telegram_payment_charge_id TEXT UNIQUE,
      credits_remaining INTEGER NOT NULL DEFAULT 0 CHECK (credits_remaining >= 0),
      last_payment_at TIMESTAMPTZ,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS credits_remaining INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS last_daily_credit_date DATE;
    ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS last_payment_at TIMESTAMPTZ;
    ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
    ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS auto_renew BOOLEAN NOT NULL DEFAULT TRUE;
    ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS auto_renew_disabled_at TIMESTAMPTZ;
    CREATE TABLE IF NOT EXISTS subscription_payments (
      id BIGSERIAL PRIMARY KEY,
      subscription_id BIGINT NOT NULL REFERENCES subscriptions(id) ON DELETE CASCADE,
      telegram_user_id BIGINT NOT NULL REFERENCES users(telegram_id) ON DELETE CASCADE,
      telegram_payment_charge_id TEXT NOT NULL UNIQUE,
      amount INTEGER NOT NULL,
      currency TEXT NOT NULL DEFAULT 'XTR',
      expires_at TIMESTAMPTZ NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    ALTER TABLE payment_transactions ADD COLUMN IF NOT EXISTS product_code TEXT;
    CREATE UNIQUE INDEX IF NOT EXISTS payment_transactions_payload_idx ON payment_transactions (invoice_payload);
    CREATE TABLE IF NOT EXISTS universe_access(
      payment_id BIGINT PRIMARY KEY REFERENCES payment_transactions(id),
      owner_id BIGINT NOT NULL REFERENCES users(telegram_id) ON DELETE CASCADE,
      product TEXT NOT NULL, gift_key UUID UNIQUE, recipient BIGINT);
    CREATE INDEX IF NOT EXISTS universe_owner ON universe_access(owner_id);
    CREATE TABLE IF NOT EXISTS acquisition(uid BIGINT PRIMARY KEY, channel TEXT NOT NULL,
      since TIMESTAMPTZ NOT NULL DEFAULT NOW(), opened BOOLEAN NOT NULL DEFAULT false);
    CREATE TABLE IF NOT EXISTS user_credits (
      telegram_user_id BIGINT PRIMARY KEY REFERENCES users(telegram_id) ON DELETE CASCADE,
      balance INTEGER NOT NULL DEFAULT 0 CHECK (balance >= 0),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS reading_claims (
      claim_token UUID PRIMARY KEY,
      telegram_user_id BIGINT NOT NULL REFERENCES users(telegram_id) ON DELETE CASCADE,
      spread_id TEXT NOT NULL,
      tier_stars INTEGER NOT NULL CHECK (tier_stars IN (50, 99, 149)),
      payment_transaction_id BIGINT UNIQUE REFERENCES payment_transactions(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'reserved' CHECK (status IN ('reserved', 'used')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      used_at TIMESTAMPTZ
    );
    CREATE INDEX IF NOT EXISTS reading_claims_user_status_idx
      ON reading_claims (telegram_user_id, status, created_at DESC);
    CREATE INDEX IF NOT EXISTS subscriptions_user_status_idx
      ON subscriptions (telegram_user_id, status);

    CREATE TABLE IF NOT EXISTS wheel_accounts (
      telegram_user_id BIGINT PRIMARY KEY REFERENCES users(telegram_id) ON DELETE CASCADE,
      bonus_spins INTEGER NOT NULL DEFAULT 0 CHECK (bonus_spins >= 0),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS wheel_spins (
      id BIGSERIAL PRIMARY KEY,
      telegram_user_id BIGINT NOT NULL REFERENCES users(telegram_id) ON DELETE CASCADE,
      spin_type TEXT NOT NULL CHECK (spin_type IN ('daily', 'bonus')),
      spin_day DATE,
      reward_type TEXT NOT NULL,
      reward_value INTEGER NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE UNIQUE INDEX IF NOT EXISTS wheel_daily_spin_once_idx
      ON wheel_spins (telegram_user_id, spin_day)
      WHERE spin_type = 'daily';
    CREATE TABLE IF NOT EXISTS wheel_rewards (
      id BIGSERIAL PRIMARY KEY,
      telegram_user_id BIGINT NOT NULL REFERENCES users(telegram_id) ON DELETE CASCADE,
      spin_id BIGINT NOT NULL REFERENCES wheel_spins(id) ON DELETE CASCADE,
      reward_type TEXT NOT NULL CHECK (reward_type IN ('discount', 'free_reading')),
      reward_value INTEGER NOT NULL,
      expires_at TIMESTAMPTZ,
      used_at TIMESTAMPTZ,
      reserved_payload TEXT,
      reserved_until TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS wheel_rewards_available_idx
      ON wheel_rewards (telegram_user_id, expires_at)
      WHERE reward_type = 'discount' AND used_at IS NULL;
    ALTER TABLE payment_transactions ADD COLUMN IF NOT EXISTS wheel_reward_id BIGINT;
    CREATE TABLE IF NOT EXISTS user_streaks (
      telegram_user_id BIGINT PRIMARY KEY REFERENCES users(telegram_id) ON DELETE CASCADE,
      current_streak INTEGER NOT NULL DEFAULT 0 CHECK (current_streak >= 0),
      longest_streak INTEGER NOT NULL DEFAULT 0 CHECK (longest_streak >= 0),
      last_claim_date DATE,
      streak_started_on DATE,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS user_streak_days (
      id BIGSERIAL PRIMARY KEY,
      telegram_user_id BIGINT NOT NULL REFERENCES users(telegram_id) ON DELETE CASCADE,
      claim_date DATE NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE (telegram_user_id, claim_date)
    );
    CREATE INDEX IF NOT EXISTS user_streak_days_user_date_idx
      ON user_streak_days (telegram_user_id, claim_date DESC);
    CREATE TABLE IF NOT EXISTS streak_rewards (
      id BIGSERIAL PRIMARY KEY,
      telegram_user_id BIGINT NOT NULL REFERENCES users(telegram_id) ON DELETE CASCADE,
      streak_started_on DATE NOT NULL,
      milestone_days INTEGER NOT NULL CHECK (milestone_days IN (3, 7, 14, 30)),
      credits_awarded INTEGER NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE (telegram_user_id, streak_started_on, milestone_days)
    );
    ALTER TABLE streak_rewards DROP CONSTRAINT IF EXISTS streak_rewards_milestone_days_check;
    ALTER TABLE streak_rewards ADD CONSTRAINT streak_rewards_milestone_days_check
      CHECK (milestone_days IN (3, 7, 14, 30));
    CREATE TABLE IF NOT EXISTS promo_codes (
      id BIGSERIAL PRIMARY KEY,
      code TEXT NOT NULL UNIQUE,
      promo_type TEXT NOT NULL CHECK (promo_type IN ('discount', 'free_reading')),
      value INTEGER NOT NULL CHECK (value > 0),
      max_uses INTEGER CHECK (max_uses IS NULL OR max_uses > 0),
      per_user_limit INTEGER NOT NULL DEFAULT 1 CHECK (per_user_limit BETWEEN 1 AND 10),
      new_users_only BOOLEAN NOT NULL DEFAULT FALSE,
      starts_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      expires_at TIMESTAMPTZ,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      CHECK (expires_at IS NULL OR expires_at > starts_at),
      CHECK ((promo_type = 'discount' AND value BETWEEN 1 AND 90) OR (promo_type = 'free_reading' AND value BETWEEN 1 AND 10))
    );
    CREATE TABLE IF NOT EXISTS promo_redemptions (
      id BIGSERIAL PRIMARY KEY,
      promo_id BIGINT NOT NULL REFERENCES promo_codes(id),
      telegram_user_id BIGINT NOT NULL REFERENCES users(telegram_id) ON DELETE CASCADE,
      payment_payload TEXT,
      status TEXT NOT NULL CHECK (status IN ('reserved', 'redeemed', 'released')),
      reserved_until TIMESTAMPTZ,
      redeemed_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS promo_redemptions_promo_status_idx
      ON promo_redemptions (promo_id, status, reserved_until);
    CREATE INDEX IF NOT EXISTS promo_redemptions_user_idx
      ON promo_redemptions (telegram_user_id, promo_id, status);

    CREATE TABLE IF NOT EXISTS user_app_state (
      telegram_user_id BIGINT NOT NULL REFERENCES users(telegram_id) ON DELETE CASCADE,
      state_key TEXT NOT NULL CHECK (state_key IN ('mood', 'quests', 'academy_lessons')),
      state_data JSONB NOT NULL DEFAULT '{}'::jsonb,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (telegram_user_id, state_key)
    );

    CREATE TABLE IF NOT EXISTS support_tickets (
      id BIGSERIAL PRIMARY KEY,
      telegram_user_id BIGINT NOT NULL REFERENCES users(telegram_id) ON DELETE CASCADE,
      subject TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'in_progress', 'answered', 'closed')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS support_tickets_status_updated_idx
      ON support_tickets (status, updated_at DESC);
    CREATE INDEX IF NOT EXISTS support_tickets_user_updated_idx
      ON support_tickets (telegram_user_id, updated_at DESC);
    CREATE TABLE IF NOT EXISTS support_messages (
      id BIGSERIAL PRIMARY KEY,
      ticket_id BIGINT NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
      sender_role TEXT NOT NULL CHECK (sender_role IN ('user', 'admin')),
      sender_telegram_id BIGINT,
      message TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS support_messages_ticket_created_idx
      ON support_messages (ticket_id, created_at ASC);

    CREATE TABLE IF NOT EXISTS wheel_task_claims (
      id BIGSERIAL PRIMARY KEY,
      telegram_user_id BIGINT NOT NULL REFERENCES users(telegram_id) ON DELETE CASCADE,
      task_key TEXT NOT NULL,
      task_day DATE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE (telegram_user_id, task_key, task_day)
    );
    CREATE TABLE IF NOT EXISTS broadcast_campaigns (
      campaign_id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      created_by BIGINT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS broadcast_deliveries (
      campaign_id TEXT NOT NULL REFERENCES broadcast_campaigns(campaign_id) ON DELETE CASCADE,
      telegram_user_id BIGINT NOT NULL REFERENCES users(telegram_id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed')),
      error TEXT,
      sent_at TIMESTAMPTZ,
      PRIMARY KEY (campaign_id, telegram_user_id)
    );
    CREATE INDEX IF NOT EXISTS broadcast_deliveries_status_idx
      ON broadcast_deliveries (campaign_id, status, telegram_user_id);
  `);

  return true;
}

export async function saveTelegramUser(user) {
  if (!pool) return false;

  await pool.query(
    `INSERT INTO users (telegram_id, first_name, last_name, username, language_code)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (telegram_id) DO UPDATE SET
       first_name = EXCLUDED.first_name,
       last_name = EXCLUDED.last_name,
       username = EXCLUDED.username,
       language_code = EXCLUDED.language_code,
       updated_at = NOW(),
       last_seen_at = NOW()`,
    [
      String(user.id),
      user.first_name || '',
      user.last_name || null,
      user.username || null,
      user.language_code || null,
    ],
  );

  return true;
}


export async function saveReading(telegramUserId, reading) {
  if (!pool) throw new Error('Database is not configured');
  const result = await pool.query(
    `INSERT INTO readings (telegram_user_id, spread_id, title, question, tier_stars, cards, interpretation)
     VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7::jsonb)
     RETURNING id, spread_id, title, question, tier_stars, cards, created_at, personal_note, is_favorite`,
    [String(telegramUserId), reading.spreadId, reading.title, reading.question || null,
      reading.tier, JSON.stringify(reading.cards), JSON.stringify(reading.interpretation || null)],
  );
  return result.rows[0];
}

export async function listReadings(telegramUserId, limit = 50, offset = 0) {
  if (!pool) throw new Error('Database is not configured');
  const result = await pool.query(
    `SELECT id, spread_id, title, question, tier_stars, cards, created_at, personal_note, is_favorite
     FROM readings WHERE telegram_user_id = $1
     ORDER BY created_at DESC, id DESC LIMIT $2 OFFSET $3`,
    [String(telegramUserId), limit, offset],
  );
  return result.rows;
}

export async function checkDatabase() {
  if (!pool) return { configured: false, connected: false };
  await pool.query('SELECT 1');
  return { configured: true, connected: true };
}

