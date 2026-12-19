import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeCustomSpread, normalizeLearningProgress } from '../server/tarotAcademy.js';

test('custom spreads accept 2 to 10 safe named positions', () => {
  const result = normalizeCustomSpread({ title: 'Мой путь', positions: [{ label: 'Суть', prompt: 'Что важно?' }, { label: 'Шаг', prompt: '' }] });
  assert.equal(result.title, 'Мой путь');
  assert.equal(result.positions.length, 2);
});

test('custom spread validation rejects unsafe or oversized payloads', () => {
  assert.throws(() => normalizeCustomSpread({ title: '<script>', positions: [{ label: 'a' }, { label: 'b' }] }));
  assert.throws(() => normalizeCustomSpread({ title: 'Мой путь', positions: [{ label: 'Одна' }] }));
  assert.throws(() => normalizeCustomSpread({ title: 'Мой путь', positions: Array.from({ length: 11 }, (_, i) => ({ label: 'Позиция ' + i })) }));
});

test('learning progress deduplicates cards and validates quiz counters', () => {
  assert.deepEqual(normalizeLearningProgress({ learnedCards: ['Шут', 'Шут', 'Маг'], quizCorrect: 2, quizAttempts: 3 }), { learnedCards: ['Шут', 'Маг'], quizCorrect: 2, quizAttempts: 3 });
  assert.throws(() => normalizeLearningProgress({ learnedCards: ['Шут'], quizCorrect: 3, quizAttempts: 2 }));
  assert.throws(() => normalizeLearningProgress({ learnedCards: Array(79).fill('Шут'), quizCorrect: 0, quizAttempts: 0 }));
});
