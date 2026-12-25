import React, { useState } from 'react';
import { Search, ChevronRight, X, Star } from 'lucide-react';
import { CardBack } from './NightSky.jsx';
import { localizeTarotCardName } from './tarotTranslations.js';

export default function ReadingArchive({ items, locale, onOpen }) {
  const [query, setQuery] = useState('');
  const term = query.trim().toLocaleLowerCase(locale);
  const results = items.filter(item => !term || [
    item.title, item.question, item.personalNote, item.date,
    ...item.cards.flatMap(c => [c.name, c.en, localizeTarotCardName(c.name, locale)]),
  ].some(value => value?.toLocaleLowerCase(locale).includes(term)));
  return <section className="reading-archive">
    <div className="archive-search">
      <Search size={18}/>
      <input type="text" inputMode="search" aria-label="Поиск по истории"
        placeholder="Карта, вопрос или заметка" value={query} onChange={event => setQuery(event.target.value)}/>
      {query && <button aria-label="Очистить поиск" onClick={()=>setQuery('')}><X size={18}/></button>}
    </div>
    <p role="status">{term ? 'Найдено' : 'Последние расклады'} · {results.length}</p>
    {!results.length && <p>Попробуй другое название карты или часть вопроса.</p>}
    {results.map(item => <button key={item.id} className="archive-entry" onClick={()=>onOpen(item)}>
      <CardBack/>
      <span>
        <small>{item.date}{item.personalNote && ' · с заметкой'}</small>
        <b>{item.title} {item.isFavorite && <Star size={14} fill="currentColor" aria-label="В избранном"/>}</b>
        <em>{item.cards.map(card=>localizeTarotCardName(card.name, locale)).join(' · ')}</em>
      </span>
      <ChevronRight size={17}/>
    </button>)}
  </section>;
}
