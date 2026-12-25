// Annual reading domain model. Checkout must enforce pricing on the server.
export function annualReadingPrice({ subscribed = false, now = new Date() } = {}) {
  if (subscribed === true) return 199;
  const time = new Date(now).getTime();
  if (!Number.isFinite(time)) throw new TypeError('Invalid date');
  return time < Date.parse('2027-01-08T00:00:00+03:00') ? 249 : 399;
}
export function annualReadingSlots(year = 2027, locale = 'ru') {
  if (!Number.isInteger(year) || year < 1900 || year > 2200) throw new RangeError('Invalid year');
  const formatter = new Intl.DateTimeFormat(locale, { month: 'long', timeZone: 'UTC' });
  return [...Array.from({ length: 12 }, (_, month) => ({
    id: 'month-' + (month + 1), month: month + 1, year,
    label: formatter.format(new Date(Date.UTC(year, month, 1)))
  })), { id: 'theme', year, label: locale === 'ru' ? 'Тема года' : 'Year theme' }];
}
