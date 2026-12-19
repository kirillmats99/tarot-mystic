export function buildSubscriptionStatus(row, now = new Date()) {
  if (!row) {
    return { active: false, status: 'inactive', expiresAt: null, dailyAvailable: false, dailyAllowance: 1, autoRenew: false, canCancel: false, cancelledAt: null };
  }
  const expiry = row.expires_at ? new Date(row.expires_at) : null;
  const active = Boolean(row.status === 'active' && expiry && Number.isFinite(expiry.getTime()) && expiry > now);
  const todayUtc = now.toISOString().slice(0, 10);
  const lastDailyDate = row.last_daily_credit_date
    ? String(row.last_daily_credit_date).slice(0, 10)
    : '';
  const dailyAvailable = Boolean(active && (!lastDailyDate || lastDailyDate < todayUtc));
  const autoRenew = Boolean(active && row.auto_renew !== false);
  return {
    active,
    status: active ? 'active' : 'expired',
    expiresAt: row.expires_at,
    dailyAvailable,
    dailyAllowance: 1,
    autoRenew,
    canCancel: autoRenew,
    cancelledAt: row.auto_renew_disabled_at || null,
  };
}
