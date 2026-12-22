import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizePromoCode } from '../server/promos.js';

test('normalizes promo codes to uppercase and removes whitespace', () => {
  assert.equal(normalizePromoCode('  lunora 20  '), 'LUNORA20');
  assert.equal(normalizePromoCode('moon-50'), 'MOON-50');
});

test('returns an empty code for non-string input', () => {
  assert.equal(normalizePromoCode(null), '');
  assert.equal(normalizePromoCode(123), '');
});
