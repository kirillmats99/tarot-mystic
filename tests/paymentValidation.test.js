import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isValidPreCheckoutOrder,
  matchesSuccessfulPaymentOrder,
  isValidSubscriptionPayment,
  isValidSubscriptionRenewal,
} from '../server/paymentValidation.js';

const order = {
  telegram_user_id: '12345',
  amount: 99,
  currency: 'XTR',
  status: 'pending',
};
const checkout = {
  id: 'checkout-1',
  invoice_payload: 'payload-1',
  from: { id: 12345 },
  total_amount: 99,
  currency: 'XTR',
};

test('pre-checkout accepts only the matching pending user order', () => {
  assert.equal(isValidPreCheckoutOrder(order, checkout), true);
  assert.equal(isValidPreCheckoutOrder({ ...order, status: 'paid' }, checkout), false);
  assert.equal(isValidPreCheckoutOrder(order, { ...checkout, from: { id: 9 } }), false);
  assert.equal(isValidPreCheckoutOrder(order, { ...checkout, total_amount: 1 }), false);
  assert.equal(isValidPreCheckoutOrder(order, { ...checkout, currency: 'USD' }), false);
  assert.equal(isValidPreCheckoutOrder(order, { ...checkout, invoice_payload: '' }), false);
});

test('successful payment must match the order and contain a Telegram charge id', () => {
  const payment = {
    invoice_payload: 'payload-1',
    total_amount: 99,
    currency: 'XTR',
    telegram_payment_charge_id: 'charge-1',
  };
  assert.equal(matchesSuccessfulPaymentOrder(order, payment, 12345), true);
  assert.equal(matchesSuccessfulPaymentOrder(order, payment, 54321), false);
  assert.equal(matchesSuccessfulPaymentOrder(order, { ...payment, total_amount: 100 }, 12345), false);
  assert.equal(matchesSuccessfulPaymentOrder(order, { ...payment, telegram_payment_charge_id: '' }, 12345), false);
  assert.equal(matchesSuccessfulPaymentOrder(order, { ...payment, invoice_payload: null }, 12345), false);
});

test('first recurring subscription payment requires valid Stars amount, charge and future expiry', () => {
  const payment = {
    is_recurring: true,
    is_first_recurring: true,
    currency: 'XTR',
    total_amount: 299,
    telegram_payment_charge_id: 'sub-charge-1',
    subscription_expiration_date: 1_798_000_000,
  };
  const now = 1_797_000_000_000;
  assert.equal(isValidSubscriptionPayment(payment, now), true);
  assert.equal(isValidSubscriptionPayment({ ...payment, total_amount: 50 }, now), false);
  assert.equal(isValidSubscriptionPayment({ ...payment, telegram_payment_charge_id: null }, now), false);
  assert.equal(isValidSubscriptionPayment({ ...payment, subscription_expiration_date: 1_796_000_000 }, now), false);
  assert.equal(isValidSubscriptionPayment({ ...payment, is_recurring: false }, now), false);
});

test('renewal validator rejects first recurring payment and accepts later renewals', () => {
  const payment = {
    is_recurring: true,
    is_first_recurring: false,
    currency: 'XTR',
    total_amount: 299,
    telegram_payment_charge_id: 'renewal-charge-1',
    subscription_expiration_date: 1_798_000_000,
  };
  assert.equal(isValidSubscriptionRenewal(payment, 1_797_000_000_000), true);
  assert.equal(isValidSubscriptionRenewal({ ...payment, is_first_recurring: true }, 1_797_000_000_000), false);
  assert.equal(isValidSubscriptionRenewal({ ...payment, total_amount: 100 }, 1_797_000_000_000), false);
});

test('Telegram may omit the optional first-payment flag on renewals', () => {
  const payment = {
    is_recurring: true, currency: 'XTR', total_amount: 299,
    telegram_payment_charge_id: 'charge', subscription_expiration_date: 2000000000,
  };
  assert.equal(isValidSubscriptionRenewal(payment, 1000), true);
  for (const invalid of [{ total_amount: '299' }, { telegram_payment_charge_id: ' ' },
    { subscription_expiration_date: 1e15 }, { is_first_recurring: null }]) {
    assert.equal(isValidSubscriptionRenewal({ ...payment, ...invalid }, 1000), false);
  }
});

test('Stars checkout rejects coercible and nonpositive amounts', () => {
  for (const amount of ['99', [99], 0, -1]) {
    assert.equal(isValidPreCheckoutOrder({ ...order, amount }, { ...checkout, total_amount: amount }), false);
  }
});
