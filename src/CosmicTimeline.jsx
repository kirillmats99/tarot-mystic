import { accountKey } from './accountCache.js';
import React, { useMemo, useState } from 'react';
import { ArrowLeft, Sparkles, Moon, BookOpen, Heart, Orbit, CalendarDays, Clock3, ChevronRight } from 'lucide-react';
import { loadMoodEntries } from './moodJournal.js';
import { qualityText as tx, qualityDateLocale } from './qualityLocale.js';
import './cosmic-timeline.css';

const QUEST_KEY = accountKey('lunora-cosmic-quests-v1');
const readQuestState = () => {
  try {
    const value = JSON.parse(localStorage.getItem(QUEST_KEY) || '{}');
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch { return {}; }
};
const parseDate = (value) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};
const pluralCards = (count, locale) => {
  if (locale !== 'ru') return count === 1 ? 'card' : 'cards';
  const n = Math.abs(count) % 100, last = n % 10;
  if (n > 10 && n < 20) return 'карт';
  if (last > 1 && last < 5) return 'карты';
  return last === 1 ? 'карта' : 'карт';
};

export default function CosmicTimeline({ onBack, onOpenReading, historyItems = [], profile = null, locale = 'en' }) {
  const [filter, setFilter] = useState('all');
  const dateLocale = qualityDateLocale(locale);
  const events = useMemo(() => {
    const items = [];
    if (profile?.birthDate) {
      const birth = parseDate(profile.birthDate + 'T12:00:00');
      if (birth) items.push({
        id: 'birth-profile', type: 'profile', date: birth,
        title: tx(locale,'Начало твоей истории','The beginning of your story'),
        detail: tx(locale,'Дата рождения · личный космический профиль','Date of birth · your personal cosmic profile'),
        icon: CalendarDays
      });
    }
    for (const reading of historyItems) {
      const date = parseDate(reading.createdAt || reading.timestamp || reading.date);
      if (!date) continue;
      const count = reading.cards?.length || 0;
      items.push({
        id: 'reading-' + String(reading.id ?? items.length), type: 'reading', date,
        title: reading.title || tx(locale,'Расклад Таро','Tarot reading'),
        detail: count + ' ' + pluralCards(count,locale) + (reading.personalNote ? tx(locale,' · есть личная заметка',' · personal note added') : ''),
        reading,
        icon: BookOpen
      });
    }
    for (const entry of loadMoodEntries()) {
      const [year, month, day] = entry.date.split('-').map(Number);
      const date = new Date(year, month - 1, day, 12);
      const moods = locale === 'ru'
        ? { bright:'Воодушевление', calm:'Спокойствие', steady:'Нейтральное состояние', tired:'Усталость', tense:'Напряжение' }
        : { bright:'Inspired', calm:'Calm', steady:'Neutral mood', tired:'Tired', tense:'Tense' };
      items.push({
        id: 'mood-' + entry.date, type: 'mood', date,
        title: tx(locale,'Ты прислушался к себе','You checked in with yourself'),
        detail: moods[entry.mood] || tx(locale,'Отметка настроения','Mood check-in'),
        icon: Heart
      });
    }
    const quests = readQuestState();
    for (const [day, state] of Object.entries(quests)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !state || typeof state !== 'object') continue;
      const [year, month, dateNumber] = day.split('-').map(Number);
      const date = new Date(year, month - 1, dateNumber, 12);
      if (state.moon) items.push({
        id: 'moon-' + day, type: 'ritual', date,
        title: tx(locale,'Исследование лунного ритма','Lunar rhythm explored'),
        detail: tx(locale,'Ты заглянул в лунный календарь','You visited the lunar calendar'),
        icon: Moon
      });
    }
    return items.sort((a, b) => b.date - a.date);
  }, [historyItems, profile?.birthDate, locale]);
  const visible = events.filter((event) => filter === 'all' || event.type === filter);
  const filters = [
    { id: 'all', label: tx(locale,'Всё','All') },
    { id: 'reading', label: tx(locale,'Таро','Tarot') },
    { id: 'mood', label: tx(locale,'Состояние','Mood') },
    { id: 'ritual', label: tx(locale,'Ритуалы','Rituals') },
    { id: 'profile', label: tx(locale,'Профиль','Profile') }
  ];
  const backLabel = tx(locale,'На главную','Home');
  return <main className="content-page cosmic-timeline-page">
    <button className="back-link" onClick={onBack}><ArrowLeft size={16}/> {backLabel}</button>
    <header className="cosmic-timeline-heading">
      <span className="eyebrow">LUNORA · {tx(locale,'ТВОЙ ПУТЬ','YOUR JOURNEY')}</span>
      <div className="cosmic-timeline-emblem"><Orbit size={30}/></div>
      <h2>{tx(locale,'Твоя космическая','Your cosmic')} <span>{tx(locale,'история','story')}</span></h2>
      <p>{tx(locale,'Моменты, открытия и маленькие шаги, из которых складывается твоя личная вселенная.','Moments, discoveries and small steps that make up your personal universe.')}</p>
      <div className="cosmic-timeline-total"><Sparkles size={15}/> {events.length} {tx(locale,'событий сохранено','events saved')}</div>
    </header>
    <div className="cosmic-timeline-filters" role="group" aria-label={tx(locale,'Фильтр событий','Filter events')}>
      {filters.map((item) => <button key={item.id} className={filter === item.id ? 'active' : ''} onClick={() => setFilter(item.id)}>{item.label}</button>)}
    </div>
    {visible.length ? <section className="cosmic-timeline-list" aria-label={tx(locale,'Хронология событий','Event timeline')}>
      {visible.map((event) => {
        const Icon = event.icon;
        return <article className={'cosmic-timeline-event timeline-' + event.type} key={event.id}>
          <div className="cosmic-timeline-marker"><Icon size={18}/></div>
          {event.type === 'reading' && event.reading ? (
            <button type="button" className="cosmic-timeline-event-body cosmic-timeline-event-open" onClick={() => onOpenReading?.(event.reading)} aria-label={tx(locale,'Открыть расклад: ','Open reading: ') + event.title}>
              <time dateTime={event.date.toISOString()}>{event.date.toLocaleDateString(dateLocale,{day:'numeric',month:'long',year:'numeric'})} · {event.date.toLocaleTimeString(dateLocale,{hour:'2-digit',minute:'2-digit'})}</time>
              <h3>{event.title}</h3>
              {event.detail && <p>{event.detail}</p>}
              <span className="cosmic-timeline-open-label">{tx(locale,'Открыть расклад','Open reading')} <ChevronRight size={14}/></span>
            </button>
          ) : (
            <div className="cosmic-timeline-event-body">
              <time dateTime={event.date.toISOString()}>{event.date.toLocaleDateString(dateLocale,{day:'numeric',month:'long',year:'numeric'})}</time>
              <h3>{event.title}</h3>
              {event.detail && <p>{event.detail}</p>}
            </div>
          )}
        </article>;
      })}
    </section> : <section className="cosmic-timeline-empty">
      <div><Clock3 size={28}/></div>
      <h3>{events.length ? tx(locale,'Пока нет событий в этом разделе','No events in this section yet') : tx(locale,'Твоя история только начинается','Your story is just beginning')}</h3>
      <p>{events.length ? tx(locale,'Выбери другой фильтр, чтобы увидеть сохранённые моменты.','Choose another filter to see saved moments.') : tx(locale,'Сделай расклад, отметь своё состояние или исследуй лунный календарь — важные моменты появятся здесь.','Try a reading, check in with your mood or explore the lunar calendar — meaningful moments will appear here.')}</p>
    </section>}
    <p className="cosmic-timeline-privacy">{tx(locale,'Хронология собирается из доступной истории раскладов, отметок настроения и ритуалов на этом устройстве. Она не является предсказанием и не отправляет личные записи другим пользователям.','This timeline is built from available reading history, mood check-ins and rituals on this device. It is not a prediction and does not share your personal entries with other users.')}</p>
  </main>;
}
