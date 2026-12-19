const SUITS = ['Кубков', 'Пентаклей', 'Мечей', 'Жезлов'];

export function getTarotCardMeta(card, index, cardArt = {}) {
  const name = String(card?.[0] || '');
  const suit = SUITS.find((item) => name.endsWith(' ' + item)) || '';
  const isMajor = index < 22;
  return {
    name,
    english: String(card?.[1] || ''),
    isMajor,
    suit,
    category: isMajor ? 'major' : suit,
    imageFile: String(card?.[3] || cardArt[name] || ''),
  };
}

export function filterTarotCards(cards, query = '', filter = 'all') {
  const normalized = String(query || '').trim().toLocaleLowerCase('ru');
  return (Array.isArray(cards) ? cards : []).filter((card) => {
    const matchesFilter = filter === 'all'
      || (filter === 'major' && card.isMajor)
      || (filter !== 'major' && card.suit === filter);
    if (!matchesFilter) return false;
    if (!normalized) return true;
    return (card.name + ' ' + card.english).toLocaleLowerCase('ru').includes(normalized);
  });
}
