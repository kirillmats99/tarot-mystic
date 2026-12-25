import { accountKey } from './accountCache.js';
export const MOOD_OPTIONS = [
  { id: 'bright', label: 'Воодушевление', emoji: '☀️' },
  { id: 'calm', label: 'Спокойствие', emoji: '🌿' },
  { id: 'steady', label: 'Нейтрально', emoji: '🌙' },
  { id: 'tired', label: 'Усталость', emoji: '☁️' },
  { id: 'tense', label: 'Напряжение', emoji: '🌧️' },
];
export const MOOD_STORAGE_KEY = accountKey('lunora-mood-journal-v1');
const VALID_MOODS = new Set(MOOD_OPTIONS.map((mood) => mood.id));
const RETENTION_DAYS = 90;

function isValidDateKey(value) {
  if (typeof value !== 'string') return false;
  const match = new RegExp('^([0-9]{4})-([0-9]{2})-([0-9]{2})$').exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export function getLocalDateKey(date = new Date()) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}

export function normalizeMoodEntries(entries) {
  if (!Array.isArray(entries)) return [];
  const byDate = new Map();
  for (const entry of entries) {
    if (!entry || !isValidDateKey(entry.date) || !VALID_MOODS.has(entry.mood)) continue;
    byDate.set(entry.date, { date: entry.date, mood: entry.mood });
  }
  return [...byDate.values()].sort((a, b) => b.date.localeCompare(a.date)).slice(0, RETENTION_DAYS);
}

export function upsertMoodEntry(entries, mood, date = getLocalDateKey()) {
  if (!VALID_MOODS.has(mood)) throw new TypeError('Unknown mood');
  if (!isValidDateKey(date)) throw new TypeError('Invalid date');
  return normalizeMoodEntries([{ date, mood }, ...normalizeMoodEntries(entries).filter((entry) => entry.date !== date)]);
}

export function getMoodWeek(entries, today = new Date()) {
  const byDate = new Map(normalizeMoodEntries(entries).map((entry) => [entry.date, entry.mood]));
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (6 - index));
    const key = getLocalDateKey(date);
    return { date: key, label: date.toLocaleDateString('ru-RU', { weekday: 'short' }).replace('.', ''), mood: byDate.get(key) || null };
  });
}

export function loadMoodEntries(storage = globalThis.localStorage) {
  try { return storage ? normalizeMoodEntries(JSON.parse(storage.getItem(MOOD_STORAGE_KEY) || '[]')) : []; }
  catch { return []; }
}

export function saveMoodEntries(entries, storage = globalThis.localStorage) {
  try { if (!storage) return false; storage.setItem(MOOD_STORAGE_KEY, JSON.stringify(normalizeMoodEntries(entries))); return true; }
  catch { return false; }
}
/** Summarize the last 30 local calendar days without assigning clinical meaning. */
export function getMoodInsights(entries, today = new Date()) {
  const end = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 12);
  const start = new Date(end.getFullYear(), end.getMonth(), end.getDate() - 29, 12);
  const startKey = getLocalDateKey(start);
  const endKey = getLocalDateKey(end);
  const recent = normalizeMoodEntries(entries).filter((entry) => entry.date >= startKey && entry.date <= endKey);
  const counts = MOOD_OPTIONS.map((mood) => ({
    ...mood,
    count: recent.filter((entry) => entry.mood === mood.id).length,
  }));
  const dominant = counts.reduce((best, item) => item.count > (best?.count || 0) ? item : best, null);
  return { recordedDays: recent.length, dominantMood: dominant?.count ? dominant.id : null, counts };
}
