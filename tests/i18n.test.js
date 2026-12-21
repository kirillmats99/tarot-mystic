import test from 'node:test';
import assert from 'node:assert/strict';
import { detectLocale, normalizeLocale, translate, SUPPORTED_LOCALES } from '../src/i18n.js';

test('normalizes supported language tags and regional variants', () => {
  assert.equal(normalizeLocale('en-US'), 'en');
  assert.equal(normalizeLocale('es-MX'), 'es');
  assert.equal(normalizeLocale('pt'), 'pt-BR');
  assert.equal(normalizeLocale('pt-PT'), 'pt-BR');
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
