import test from 'node:test';
import assert from 'node:assert/strict';
import { isRussian, qualityText, qualityDateLocale } from '../src/qualityLocale.js';

test('quality pages use Russian copy only for the Russian locale', () => {
  assert.equal(qualityText('ru', 'Лунный календарь', 'Lunar calendar'), 'Лунный календарь');
  assert.equal(qualityText('en', 'Лунный календарь', 'Lunar calendar'), 'Lunar calendar');
  assert.equal(qualityText('de', 'Лунный календарь', 'Lunar calendar'), 'Lunar calendar');
});

test('date formatting follows the selected RU or EN locale', () => {
  assert.equal(isRussian('ru'), true);
  assert.equal(isRussian('en'), false);
  assert.equal(qualityDateLocale('ru'), 'ru-RU');
  assert.equal(qualityDateLocale('en'), 'en-US');
  assert.equal(qualityDateLocale('de'), 'en-US');
});
