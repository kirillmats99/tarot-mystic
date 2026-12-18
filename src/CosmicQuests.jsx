import React, { useMemo, useState } from 'react';
import { ArrowLeft, Moon, Sparkles, Orbit, Compass, Check, LockKeyhole, Trophy, Flame, Star } from 'lucide-react';
import { getLocalDateKey, loadMoodEntries } from './moodJournal.js';
import './cosmic-quests.css';

const QUEST_KEY = 'lunora-cosmic-quests-v1';
function readQuestState() {
  try {
    const value = JSON.parse(localStorage.getItem(QUEST_KEY) || '{}');
    return value && typeof value === 'object' ? value : {};
  } catch { return {}; }
}
function markQuest(id, date = getLocalDateKey()) {
  const state = readQuestState();
  const next = { ...state, [date]: { ...(state[date] || {}), [id]: true } };
  try { localStorage.setItem(QUEST_KEY, JSON.stringify(next)); } catch {}
  return next;
}

export default function CosmicQuests({ onBack, onDaily, onMood, onMoon, dailyUsed, readingCount = 0, currentStreak = 0, hasProfile = false }) {
  const today = getLocalDateKey();
  const [questState, setQuestState] = useState(readQuestState);
  const moodDone = useMemo(() => loadMoodEntries().some(entry => entry.date === today), [today]);
  const moonDone = Boolean(questState[today]?.moon);
  const dailyDone = Boolean(dailyUsed);
  const tasks = [
    { id: 'daily', icon: Moon, title: 'Открой карту дня', detail: 'Одна бесплатная карта для спокойного взгляда на сегодняшний день.', done: dailyDone, action: onDaily, actionLabel: dailyDone ? 'Уже открыта' : 'Открыть карту' },
    { id: 'mood', icon: Sparkles, title: 'Отметь своё состояние', detail: 'Небольшая пауза, чтобы заметить и назвать свои чувства.', done: moodDone, action: onMood, actionLabel: moodDone ? 'Отмечено' : 'Сделать чек-ин' },
    { id: 'moon', icon: Orbit, title: 'Исследуй лунный ритм', detail: 'Загляни в календарь и выбери день, о котором хочется узнать больше.', done: moonDone, action: () => { const next = markQuest('moon', today); setQuestState(next); onMoon?.(); }, actionLabel: moonDone ? 'Исследовано' : 'Открыть календарь' }
  ];
  const completed = tasks.filter(task => task.done).length;
  const achievements = [
    { icon: Star, title: 'Первый шаг', detail: 'Сделай свой первый расклад.', done: readingCount >= 1 },
    { icon: Sparkles, title: 'Исследователь', detail: 'Сохрани пять раскладов в истории.', done: readingCount >= 5 },
    { icon: Orbit, title: 'Личный космос', detail: 'Заполни профиль рождения.', done: hasProfile },
    { icon: Flame, title: 'Постоянство', detail: 'Собери серию из семи дней.', done: currentStreak >= 7 }
  ];
  const unlocked = achievements.filter(item => item.done).length;
  return <main className="content-page cosmic-quests-page">
    <button className="back-link" onClick={onBack}><ArrowLeft size={16}/> На главную</button>
    <div className="cosmic-quests-heading"><span className="eyebrow">LUNORA · ТВОЙ ПУТЬ</span><div className="cosmic-quests-orbit"><Compass size={28}/></div><h2>Космические <span>миссии</span></h2><p>Маленькие ритуалы, которые помогают чаще возвращаться к себе.</p></div>
    <section className="quest-daily-panel">
      <div className="quest-panel-top"><div><span className="eyebrow">МИССИЯ ДНЯ</span><h3>Три шага к себе</h3></div><div className="quest-progress-count">{completed}<small>/ 3</small></div></div>
      <div className="quest-progress-track"><span style={{ width: (completed / tasks.length * 100) + '%' }}/></div>
      <p className="quest-progress-caption">{completed === 3 ? 'Сегодня ты уделил(а) время всем трём ритуалам.' : 'Каждый шаг можно выполнить в своём темпе.'}</p>
      <div className="quest-task-list">{tasks.map(task => {
        const Icon = task.icon;
        return <article className={'quest-task' + (task.done ? ' is-done' : '')} key={task.id}>
          <div className="quest-task-icon">{task.done ? <Check size={19}/> : <Icon size={19}/>}</div>
          <div className="quest-task-copy"><b>{task.title}</b><p>{task.detail}</p></div>
          <button type="button" disabled={task.done} onClick={task.action}>{task.actionLabel}</button>
        </article>;
      })}</div>
    </section>
    <section className="quest-achievements">
      <div className="quest-section-heading"><div><span className="eyebrow">ТВОИ ОТКРЫТИЯ</span><h3>Коллекция достижений</h3></div><span className="quest-achievement-count"><Trophy size={15}/> {unlocked}/{achievements.length}</span></div>
      <div className="quest-achievement-grid">{achievements.map(item => {
        const Icon = item.icon;
        return <article className={'quest-achievement' + (item.done ? ' unlocked' : '')} key={item.title}>
          <div className="quest-achievement-icon">{item.done ? <Icon size={22}/> : <LockKeyhole size={19}/>}</div>
          <b>{item.title}</b><p>{item.detail}</p><small>{item.done ? 'ДОСТИЖЕНИЕ ОТКРЫТО' : 'ЕЩЁ ВПЕРЕДИ'}</small>
        </article>;
      })}</div>
    </section>
    <p className="quest-privacy-note">Прогресс миссий и коллекция достижений сохраняются локально на этом устройстве. Это символические отметки — без рейтингов, обязательств и обещаний наград.</p>
  </main>;
}
