export const isRussian = (locale) => locale === 'ru';
export const qualityText = (locale, ru, en) => isRussian(locale) ? ru : en;
export const qualityDateLocale = (locale) => isRussian(locale) ? 'ru-RU' : 'en-US';
