import test from 'node:test';
import assert from 'node:assert/strict';
import { getMoodInsights, getMoodWeek, loadMoodEntries, normalizeMoodEntries, saveMoodEntries, upsertMoodEntry, MOOD_STORAGE_KEY } from '../src/moodJournal.js';

test('one mood per day; a new choice replaces the previous one', () => {
  const first = upsertMoodEntry([], 'bright', '2026-12-19');
  assert.deepEqual(upsertMoodEntry(first, 'calm', '2026-12-19'), [{ date: '2026-12-19', mood: 'calm' }]);
});
test('rejects unknown moods and malformed dates', () => {
  assert.throws(() => upsertMoodEntry([], 'unknown', '2026-12-19'), TypeError);
  assert.throws(() => upsertMoodEntry([], 'calm', '19.12.2026'), TypeError);
  assert.throws(() => upsertMoodEntry([], 'calm', '2026-02-30'), TypeError);
});
test('normalization removes invalid records, deduplicates dates and retains newest 90 entries', () => {
  const entries = Array.from({ length: 100 }, (_, index) => ({ date: new Date(2026, 0, 1 + index).toISOString().slice(0, 10), mood: 'calm' }));
  entries.push({ date: '2026-04-10', mood: 'bright' }, { date: 'bad-date', mood: 'tense' }, { date: '2026-04-11', mood: 'unknown' });
  const result = normalizeMoodEntries(entries);
  assert.equal(result.length, 90);
  assert.equal(result[0].date, '2026-04-10');
  assert.equal(result[0].mood, 'bright');
});
test('week view returns seven consecutive local dates', () => {
  const week = getMoodWeek([{ date: '2026-12-19', mood: 'bright' }], new Date(2026, 11, 19, 12));
  assert.equal(week.length, 7);
  assert.equal(week[6].date, '2026-12-19');
  assert.equal(week[6].mood, 'bright');
  assert.equal(week[0].date, '2026-12-13');
});
test('storage helpers tolerate malformed and unavailable storage', () => {
  const memory = { value: null, getItem(key) { assert.equal(key, MOOD_STORAGE_KEY); return this.value; }, setItem(key, value) { assert.equal(key, MOOD_STORAGE_KEY); this.value = value; } };
  assert.deepEqual(loadMoodEntries(memory), []);
  assert.equal(saveMoodEntries([{ date: '2026-12-19', mood: 'calm' }], memory), true);
  assert.deepEqual(loadMoodEntries(memory), [{ date: '2026-12-19', mood: 'calm' }]);
  memory.value = '{broken';
  assert.deepEqual(loadMoodEntries(memory), []);
  assert.equal(saveMoodEntries([], null), false);
});
test('30-day insights count only valid entries in the local date window', () => {
  const entries = [
    { date: '2026-12-19', mood: 'calm' },
    { date: '2026-12-18', mood: 'calm' },
    { date: '2026-12-10', mood: 'bright' },
    { date: '2026-11-19', mood: 'tense' },
    { date: '2026-12-20', mood: 'tense' },
  ];
  const result = getMoodInsights(entries, new Date(2026, 11, 19, 12));
  assert.equal(result.recordedDays, 3);
  assert.equal(result.dominantMood, 'calm');
  assert.deepEqual(result.counts.map((item) => item.count), [1, 2, 0, 0, 0]);
});
test('30-day insights handle an empty journal without inventing a dominant mood', () => {
  const result = getMoodInsights([], new Date(2026, 11, 19, 12));
  assert.equal(result.recordedDays, 0);
  assert.equal(result.dominantMood, null);
  assert.deepEqual(result.counts.map((item) => item.count), [0, 0, 0, 0, 0]);
});
