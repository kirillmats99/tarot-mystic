import React from 'react';
import { ArrowLeft, Star, Sparkles, ChevronRight, BookOpen } from 'lucide-react';
import './reading-collections.css';
export default function ReadingCollections({ onBack, readings = [], onOpenReading, onToggleFavorite, busyId = '' }) {
  return <main className="content-page reading-collections-page">
    <button className="back-link" onClick={onBack}><ArrowLeft size={16}/> На главную</button>
    <header className="reading-collections-heading">
      <span className="eyebrow">LUNORA · ЛИЧНАЯ КОЛЛЕКЦИЯ</span><div className="reading-collections-emblem"><Star size={25}/></div>
      <h2>Избранные <span>расклады</span></h2><p>Собери в одном месте расклады, к которым хочется вернуться.</p>
      <div className="reading-collections-count"><BookOpen size={15}/> {readings.length} сохранено</div>
    </header>
    {readings.length ? <section className="reading-collections-list" aria-label="Избранные расклады">
      {readings.map((reading) => <article className="reading-collection-item" key={reading.id}>
        <button type="button" className="reading-collection-open" onClick={() => onOpenReading?.(reading)}>
          <span className="reading-collection-icon"><Sparkles size={19}/></span><span className="reading-collection-copy">
            <b>{reading.title || 'Расклад Таро'}</b><small>{reading.date || 'Дата не указана'} · {reading.cards?.length || 0} карт</small>
            {reading.question && <em>«{reading.question}»</em>}{reading.personalNote && <span className="reading-collection-note">Есть личная заметка</span>}
          </span><ChevronRight size={17}/>
        </button>
        <button type="button" className="reading-collection-remove" onClick={() => onToggleFavorite?.(reading)} disabled={busyId === String(reading.id)} aria-label={'Убрать из избранного: ' + (reading.title || 'расклад')}><Star size={17} fill="currentColor"/></button>
      </article>)}
    </section> : <section className="reading-collections-empty"><div><Star size={28}/></div><h3>Коллекция пока пуста</h3>
      <p>Открой любой сохранённый расклад и нажми «Сохранить в избранное». Он появится здесь и останется в твоём аккаунте.</p><button type="button" onClick={onBack}>Вернуться на главную</button>
    </section>}
    <p className="reading-collections-privacy">Избранное хранится в твоём личном архиве LUNORA и синхронизируется через Telegram-аккаунт.</p>
  </main>;
}
