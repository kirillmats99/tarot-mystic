import test from 'node:test';
import assert from 'node:assert/strict';
import { getAstroUi } from '../src/astroUiTranslations.js';

test('natal and compatibility interfaces have first-wave translations', () => {
  for (const locale of ['ru', 'en', 'es', 'pt-BR']) {
    const copy = getAstroUi(locale);
    for (const key of ['natalTitleAccent','birthDate','calculateNatal','transitsTitle','reportTitle','compatibilityTitle','personOne','calculatePair','shareButton']) {
      assert.equal(typeof copy[key], 'string', locale + ' missing ' + key);
      assert.ok(copy[key].length > 1, locale + ' has empty ' + key);
    }
  }
});

test('unsupported locales fall back to English', () => {
  assert.deepEqual(getAstroUi('de'), getAstroUi('en'));
});

test('first-wave translations are distinct and include payment price copy', () => {
  assert.notEqual(getAstroUi('en').birthDate, getAstroUi('es').birthDate);
  assert.match(getAstroUi('en').buyReport, /99/);
  assert.match(getAstroUi('pt-BR').buyReport, /99/);
});
