import { randomInt } from 'node:crypto';
import { pool } from './db.js';

const UTC_DAY_SQL = "(NOW() AT TIME ZONE 'UTC')::date";

function drawReward() {
  const roll = randomInt(100);
  if (roll < 30) return { type: 'discount', value: 10 };
  if (roll < 50) return { type: 'discount', value: 15 };
  if (roll < 65) return { type: 'discount', value: 20 };
  if (roll < 75) return { type: 'discount', value: 30 };
  if (roll < 80) return { type: 'discount', value: 50 };
  if (roll < 90) return { type: 'free_reading', value: 50 };
  if (roll < 95) return { type: 'free_reading', value: 99 };
  return { type: 'free_reading', value: 149 };
}

export async function getWheelStatus(userId) {
  const result = await pool.query(
    `SELECT
       COALESCE((SELECT bonus_spins FROM wheel_accounts WHERE telegram_user_id = $1), 0)::int AS bonus_spins,
       EXISTS (SELECT 1 FROM wheel_spins WHERE telegram_user_id = $1 AND spin_type = 'daily' AND spin_day = ${UTC_DAY_SQL}) AS daily_used,
       EXISTS (SELECT 1 FROM wheel_task_claims WHERE telegram_user_id = $1 AND task_key = 'daily_reading' AND task_day = ${UTC_DAY_SQL}) AS daily_task_done`,
    [String(userId)],
  );
  const rewards = await pool.query(
    `SELECT id, reward_type, reward_value, expires_at, created_at
     FROM wheel_rewards
     WHERE telegram_user_id = $1
       AND (reward_type = 'free_reading' OR (used_at IS NULL AND expires_at > NOW()))
     ORDER BY created_at DESC LIMIT 20`,
    [String(userId)],
  );
  return {
    dailyAvailable: !result.rows[0]?.daily_used,
    bonusSpins: Number(result.rows[0]?.bonus_spins || 0),
    dailyTaskDone: Boolean(result.rows[0]?.daily_task_done),
    rewards: rewards.rows.map((row) => ({
      id: String(row.id),
      type: row.reward_type,
      value: Number(row.reward_value),
      expiresAt: row.expires_at,
      createdAt: row.created_at,
    })),
  };
}

export async function spinWheel(userId) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(
      'INSERT INTO wheel_accounts (telegram_user_id) VALUES ($1) ON CONFLICT (telegram_user_id) DO NOTHING',
      [String(userId)],
    );
    const account = await client.query(
      'SELECT bonus_spins FROM wheel_accounts WHERE telegram_user_id = $1 FOR UPDATE',
      [String(userId)],
    );
    const daily = await client.query(
      `SELECT id FROM wheel_spins
       WHERE telegram_user_id = $1 AND spin_type = 'daily' AND spin_day = ${UTC_DAY_SQL}`,
      [String(userId)],
    );
    let spinType;
    if (!daily.rowCount) {
      spinType = 'daily';
    } else if (Number(account.rows[0].bonus_spins) > 0) {
      spinType = 'bonus';
      await client.query(
        'UPDATE wheel_accounts SET bonus_spins = bonus_spins - 1, updated_at = NOW() WHERE telegram_user_id = $1',
        [String(userId)],
      );
    } else {
      await client.query('ROLLBACK');
      return { error: 'NO_SPINS' };
    }

    const reward = drawReward();
    const spin = await client.query(
      `INSERT INTO wheel_spins (telegram_user_id, spin_type, spin_day, reward_type, reward_value)
       VALUES ($1, $2, CASE WHEN $2 = 'daily' THEN ${UTC_DAY_SQL} ELSE NULL END, $3, $4)
       RETURNING id`,
      [String(userId), spinType, reward.type, reward.value],
    );
    const expiresAt = reward.type === 'discount' ? new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) : null;
    await client.query(
      `INSERT INTO wheel_rewards (telegram_user_id, spin_id, reward_type, reward_value, expires_at)
       VALUES ($1, $2, $3, $4, $5)`,
      [String(userId), spin.rows[0].id, reward.type, reward.value, expiresAt],
    );
    if (reward.type === 'free_reading') {
      await client.query(
        `INSERT INTO user_credits (telegram_user_id, balance) VALUES ($1, 1)
         ON CONFLICT (telegram_user_id) DO UPDATE
         SET balance = user_credits.balance + 1, updated_at = NOW()`,
        [String(userId)],
      );
    }
    await client.query('COMMIT');
    return { spinType, reward, expiresAt };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function grantDailyReadingSpin(client, userId) {
  const claim = await client.query(
    `INSERT INTO wheel_task_claims (telegram_user_id, task_key, task_day)
     VALUES ($1, 'daily_reading', ${UTC_DAY_SQL})
     ON CONFLICT (telegram_user_id, task_key, task_day) DO NOTHING RETURNING id`,
    [String(userId)],
  );
  if (!claim.rowCount) return false;
  await client.query(
    `INSERT INTO wheel_accounts (telegram_user_id, bonus_spins) VALUES ($1, 1)
     ON CONFLICT (telegram_user_id) DO UPDATE
     SET bonus_spins = wheel_accounts.bonus_spins + 1, updated_at = NOW()`,
    [String(userId)],
  );
  return true;
}

export async function grantReferralSpin(client, inviterId, invitedId) {
  const claim = await client.query(
    `INSERT INTO wheel_task_claims (telegram_user_id, task_key, task_day)
     VALUES ($1, $2, DATE '1970-01-01') ON CONFLICT DO NOTHING RETURNING id`,
    [String(inviterId), `referral_${String(invitedId)}`],
  );
  if (!claim.rowCount) return false;
  await client.query(
    `INSERT INTO wheel_accounts (telegram_user_id, bonus_spins) VALUES ($1, 1)
     ON CONFLICT (telegram_user_id) DO UPDATE
     SET bonus_spins = wheel_accounts.bonus_spins + 1, updated_at = NOW()`,
    [String(inviterId)],
  );
  return true;
}
