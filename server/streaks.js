import { pool } from './db.js';

const UTC_DAY_SQL = "(NOW() AT TIME ZONE 'UTC')::date";
const MILESTONES = [
  { days: 3, credits: 1 },
  { days: 7, credits: 2 },
  { days: 14, credits: 3 },
  { days: 30, credits: 5 },
];

function nextMilestone(streak) {
  return MILESTONES.find((item) => item.days > streak)?.days ?? null;
}

export async function getStreakStatus(userId) {
  const result = await pool.query(
    `SELECT current_streak, longest_streak, last_claim_date, streak_started_on,
       (last_claim_date = ${UTC_DAY_SQL}) AS claimed_today,
       (last_claim_date >= (${UTC_DAY_SQL} - 1)) AS streak_active
     FROM user_streaks WHERE telegram_user_id = $1`,
    [String(userId)],
  );
  const row = result.rows[0];
  const current = row?.streak_active ? Number(row.current_streak || 0) : 0;
  const [rewards, days] = await Promise.all([
    pool.query(
      `SELECT milestone_days, credits_awarded, created_at
       FROM streak_rewards WHERE telegram_user_id = $1
       ORDER BY created_at DESC LIMIT 10`,
      [String(userId)],
    ),
    pool.query(
      `SELECT claim_date::text AS day FROM user_streak_days
       WHERE telegram_user_id = $1 AND claim_date >= ${UTC_DAY_SQL} - 29
       ORDER BY claim_date ASC`,
      [String(userId)],
    ),
  ]);
  return {
    currentStreak: current,
    longestStreak: Number(row?.longest_streak || 0),
    claimedToday: Boolean(row?.claimed_today),
    nextMilestone: nextMilestone(current),
    calendar: days.rows.map((item) => item.day),
    rewards: rewards.rows.map((item) => ({
      days: Number(item.milestone_days),
      credits: Number(item.credits_awarded),
      createdAt: item.created_at,
    })),
  };
}

export async function claimDailyStreak(userId) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(
      'INSERT INTO user_streaks (telegram_user_id) VALUES ($1) ON CONFLICT (telegram_user_id) DO NOTHING',
      [String(userId)],
    );
    const locked = await client.query(
      'SELECT current_streak, longest_streak, last_claim_date, streak_started_on FROM user_streaks WHERE telegram_user_id = $1 FOR UPDATE',
      [String(userId)],
    );
    const row = locked.rows[0];
    const todayResult = await client.query(`SELECT ${UTC_DAY_SQL}::text AS today`);
    const today = todayResult.rows[0].today;
    const lastDate = row.last_claim_date ? new Date(row.last_claim_date).toISOString().slice(0, 10) : null;
    if (lastDate === today) {
      await client.query('COMMIT');
      return { alreadyClaimed: true, status: await getStreakStatus(userId), reward: null };
    }

    const yesterdayResult = await client.query(`SELECT (${UTC_DAY_SQL} - 1)::text AS yesterday`);
    const yesterday = yesterdayResult.rows[0].yesterday;
    const continues = lastDate === yesterday;
    const streak = continues ? Number(row.current_streak) + 1 : 1;
    const startedOn = continues && row.streak_started_on
      ? new Date(row.streak_started_on).toISOString().slice(0, 10) : today;
    const longest = Math.max(Number(row.longest_streak || 0), streak);

    await client.query(
      `UPDATE user_streaks
       SET current_streak = $2, longest_streak = $3, last_claim_date = ${UTC_DAY_SQL},
           streak_started_on = $4::date, updated_at = NOW()
       WHERE telegram_user_id = $1`,
      [String(userId), streak, longest, startedOn],
    );
    await client.query(
      `INSERT INTO user_streak_days (telegram_user_id, claim_date)
       VALUES ($1, ${UTC_DAY_SQL}) ON CONFLICT (telegram_user_id, claim_date) DO NOTHING`,
      [String(userId)],
    );
    await client.query(
      `INSERT INTO wheel_accounts (telegram_user_id, bonus_spins) VALUES ($1, 1)
       ON CONFLICT (telegram_user_id) DO UPDATE
       SET bonus_spins = wheel_accounts.bonus_spins + 1, updated_at = NOW()`,
      [String(userId)],
    );

    const milestone = MILESTONES.find((item) => item.days === streak);
    let reward = { type: 'bonus_spin', spins: 1, credits: 0 };
    if (milestone) {
      const claimed = await client.query(
        `INSERT INTO streak_rewards (telegram_user_id, streak_started_on, milestone_days, credits_awarded)
         VALUES ($1, $2::date, $3, $4) ON CONFLICT DO NOTHING RETURNING id`,
        [String(userId), startedOn, milestone.days, milestone.credits],
      );
      if (claimed.rowCount) {
        await client.query(
          `INSERT INTO user_credits (telegram_user_id, balance) VALUES ($1, $2)
           ON CONFLICT (telegram_user_id) DO UPDATE
           SET balance = user_credits.balance + EXCLUDED.balance, updated_at = NOW()`,
          [String(userId), milestone.credits],
        );
        reward = { type: 'milestone', days: milestone.days, spins: 1, credits: milestone.credits };
      }
    }

    await client.query('COMMIT');
    return { alreadyClaimed: false, status: await getStreakStatus(userId), reward };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
