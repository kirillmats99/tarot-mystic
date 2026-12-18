import { pool } from './db.js';

export async function getAdminAnalytics() {
  if (!pool) throw new Error('Database is not configured');
  const [overview, trends, products, spreads, users, referrals] = await Promise.all([
    pool.query(`
      SELECT
        (SELECT COUNT(*)::int FROM users) AS total_users,
        (SELECT COUNT(*)::int FROM users WHERE created_at >= CURRENT_DATE) AS users_today,
        (SELECT COUNT(*)::int FROM users WHERE last_seen_at >= NOW() - INTERVAL '7 days') AS active_7d,
        (SELECT COUNT(*)::int FROM readings) AS total_readings,
        (SELECT COUNT(*)::int FROM readings WHERE created_at >= CURRENT_DATE) AS readings_today,
        (SELECT (SELECT COUNT(*) FROM payment_transactions WHERE status = 'paid') + (SELECT COUNT(*) FROM subscription_payments sp WHERE NOT EXISTS (SELECT 1 FROM payment_transactions pt WHERE pt.telegram_payment_charge_id = sp.telegram_payment_charge_id AND pt.status = 'paid')))::int AS paid_orders,
        (SELECT (SELECT COALESCE(SUM(amount), 0) FROM payment_transactions WHERE status = 'paid' AND currency = 'XTR') + (SELECT COALESCE(SUM(sp.amount), 0) FROM subscription_payments sp WHERE sp.currency = 'XTR' AND NOT EXISTS (SELECT 1 FROM payment_transactions pt WHERE pt.telegram_payment_charge_id = sp.telegram_payment_charge_id AND pt.status = 'paid')))::int AS stars_revenue,
        (SELECT COALESCE(ROUND(AVG(amount)), 0)::int FROM (SELECT amount FROM payment_transactions WHERE status = 'paid' AND currency = 'XTR' UNION ALL SELECT sp.amount FROM subscription_payments sp WHERE sp.currency = 'XTR' AND NOT EXISTS (SELECT 1 FROM payment_transactions pt WHERE pt.telegram_payment_charge_id = sp.telegram_payment_charge_id AND pt.status = 'paid')) paid_revenue) AS average_check,
        (SELECT COUNT(*)::int FROM payment_transactions WHERE status = 'pending') AS pending_orders,
        (SELECT COUNT(*)::int FROM referral_attributions) AS invited_users,
        (SELECT COUNT(*)::int FROM referral_attributions WHERE first_paid_at IS NOT NULL) AS converted_referrals,
        (SELECT COUNT(*)::int FROM referral_rewards WHERE reward_status = 'granted') AS referral_rewards
    `),
    pool.query(`
      SELECT d.stat_date::date AS stat_date,
        COALESCE(u.new_users, 0)::int AS new_users,
        COALESCE(r.readings, 0)::int AS readings,
        COALESCE(p.stars, 0)::int AS stars
      FROM generate_series(CURRENT_DATE - INTERVAL '29 days', CURRENT_DATE, INTERVAL '1 day') d(stat_date)
      LEFT JOIN (SELECT created_at::date AS stat_date, COUNT(*) new_users FROM users WHERE created_at >= CURRENT_DATE - INTERVAL '29 days' GROUP BY 1) u ON u.stat_date = d.stat_date::date
      LEFT JOIN (SELECT created_at::date AS stat_date, COUNT(*) readings FROM readings WHERE created_at >= CURRENT_DATE - INTERVAL '29 days' GROUP BY 1) r ON r.stat_date = d.stat_date::date
      LEFT JOIN (
        SELECT stat_date, SUM(amount)::int AS stars
        FROM (
          SELECT paid_at::date AS stat_date, amount
          FROM payment_transactions
          WHERE status = 'paid' AND currency = 'XTR' AND paid_at >= CURRENT_DATE - INTERVAL '29 days'
          UNION ALL
          SELECT sp.created_at::date AS stat_date, sp.amount
          FROM subscription_payments sp
          WHERE sp.currency = 'XTR' AND sp.created_at >= CURRENT_DATE - INTERVAL '29 days'
            AND NOT EXISTS (SELECT 1 FROM payment_transactions pt WHERE pt.telegram_payment_charge_id = sp.telegram_payment_charge_id AND pt.status = 'paid')
        ) revenue_events
        GROUP BY stat_date
      ) p ON p.stat_date = d.stat_date::date
      ORDER BY stat_date
    `),
    pool.query(`SELECT product_code, SUM(orders)::int AS orders, SUM(stars)::int AS stars
      FROM (
        SELECT COALESCE(product_code, 'unknown') AS product_code, COUNT(*)::int AS orders, COALESCE(SUM(amount),0)::int AS stars
        FROM payment_transactions WHERE status='paid' GROUP BY product_code
        UNION ALL
        SELECT 'mystic_plus' AS product_code, COUNT(*)::int AS orders, COALESCE(SUM(sp.amount),0)::int AS stars
        FROM subscription_payments sp
        WHERE NOT EXISTS (SELECT 1 FROM payment_transactions pt WHERE pt.telegram_payment_charge_id = sp.telegram_payment_charge_id AND pt.status = 'paid')
      ) product_revenue
      GROUP BY product_code ORDER BY stars DESC`),
    pool.query(`SELECT spread_id, title, COUNT(*)::int AS total FROM readings GROUP BY spread_id, title ORDER BY total DESC LIMIT 8`),
    pool.query(`SELECT u.telegram_id, u.first_name, u.username, u.created_at, u.last_seen_at, COALESCE(r.readings,0)::int AS readings, COALESCE(p.orders,0)::int AS orders, COALESCE(p.stars,0)::int AS stars, COALESCE(c.balance,0)::int AS credits FROM users u LEFT JOIN (SELECT telegram_user_id, COUNT(*) readings FROM readings GROUP BY 1) r ON r.telegram_user_id=u.telegram_id LEFT JOIN (SELECT telegram_user_id, COUNT(*) orders, SUM(amount) stars FROM payment_transactions WHERE status='paid' GROUP BY 1) p ON p.telegram_user_id=u.telegram_id LEFT JOIN user_credits c ON c.telegram_user_id=u.telegram_id ORDER BY u.last_seen_at DESC LIMIT 25`),
    pool.query(`SELECT COUNT(*)::int AS invited, COUNT(*) FILTER (WHERE first_paid_at IS NOT NULL)::int AS converted, (SELECT COUNT(*)::int FROM referral_rewards WHERE reward_status='granted') AS rewards FROM referral_attributions`)
  ]);
  const o = overview.rows[0] || {};
  return {
    overview: Object.fromEntries(Object.entries(o).map(([k,v]) => [k, Number(v || 0)])),
    trends: trends.rows.map(x => ({ day: x.stat_date, users: Number(x.new_users), readings: Number(x.readings), stars: Number(x.stars) })),
    products: products.rows.map(x => ({ productCode: x.product_code, orders: Number(x.orders), stars: Number(x.stars) })),
    spreads: spreads.rows.map(x => ({ spreadId: x.spread_id, title: x.title, total: Number(x.total) })),
    users: users.rows.map(x => ({ id: String(x.telegram_id), firstName: x.first_name, username: x.username, createdAt: x.created_at, lastSeenAt: x.last_seen_at, readings: Number(x.readings), orders: Number(x.orders), stars: Number(x.stars), credits: Number(x.credits) })),
    referrals: Object.fromEntries(Object.entries(referrals.rows[0] || {}).map(([k,v]) => [k, Number(v || 0)])),
  };
}
