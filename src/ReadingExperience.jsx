import React, { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import { CardBack } from './NightSky.jsx';
import { localizeTarotCardName, localizeTarotCardMeaning } from './tarotTranslations.js';

const levels = { 50: 'Обычный', 99: 'Глубокий', 149: 'Премиум' };

export function ResumeReadings({ claims, onResume, disabled, error, retry }) {
  if (!claims.length && !error) return null;
  return <section className="resume-readings" aria-label="Незавершённые расклады">
    {error && <button className="resume-retry" onClick={retry}>Не удалось проверить начатые расклады. Повторить</button>}
    {claims.map(claim => <button key={claim.claimToken} disabled={disabled}
      className="resume-reading" onClick={() => onResume(claim)}>
      <CardBack/>
      <span><small>Продолжить без доплаты</small>
        <b>{claim.spread.title}</b>
        <em>{levels[claim.tier]} · Открыто {claim.draft?.open.length || 0} из {claim.spread.count}</em>
      </span>
      <ChevronRight size={20}/>
    </button>)}
  </section>;
}

function Artwork({ card, locale }) {
  const [failed, setFailed] = useState(false);
  if (!card.image || failed) return <span className="art-placeholder">
    <CardBack/><span>{localizeTarotCardName(card.name, locale)}</span>
  </span>;
  return <img src={card.image} alt={localizeTarotCardName(card.name, locale)}
    loading="lazy" decoding="async" onError={() => setFailed(true)}/>;
}

export function ReadingGallery({ reading, positions, locale, getMeaning }) {
  const [index, setIndex] = useState(null);
  const dialog = useRef(null);
  const cards = reading.cards;
  const card = cards[index ?? 0];
  const [uncovered,setUncovered]=useState([]);
  const annual=reading.spread==='annual';
  const shift = delta => setIndex(value => (value + delta + cards.length) % cards.length);
  const name = item => localizeTarotCardName(item.name, locale);
  const position = i => cards[i].positionLabel || positions[i] || String(i + 1);
  const open = i => {
    setIndex(i);
    dialog.current.showModal();
    dialog.current.scrollTop = 0;
  };
  return <>
    {annual&&uncovered.length<cards.length&&<button className="secondary-btn full" onClick={()=>setUncovered(cards.map((_,i)=>i))}>Открыть все карты</button>}
    <section className={'reading-gallery' + (cards.length === 1 ? ' single' : '')} aria-label="Карты расклада">
      {cards.map((item, i) => annual&&!uncovered.includes(i)?<button key={i} onClick={()=>setUncovered(old=>[...old,i])}>
        <span className="gallery-art"><CardBack/></span><b>{position(i)}</b><small>Открыть карту</small>
      </button>:<button key={i} onClick={() => open(i)}
        aria-haspopup="dialog" aria-label={position(i) + ' · ' + name(item)}>
        <span className="gallery-art"><Artwork card={item} locale={locale}/><Expand size={14}/></span>
        <span className="gallery-label">{position(i)}</span>
        <b>{name(item)}</b>
      </button>)}
    </section>
    <dialog onClose={() => setIndex(null)} ref={dialog} className="card-viewer" aria-label="Просмотр карты"
      onClick={event => { if (event.target === dialog.current) dialog.current.close(); }}
      onKeyDown={event => {
        if (cards.length < 2) return;
        if (event.key === 'ArrowRight') shift(1);
        if (event.key === 'ArrowLeft') shift(-1);
      }}>
      <div>
        <header><span>{index + 1} / {cards.length} · {position(index ?? 0)}</span>
          <button aria-label="Закрыть" onClick={() => dialog.current.close()}><X/></button>
        </header>
        <div className="viewer-stage">
          {cards.length > 1 && <button aria-label="Предыдущая карта" onClick={()=>shift(-1)}><ChevronLeft/></button>}
          <div className="gallery-art">{index !== null && <Artwork key={index} card={card} locale={locale}/>}</div>
          {cards.length > 1 && <button aria-label="Следующая карта" onClick={()=>shift(1)}><ChevronRight/></button>}
        </div>
        <h3 aria-live="polite">{name(card)}</h3>
        <p>{localizeTarotCardMeaning(card.name, locale) || getMeaning(card.name)}</p>
        <button className="viewer-read" onClick={() => {
          dialog.current.close();
          const target = document.getElementById('card-meaning-' + index);
          target?.focus({ preventScroll: true });
          target?.scrollIntoView({ block: 'start' });
        }}>К толкованию <ChevronRight size={17}/></button>
      </div>
    </dialog>
  </>;
}

