import React, { useMemo, useState } from 'react';
import { ArrowLeft, Sparkles, Moon, BookOpen, Heart, Orbit, CalendarDays, Clock3, ChevronRight } from 'lucide-react';
import { loadMoodEntries } from './moodJournal.js';
import './cosmic-timeline.css';

const QUEST_KEY = 'lunora-cosmic-quests-v1';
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
const formatDate = (date) => new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric', month: 'long', year: 'numeric'
}).format(date);
const formatTime = (date) => new Intl.DateTimeFormat('ru-RU', {
  hour: '2-digit', minute: '2-digit'
}).format(date);

export default function CosmicTimeline({ onBack, onOpenReading, historyItems = [], profile = null }) {
  const [filter, setFilter] = useState('all');
  const events = useMemo(() => {
    const items = [];
    if (profile?.birthDate) {
      const birth = parseDate(profile.birthDate + 'T12:00:00');
      if (birth) items.push({
        id: 'birth-profile', type: 'profile', date: birth,
        title: 'Начало твоей истории', detail: 'Дата рождения · личный космический профиль',
        icon: CalendarDays
      });
    }
    for (const reading of historyItems) {
      const date = parseDate(reading.createdAt || reading.timestamp || reading.date);
      if (!date) continue;
      items.push({
        id: 'reading-' + String(reading.id ?? items.length), type: 'reading', date,
        title: reading.title || 'Расклад Таро',
        detail: (reading.cards?.length || 0) + ' карт' + (reading.personalNote ? ' · есть личная заметка' : ''),
        reading,
        icon: BookOpen
      });
    }
    for (const entry of loadMoodEntries()) {
      const [year, month, day] = entry.date.split('-').map(Number);
      const date = new Date(year, month - 1, day, 12);
      items.push({
        id: 'mood-' + entry.date, type: 'mood', date,
        title: 'Ты прислушался к себе',
        detail: ({ bright: 'Воодушевление', calm: 'Спокойствие', steady: 'Нейтральное состояние', tired: 'Усталость', tense: 'Напряжение' })[entry.mood] || 'Отметка настроения',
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
        title: 'Исследование лунного ритма', detail: 'Ты заглянул в лунный календарь',
        icon: Moon
      });
    }
    return items.sort((a, b) => b.date - a.date);
  }, [historyItems, profile?.birthDate]);
  const visible = events.filter((event) => filter === 'all' || event.type === filter);
  const filters = [
    { id: 'all', label: 'Всё' },
    { id: 'reading', label: 'Таро' },
    { id: 'mood', label: 'Состояние' },
    { id: 'ritual', label: 'Ритуалы' },
    { id: 'profile', label: 'Профиль' }
  ];
  return <main className="content-page cosmic-timeline-page">
    <button className="back-link" onClick={onBack}><ArrowLeft size={16}/> На главную</button>
    <header className="cosmic-timeline-heading">
      <span className="eyebrow">LUNORA · ТВОЙ ПУТЬ</span>
      <div className="cosmic-timeline-emblem"><Orbit size={30}/></div>
      <h2>Твоя космическая <span>история</span></h2>
      <p>Моменты, открытия и маленькие шаги, из которых складывается твоя личная вселенная.</p>
      <div className="cosmic-timeline-total"><Sparkles size={15}/> {events.length} {events.length === 1 ? 'событие' : events.length >= 2 && events.length <= 4 ? 'события' : 'событий'} сохранено</div>
    </header>
    <div className="cosmic-timeline-filters" role="group" aria-label="Фильтр событий">
      {filters.map((item) => <button key={item.id} className={filter === item.id ? 'active' : ''} onClick={() => setFilter(item.id)}>{item.label}</button>)}
    </div>
    {visible.length ? <section className="cosmic-timeline-list" aria-label="Хронология событий">
      {visible.map((event) => {
        const Icon = event.icon;
        return <article className={'cosmic-timeline-event timeline-' + event.type} key={event.id}>
          <div className="cosmic-timeline-marker"><Icon size={18}/></div>
          {event.type === 'reading' && event.reading ? (
            <button type="button" className="cosmic-timeline-event-body cosmic-timeline-event-open" onClick={() => onOpenReading?.(event.reading)} aria-label={'Открыть расклад: ' + event.title}>
              <time dateTime={event.date.toISOString()}>{formatDate(event.date)} · {formatTime(event.date)}</time>
              <h3>{event.title}</h3>
              {event.detail && <p>{event.detail}</p>}
              <span className="cosmic-timeline-open-label">Открыть расклад <ChevronRight size={14}/></span>
            </button>
          ) : (
            <div className="cosmic-timeline-event-body">
              <time dateTime={event.date.toISOString()}>{formatDate(event.date)}</time>
              <h3>{event.title}</h3>
              {event.detail && <p>{event.detail}</p>}
            </div>
          )}
        </article>;
      })}
    </section> : <section className="cosmic-timeline-empty">
      <div><Clock3 size={28}/></div>
      <h3>{events.length ? 'Пока нет событий в этом разделе' : 'Твоя история только начинается'}</h3>
      <p>{events.length ? 'Выбери другой фильтр, чтобы увидеть сохранённые моменты.' : 'Сделай расклад, отметь своё состояние или исследуй лунный календарь — важные моменты появятся здесь.'}</p>
    </section>}
    <p className="cosmic-timeline-privacy">Хронология собирается из доступной истории раскладов, отметок настроения и ритуалов на этом устройстве. Она не является предсказанием и не отправляет личные записи другим пользователям.</p>
  </main>;
}
