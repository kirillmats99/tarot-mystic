import test from 'node:test';
import assert from 'node:assert/strict';
import { restoreClaim, storeProgress, drawOrder, todaysReading } from '../src/readingProgress.js';

function memoryStorage() {
  const values = new Map();
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key),
  };
}
const spreads = [{ id: 'love', count: 3 }, { id: 'daily', count: 1 }];
const row = { claimToken: 'first', spreadId: 'love', tier: 99 };
const draft = { order: [7, 6, 1], open: [1], question: 'Личный вопрос' };

test('only the same account and reservation resume the same cards and question', () => {
  const storage = memoryStorage();
  const restore = (owner = 42, data = row) => restoreClaim(data, owner, spreads, 78, storage);
  storeProgress(restore(), draft, storage);
  assert.deepEqual(restore().draft, draft);
  assert.equal(restore(43).draft, null);
  assert.equal(restore(42, { ...row, claimToken: 'second' }).draft, null);
  storeProgress(restore(), null, storage);
  assert.equal(restore().draft, null);
});

test('invalid local progress falls back to the original reservation without changing tier', () => {
  const storage = memoryStorage();
  const restore = () => restoreClaim(row, 42, spreads, 78, storage);
  for (const changes of [{ order: [1,1,1] }, { order: [78,0,1] }, { order: [1] },
    { open: [0,1,2] }, { open: [-1] }, { open: [1,1] }, { question: 'x'.repeat(501) }]) {
    storeProgress(restore(), { ...draft, ...changes }, storage);
    assert.equal(restore().draft, null);
    assert.equal(restore().tier, 99);
  }
  assert.equal(restoreClaim(row, 42, spreads, 78, {getItem(){ throw Error(); }}).draft, null);
});

test('custom spreads retain positions and invalid reservations cannot start a reading', () => {
  const restore = changes => restoreClaim({ ...row, ...changes }, 42, spreads, 78, memoryStorage());
  for (const invalid of [{ tier: 0 }, { spreadId: 'daily' }, { spreadId: 'custom_removed' }, { claimToken: '' }]) {
    assert.equal(restore(invalid), null);
  }
  const positions = [{ label: 'Начало' }, { label: 'Итог' }];
  const custom = restore({ spreadId: 'custom_1', positions, title: 'Путь' });
  assert.equal(custom.spread.count, 2);
  assert.deepEqual(custom.spread.positions, positions);
});

test('drawing up to ten cards never duplicates a card', () => {
  for (const count of [1, 3, 10]) {
    const order = drawOrder(78, count);
    assert.equal(order.length, count);
    assert.equal(new Set(order).size, count);
    assert.ok(order.every(i => Number.isInteger(i) && i >= 0 && i < 78));
  }
});

test('daily shortcut accepts only a local or confirmed card from today', () => {
  const now = new Date(2026, 5, 6, 0, 5);
  const local = { id: now.getTime(), spread: 'daily', cards: [{ name: 'Луна' }] };
  const remote = { ...local, id: '5', createdAt: now.toISOString() };
  const items = [{...local, id: now.getTime() - 600000}, {...local, spread:'love'}, {...local, cards:[]}];
  assert.equal(todaysReading(items, now), undefined);
  for (const valid of [local, remote]) assert.equal(todaysReading([...items, valid], now), valid);
});
