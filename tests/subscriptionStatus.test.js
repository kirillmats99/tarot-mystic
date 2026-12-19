import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSubscriptionStatus } from '../server/subscriptionStatus.js';

const now = new Date('2026-12-19T12:00:00.000Z');

test('active subscription grants its daily allowance and reports auto-renewal', () => {
  const status = buildSubscriptionStatus({
    status: 'active',
    expires_at: '2027-01-18T12:00:00.000Z',
    last_daily_credit_date: '2026-12-18',
    auto_renew: true,
  }, now);
  assert.equal(status.active, true);
  assert.equal(status.dailyAvailable, true);
  assert.equal(status.autoRenew, true);
  assert.equal(status.canCancel, true);
});

test('cancelling auto-renewal preserves access until the paid period expires', () => {
  const status = buildSubscriptionStatus({
    status: 'active',
    expires_at: '2027-01-18T12:00:00.000Z',
    last_daily_credit_date: '2026-12-19',
    auto_renew: false,
    auto_renew_disabled_at: '2026-12-19T11:00:00.000Z',
  }, now);
  assert.equal(status.active, true);
  assert.equal(status.dailyAvailable, false);
  assert.equal(status.autoRenew, false);
  assert.equal(status.canCancel, false);
  assert.equal(status.cancelledAt, '2026-12-19T11:00:00.000Z');
});

test('expired subscriptions have no active allowance or auto-renewal action', () => {
  const status = buildSubscriptionStatus({
    status: 'active',
    expires_at: '2026-12-18T12:00:00.000Z',
    auto_renew: true,
  }, now);
  assert.equal(status.active, false);
  assert.equal(status.status, 'expired');
  assert.equal(status.dailyAvailable, false);
  assert.equal(status.autoRenew, false);
  assert.equal(status.canCancel, false);
});

test('missing subscription returns a safe inactive state', () => {
  assert.deepEqual(buildSubscriptionStatus(null, now), {
    active: false, status: 'inactive', expiresAt: null, dailyAvailable: false,
    dailyAllowance: 1, autoRenew: false, canCancel: false, cancelledAt: null,
  });
});
