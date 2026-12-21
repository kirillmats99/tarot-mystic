import test from 'node:test';
import assert from 'node:assert/strict';
import { getAstroExplorerCopy } from '../src/astroExplorerTranslations.js';

test('astrology explorer has first-wave copy and all eight planet names', () => {
  for (const locale of ['ru', 'en', 'es', 'pt-BR']) {
    const copy = getAstroExplorerCopy(locale);
    assert.equal(copy.planetNames.length, 8);
    assert.equal(copy.days.length, 8);
    assert.equal(copy.years.length, 8);
    assert.ok(copy.title.length > 3);
    assert.ok(copy.intro.length > 20);
    assert.ok(copy.nextText.length > 30);
    assert.ok(copy.compatText.length > 20);
  }
});

test('unsupported locale safely falls back to English', () => {
  assert.deepEqual(getAstroExplorerCopy('de'), getAstroExplorerCopy('en'));
});

test('translated planet facts are available in English, Spanish and Brazilian Portuguese', () => {
  for (const locale of ['en', 'es', 'pt-BR']) {
    const copy = getAstroExplorerCopy(locale);
    assert.equal(copy.facts.length, 8);
    assert.ok(copy.facts.every((fact) => fact.length > 40));
  }
});
