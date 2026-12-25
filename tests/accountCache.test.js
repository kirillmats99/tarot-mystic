import test from 'node:test';
import assert from 'node:assert/strict';
import { accountKey, cacheValue, mergeHistory } from '../src/accountCache.js';
import { SUPPORTED_LOCALES } from '../src/i18n.js';
import { navigation } from '../src/navigation.js';

test('private caches isolate both accounts, guest and unowned legacy keys', () => {
  const key = id => accountKey('people', { initDataUnsafe: { user: { id } } });
  assert.equal(new Set([key(1), key(2), key(null), 'people']).size, 4);
  assert.equal(key('invalid'), key(null));
});

test('history refresh keeps unsynced readings and refreshes server entries', () => {
  const pending = { id: Date.now() };
  const remote = { id: '1', isFavorite: true };
  assert.deepEqual(mergeHistory([pending, { id: '1' }], [remote]), [pending, remote]);
  assert.equal(cacheValue('missing-storage', '[]'), false);
});

test('every supported locale has navigation and loading text', () => {
  for (const { code } of SUPPORTED_LOCALES) {
    const nav = navigation(code);
    assert.ok(Object.values(nav).every(Boolean));
    if (code !== 'en') assert.notEqual(nav.label, navigation('en').label);
  }
});
