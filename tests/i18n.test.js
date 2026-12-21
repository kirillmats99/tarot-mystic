import test from 'node:test';
import assert from 'node:assert/strict';
import { detectLocale, normalizeLocale, translate, SUPPORTED_LOCALES } from '../src/i18n.js';

test('normalizes supported language tags and regional variants', () => {
  assert.equal(normalizeLocale('en-US'), 'en');
  assert.equal(normalizeLocale('es-MX'), 'es');
  assert.equal(normalizeLocale('pt'), 'pt-BR');
  assert.equal(normalizeLocale('pt-PT'), null);
  assert.equal(normalizeLocale('ru_RU'), 'ru');
  assert.equal(normalizeLocale('xx-YY'), null);
});

test('prefers Telegram language and then browser language without IP lookup', () => {
  assert.equal(detectLocale({ telegramLanguage: 'es', browserLanguages: ['de-DE'] }), 'es');
  assert.equal(detectLocale({ telegramLanguage: 'xx', browserLanguages: ['pt-BR', 'en'] }), 'pt-BR');
  assert.equal(detectLocale({ telegramLanguage: 'xx', browserLanguages: ['xx'] }), 'en');
});

test('exposes the planned 12 locale choices', () => {
  assert.equal(SUPPORTED_LOCALES.length, 12);
  assert.deepEqual(SUPPORTED_LOCALES.map(({ code }) => code), ['ru','en','es','pt-BR','de','fr','it','ja','ko','tr','ar','id']);
});

test('returns localized profile settings strings for first-wave languages', () => {
  assert.equal(translate('en', 'language'), 'App language');
  assert.equal(translate('es', 'language'), 'Idioma de la aplicación');
  assert.equal(translate('pt-BR', 'language'), 'Idioma do aplicativo');
  assert.equal(translate('ru', 'language'), 'Язык приложения');
});

test('uses English fallback for languages awaiting translation', () => {
  assert.equal(translate('de', 'language'), 'App language');
});

test('provides first-wave translations for onboarding and daily dashboard', () => {
  for (const locale of ['ru', 'en', 'es', 'pt-BR']) {
    assert.ok(translate(locale, 'onboardingTitle').length > 5);
    assert.ok(translate(locale, 'nameQuestion').length > 5);
    assert.ok(translate(locale, 'dailyOpen').length > 5);
    assert.ok(translate(locale, 'moonCalendar').length > 3);
    assert.ok(translate(locale, 'reminderBody').length > 10);
  }
  assert.equal(translate('de', 'onboardingTitle'), translate('en', 'onboardingTitle'));
});

test('provides first-wave Tarot library and navigation translations', () => {
  for (const locale of ['ru', 'en', 'es', 'pt-BR']) {
    for (const key of ['libraryEyebrow', 'searchCard', 'notFound', 'academyTitle', 'practice', 'tarotSpace', 'newSpread', 'profileSettings']) {
      assert.ok(translate(locale, key).length > 2, locale + ':' + key);
    }
  }
  assert.equal(translate('de', 'libraryEyebrow'), translate('en', 'libraryEyebrow'));
});
