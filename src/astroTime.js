export function normalizeTimeZone(timeZone) {
  if (typeof timeZone !== 'string' || !timeZone.trim()) return 'UTC';
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: timeZone.trim() }).format(new Date(0));
    return timeZone.trim();
  } catch {
    return 'UTC';
  }
}

export function getZonedClock(date = new Date(), timeZone = 'UTC') {
  const safeTimeZone = normalizeTimeZone(timeZone);
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: safeTimeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return {
    year: Number(values.year),
    month: Number(values.month),
    date: Number(values.day),
    hour: Number(values.hour),
    minute: Number(values.minute),
    timeZone: safeTimeZone,
  };
}

export function formatZonedDate(date, timeZone = 'UTC', locale = 'ru-RU', options = {}) {
  return new Intl.DateTimeFormat(locale, {
    timeZone: normalizeTimeZone(timeZone),
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    ...options,
  }).format(date);
}
