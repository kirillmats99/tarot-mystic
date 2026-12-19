import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPersonalReminder, getReminderLocalDate } from '../server/reminders.js';

test('uses the recipient timezone when choosing the reminder date', () => {
  const instant = new Date('2026-12-19T00:30:00.000Z');
  assert.equal(getReminderLocalDate('Europe/Amsterdam', instant), '2026-12-19');
  assert.equal(getReminderLocalDate('America/Los_Angeles', instant), '2026-12-18');
});

test('falls back to UTC for an invalid legacy timezone instead of losing the reminder', () => {
  assert.equal(getReminderLocalDate('Not/A-Timezone', new Date('2026-01-02T01:00:00.000Z')), '2026-01-02');
});

test('birthday message uses the stored calendar date and takes priority over daily content', () => {
  const message = buildPersonalReminder(
    { display_name: 'Алекс', birth_date: '1990-12-19', zodiac_sign: 'Стрелец', reminder_timezone: 'Europe/Amsterdam' },
    new Date('2026-12-19T08:00:00.000Z')
  );
  assert.match(message, /С днём рождения, Алекс/);
  assert.doesNotMatch(message, /Гороскоп|Карта дня/);
});

test('derives a missing zodiac sign from birth date and uses the matching zodiac symbol', () => {
  const message = buildPersonalReminder(
    { birth_date: '1990-08-15', zodiac_sign: null, reminder_timezone: 'UTC' },
    new Date('2026-12-19T12:00:00.000Z')
  );
  assert.match(message, /♌ Гороскоп · Лев/);
  assert.doesNotMatch(message, /♈ Гороскоп/);
});

test('keeps daily content deterministic for the same local date and personalizes it by zodiac sign', () => {
  const now = new Date('2026-12-19T12:00:00.000Z');
  const aries = buildPersonalReminder({ zodiac_sign: 'Овен', reminder_timezone: 'UTC' }, now);
  const taurus = buildPersonalReminder({ zodiac_sign: 'Телец', reminder_timezone: 'UTC' }, now);
  assert.equal(aries, buildPersonalReminder({ zodiac_sign: 'Овен', reminder_timezone: 'UTC' }, now));
  assert.notEqual(aries, taurus);
  assert.match(aries, /🃏 Карта дня/);
  assert.match(aries, /🌙 Лунный ритм/);
});
