import test from 'node:test';
import assert from 'node:assert/strict';
import { localizeTarotCardName, localizeTarotCardMeaning, getLocalizedTarotSuitName } from '../src/tarotTranslations.js';

test('localizes all 22 Major Arcana names in the first-wave languages', () => {
  for (const locale of ['ru', 'en', 'es', 'pt-BR']) {
    assert.equal(localizeTarotCardName('Шут', locale).length > 2, true);
    assert.equal(localizeTarotCardName('Мир', locale).length > 2, true);
  }
  assert.equal(localizeTarotCardName('Шут', 'en'), 'The Fool');
  assert.equal(localizeTarotCardName('Шут', 'es'), 'El Loco');
  assert.equal(localizeTarotCardName('Шут', 'pt-BR'), 'O Louco');
});

test('localizes Minor Arcana names and all four suits', () => {
  assert.equal(localizeTarotCardName('Туз Кубков', 'en'), 'Ace of Cups');
  assert.equal(localizeTarotCardName('Король Мечей', 'es'), 'Rey de Espadas');
  assert.equal(localizeTarotCardName('Десятка Жезлов', 'pt-BR'), 'Dez de Paus');
  assert.equal(getLocalizedTarotSuitName('Пентаклей', 'en'), 'Pentacles');
});

test('provides a non-empty localized meaning for every card in the 78-card deck', () => {
  const majors = ['Шут','Маг','Верховная Жрица','Императрица','Император','Иерофант','Влюблённые','Колесница','Сила','Отшельник','Колесо Фортуны','Справедливость','Повешенный','Смерть','Умеренность','Дьявол','Башня','Звезда','Луна','Солнце','Суд','Мир'];
  const ranks = ['Туз','Двойка','Тройка','Четвёрка','Пятёрка','Шестёрка','Семёрка','Восьмёрка','Девятка','Десятка','Паж','Рыцарь','Королева','Король'];
  const suits = ['Кубков','Пентаклей','Мечей','Жезлов'];
  const deck = [...majors, ...suits.flatMap(suit => ranks.map(rank => rank + ' ' + suit))];
  for (const locale of ['en', 'es', 'pt-BR']) {
    for (const card of deck) {
      assert.ok(localizeTarotCardName(card, locale), locale + ':' + card);
      assert.ok(localizeTarotCardMeaning(card, locale).length > 30, locale + ':' + card);
    }
  }
  assert.equal(localizeTarotCardMeaning('Шут', 'ru'), '');
});
