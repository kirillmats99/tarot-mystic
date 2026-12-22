import test from 'node:test';
import assert from 'node:assert/strict';
import { formatZonedDate, getZonedClock, normalizeTimeZone } from '../src/astroTime.js';

test('normalizes missing and invalid IANA time zones safely', () => {
  assert.equal(normalizeTimeZone('Europe/Amsterdam'), 'Europe/Amsterdam');
  assert.equal(normalizeTimeZone(''), 'UTC');
  assert.equal(normalizeTimeZone('not/a-real-zone'), 'UTC');
  assert.equal(normalizeTimeZone(null), 'UTC');
});

test('reads wall-clock fields in the requested time zone', () => {
  const instant = new Date('2026-12-22T12:00:00.000Z');
  const amsterdam = getZonedClock(instant, 'Europe/Amsterdam');
  assert.deepEqual(
    { year: amsterdam.year, month: amsterdam.month, date: amsterdam.date, hour: amsterdam.hour, minute: amsterdam.minute },
    { year: 2026, month: 12, date: 22, hour: 13, minute: 0 },
  );
  const invalid = getZonedClock(instant, 'broken-zone');
  assert.equal(invalid.timeZone, 'UTC');
  assert.equal(invalid.hour, 12);
});

test('formats dates without throwing for legacy invalid time-zone values', () => {
  const instant = new Date('2026-12-22T12:00:00.000Z');
  assert.equal(formatZonedDate(instant, 'broken-zone', 'en-GB'), '22 December 2026');
});
