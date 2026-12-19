import test from 'node:test';
import assert from 'node:assert/strict';
import { filterTarotCards, getTarotCardMeta } from '../src/tarotLibrary.js';

const majors = ['Шут','Маг','Верховная Жрица','Императрица','Император','Иерофант','Влюблённые','Колесница','Сила','Отшельник','Колесо Фортуны','Справедливость','Повешенный','Смерть','Умеренность','Дьявол','Башня','Звезда','Луна','Солнце','Суд','Мир'];
const ranks = [['Туз','ACE'],['Двойка','TWO'],['Тройка','THREE'],['Четвёрка','FOUR'],['Пятёрка','FIVE'],['Шестёрка','SIX'],['Семёрка','SEVEN'],['Восьмёрка','EIGHT'],['Девятка','NINE'],['Десятка','TEN'],['Паж','PAGE'],['Рыцарь','KNIGHT'],['Королева','QUEEN'],['Король','KING']];
const suits = [['Кубков','CUPS'],['Пентаклей','PENTACLES'],['Мечей','SWORDS'],['Жезлов','WANDS']];
const deck = [
  ...majors.map((name) => [name, name.toUpperCase(), '']),
  ...suits.flatMap(([suit, englishSuit]) => ranks.map(([rank, englishRank]) => [rank + ' ' + suit, englishRank + ' OF ' + englishSuit, '', suit + '.jpg'])),
];
const entries = deck.map((card, index) => getTarotCardMeta(card, index, { 'Шут': '00_Fool.jpg' }));

test('library metadata covers all 78 unique cards', () => {
  assert.equal(entries.length, 78);
  assert.equal(new Set(entries.map((card) => card.name)).size, 78);
  assert.equal(entries.filter((card) => card.isMajor).length, 22);
  assert.equal(entries.filter((card) => !card.isMajor).length, 56);
});

test('major and minor arcana are classified correctly', () => {
  assert.equal(entries[0].category, 'major');
  assert.equal(entries[21].category, 'major');
  assert.equal(entries[22].category, 'Кубков');
  assert.equal(entries[77].category, 'Жезлов');
});

test('filters return one complete suit or the major arcana', () => {
  assert.equal(filterTarotCards(entries, '', 'major').length, 22);
  for (const [suit] of suits) assert.equal(filterTarotCards(entries, '', suit).length, 14);
  assert.equal(filterTarotCards(entries).length, 78);
});

test('search matches Russian and English names without changing card order', () => {
  assert.deepEqual(filterTarotCards(entries, 'шут').map((card) => card.name), ['Шут']);
  assert.deepEqual(filterTarotCards(entries, 'KING OF WANDS').map((card) => card.name), ['Король Жезлов']);
  assert.equal(filterTarotCards(entries, 'no-such-card').length, 0);
});

test('card artwork resolves major and minor asset names', () => {
  assert.equal(entries[0].imageFile, '00_Fool.jpg');
  assert.equal(entries[22].imageFile, 'Кубков.jpg');
});
