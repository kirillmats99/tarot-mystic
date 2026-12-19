import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeNatalChart } from '../server/natalCharts.js';

const validChart = () => ({
  planets: [
    { key: 'sun', name: 'Солнце', sign: 'Лев', degree: '22°15′', longitude: 142.25, house: 10, retrograde: false },
    { key: 'moon', name: 'Луна', sign: 'Телец', degree: '04°02′', longitude: 34.03, house: 7, retrograde: false },
  ],
  houses: [{ number: 1, sign: 'Весы', degree: '12°00′' }],
  aspects: [{ first: 'Солнце', second: 'Луна', name: 'Квадрат', orb: '2.4' }],
  ascendant: { sign: 'Весы', degree: '12°00′' },
  midheaven: { sign: 'Рак', degree: '18°30′' },
  city: 'Amsterdam, Netherlands',
  timezone: 'Europe/Amsterdam',
  birthDate: '1990-08-15',
  birthTime: '08:35',
  timeUnknown: false,
  highLatitude: false,
  latitude: 52.3676,
  longitude: 4.9041,
});

test('normalizes a valid natal chart and retains only supported fields', () => {
  const input = { ...validChart(), unexpected: 'discard this' };
  const chart = normalizeNatalChart(input);
  assert.equal(chart.city, 'Amsterdam, Netherlands');
  assert.equal(chart.planets.length, 2);
  assert.equal(chart.aspects[0].orb, '2.4');
  assert.equal('unexpected' in chart, false);
});

test('rejects invalid calendar dates and future birth dates', () => {
  assert.throws(() => normalizeNatalChart({ ...validChart(), birthDate: '1990-02-30' }));
  assert.throws(() => normalizeNatalChart({ ...validChart(), birthDate: '2990-01-01' }));
});

test('rejects out-of-range coordinates and malformed planet positions', () => {
  assert.throws(() => normalizeNatalChart({ ...validChart(), latitude: 91 }));
  assert.throws(() => normalizeNatalChart({
    ...validChart(), planets: [{ ...validChart().planets[0], longitude: 900 }],
  }));
});

test('rejects oversized or malformed collections', () => {
  assert.throws(() => normalizeNatalChart({ ...validChart(), planets: [] }));
  assert.throws(() => normalizeNatalChart({ ...validChart(), houses: Array(13).fill(validChart().houses[0]) }));
  assert.throws(() => normalizeNatalChart({ ...validChart(), aspects: [{ first: '<script>', second: 'Moon', name: 'x', orb: 'NaN' }] }));
});

test('supports charts calculated without an exact birth time', () => {
  const chart = normalizeNatalChart({ ...validChart(), birthTime: null, timeUnknown: true, ascendant: null, midheaven: null, houses: [] });
  assert.equal(chart.timeUnknown, true);
  assert.equal(chart.birthTime, null);
  assert.equal(chart.ascendant, null);
});

test('requires a valid time when the birth time is known', () => {
  assert.throws(() => normalizeNatalChart({ ...validChart(), birthTime: null, timeUnknown: false }));
  assert.throws(() => normalizeNatalChart({ ...validChart(), birthTime: '25:70' }));
});
