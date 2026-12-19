import React, { useMemo, useState } from 'react';
import { ArrowLeft, Search, X, Sparkles, BookOpen, Filter } from 'lucide-react';
import { filterTarotCards, getTarotCardMeta } from './tarotLibrary.js';
import './tarot-library.css';

const FILTERS = [
  { id: 'all', label: 'Все 78' },
  { id: 'major', label: 'Старшие арканы' },
  { id: 'Кубков', label: 'Кубки' },
  { id: 'Пентаклей', label: 'Пентакли' },
  { id: 'Мечей', label: 'Мечи' },
  { id: 'Жезлов', label: 'Жезлы' },
];

const SUIT_CONTEXT = {
  'Кубков': { title: 'Чувства и отношения', prompt: 'Что я сейчас чувствую на самом деле, и как могу бережно отнестись к этим чувствам?' },
  'Пентаклей': { title: 'Дела и устойчивость', prompt: 'Какой практический шаг поможет укрепить мою опору в этой ситуации?' },
  'Мечей': { title: 'Мысли и решения', prompt: 'Какие факты мне известны, а что пока остаётся предположением?' },
  'Жезлов': { title: 'Энергия и действие', prompt: 'Куда я хочу направить свою энергию и с чего могу начать?' },
};

export default function TarotLibrary({ deck = [], cardArt = {}, assetBase = '', getMeaning, onBack }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [selectedName, setSelectedName] = useState('');
  const entries = useMemo(() => deck.map((card, index) => getTarotCardMeta(card, index, cardArt)), [deck, cardArt]);
  const visible = useMemo(() => filterTarotCards(entries, query, filter), [entries, query, filter]);
  const selected = entries.find((card) => card.name === selectedName);
  const selectedContext = selected?.suit ? SUIT_CONTEXT[selected.suit] : null;
  const meaning = selected && typeof getMeaning === 'function' ? getMeaning(selected.name) : '';

  return <main className="content-page tarot-library-page">
    <button className="back-link" type="button" onClick={selected ? () => setSelectedName('') : onBack}><ArrowLeft size={16}/> {selected ? 'Ко всем картам' : 'Назад в Таро'}</button>
    <header className="tarot-library-heading">
      <span className="eyebrow">LUNORA · БИБЛИОТЕКА СИМВОЛОВ</span>
      <h2>78 карт <span>Таро</span></h2>
      <p className="muted intro">Изучай значения в своём темпе. Каждая карта — повод взглянуть на ситуацию с новой стороны.</p>
    </header>

    {selected ? <section className="tarot-card-detail" aria-live="polite">
      <div className="tarot-card-detail-art">
        <div className="tarot-card-placeholder"><Sparkles size={27}/><span>{selected.name}</span></div>
        {selected.imageFile && <img src={assetBase + encodeURIComponent(selected.imageFile)} alt={'Карта Таро: ' + selected.name} loading="lazy" decoding="async" onError={(event) => { event.currentTarget.style.display = 'none'; }}/>}
      </div>
      <div className="tarot-card-detail-copy">
        <span className="tarot-card-category">{selected.isMajor ? 'СТАРШИЙ АРКАН' : 'МЛАДШИЙ АРКАН · ' + selected.suit.toUpperCase()}</span>
        <h3>{selected.name}</h3>
        <p className="tarot-card-english">{selected.english}</p>
        <div className="tarot-card-meaning"><b>Основное значение</b><p>{meaning || 'Эта карта помогает рассмотреть ситуацию внимательнее и заметить доступные варианты действий.'}</p></div>
        <div className="tarot-card-reflection"><span>ВОПРОС ДЛЯ СЕБЯ</span><p>{selectedContext?.prompt || 'Какую важную тему или перемену эта карта помогает мне заметить сейчас?'}</p></div>
        {selectedContext && <div className="tarot-card-theme"><BookOpen size={15}/><span>{selectedContext.title}</span></div>}
        <small className="tarot-library-note">Значение дано как символическая подсказка для саморефлексии, а не как предсказание или гарантия событий.</small>
      </div>
    </section> : <>
      <label className="tarot-library-search"><Search size={17}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Найти карту по названию…" aria-label="Поиск карты по названию"/>{query && <button type="button" onClick={() => setQuery('')} aria-label="Очистить поиск"><X size={16}/></button>}</label>
      <div className="tarot-library-filter-label"><Filter size={13}/> ФИЛЬТРЫ</div>
      <div className="tarot-library-filters" role="group" aria-label="Фильтр карт по арканам и мастям">
        {FILTERS.map((item) => <button key={item.id} type="button" className={filter === item.id ? 'active' : ''} aria-pressed={filter === item.id} onClick={() => setFilter(item.id)}>{item.label}</button>)}
      </div>
      <div className="tarot-library-result-count" aria-live="polite">Показано {visible.length} из {entries.length} карт</div>
      {visible.length ? <div className="tarot-library-grid">
        {visible.map((card) => <button type="button" className="tarot-library-card" key={card.name} onClick={() => setSelectedName(card.name)} aria-label={'Открыть значение карты ' + card.name}>
          <span className="tarot-library-card-art"><span className="tarot-card-placeholder"><Sparkles size={18}/></span>{card.imageFile && <img src={assetBase + encodeURIComponent(card.imageFile)} alt="" loading="lazy" decoding="async" onError={(event) => { event.currentTarget.style.display = 'none'; }}/>}</span>
          <b>{card.name}</b><small>{card.isMajor ? 'Старший аркан' : card.suit}</small>
        </button>)}
      </div> : <div className="tarot-library-empty"><BookOpen size={26}/><b>Карта не найдена</b><span>Попробуй изменить запрос или выбрать другую масть.</span><button type="button" onClick={() => { setQuery(''); setFilter('all'); }}>Сбросить фильтры</button></div>}
    </>}
  </main>;
}
