import test from 'node:test';
import assert from 'node:assert/strict';
import { annualReadingPrice, annualReadingSlots } from '../src/annualReading.js';
test('annual pricing changes at Moscow midnight on January 8', () => {
  assert.equal(annualReadingPrice({now:'2027-01-07T20:59:59Z'}),249);
  assert.equal(annualReadingPrice({now:'2027-01-07T21:00:00Z'}),399);
  assert.equal(annualReadingPrice({subscribed:true,now:'2027-02-01'}),199);
});
test('annual spread contains twelve months and one theme', () => {
  const slots=annualReadingSlots();
  assert.equal(slots.length,13);
  assert.equal(new Set(slots.map(s=>s.id)).size,13);
});
