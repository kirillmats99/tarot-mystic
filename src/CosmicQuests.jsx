import { accountKey } from './accountCache.js';
import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Moon, Sparkles, Orbit, Compass, Check, LockKeyhole, Trophy, Flame, Star } from 'lucide-react';
import { getLocalDateKey, loadMoodEntries } from './moodJournal.js';
import { qualityText as tx } from './qualityLocale.js';
import './cosmic-quests.css';

const QUEST_KEY = accountKey('lunora-cosmic-quests-v1');
function readQuestState() {
  try {
    const value = JSON.parse(localStorage.getItem(QUEST_KEY) || '{}');
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch { return {}; }
}
function markQuest(id, date = getLocalDateKey()) {
  const state = readQuestState();
  const next = { ...state, [date]: { ...(state[date] || {}), [id]: true } };
  try { localStorage.setItem(QUEST_KEY, JSON.stringify(next)); } catch {}
  return next;
}

export default function CosmicQuests({ initData = '', apiBase = '', onBack, onDaily, onMood, onMoon, dailyUsed, readingCount = 0, currentStreak = 0, hasProfile = false, locale = 'en' }) {
  const today = getLocalDateKey();
  const [questState, setQuestState] = useState(readQuestState);
  const [cloudReady,setCloudReady]=useState(!initData);
  useEffect(()=>{
    if(!initData||!apiBase){setCloudReady(true);return undefined;}
    let cancelled=false;
    fetch(apiBase + '/api/user-state?' + new URLSearchParams({ key:'quests' }), { headers: { 'X-Telegram-Init-Data': initData } })
      .then(async response=>{const data=await response.json().catch(()=>({}));if(!response.ok||!data.ok)throw new Error('sync');return data;})
      .then(data=>{
        if(cancelled)return;
        const remote=data.state&&typeof data.state==='object'?data.state:{};
        const local=readQuestState();
        const merged={...remote};
        Object.entries(local).forEach(([day,state])=>{merged[day]={...(merged[day]||{}),...(state||{})};});
        setQuestState(merged);
        try{localStorage.setItem(QUEST_KEY,JSON.stringify(merged));}catch{}
      }).catch(()=>{}).finally(()=>{if(!cancelled)setCloudReady(true);});
    return ()=>{cancelled=true;};
  },[initData,apiBase]);
  useEffect(()=>{
    if(!cloudReady||!initData||!apiBase)return;
    fetch(apiBase+'/api/user-state',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({initData,key:'quests',state:questState})}).catch(()=>{});
  },[questState,cloudReady,initData,apiBase]);
  const moodDone = useMemo(() => loadMoodEntries().some(entry => entry.date === today), [today]);
  const moonDone = Boolean(questState[today]?.moon);
  const dailyDone = Boolean(dailyUsed);
  const tasks = [
    { id: 'daily', icon: Moon, title: tx(locale,'Открой карту дня','Reveal your card of the day'), detail: tx(locale,'Одна бесплатная карта для спокойного взгляда на сегодняшний день.','One free card to reflect on the day ahead.'), done: dailyDone, action: onDaily, actionLabel: dailyDone ? tx(locale,'Уже открыта','Already revealed') : tx(locale,'Открыть карту','Reveal card') },
    { id: 'mood', icon: Sparkles, title: tx(locale,'Отметь своё состояние','Check in with yourself'), detail: tx(locale,'Небольшая пауза, чтобы заметить и назвать свои чувства.','Take a short pause to notice and name how you feel.'), done: moodDone, action: onMood, actionLabel: moodDone ? tx(locale,'Отмечено','Completed') : tx(locale,'Сделать чек-ин','Check in') },
    { id: 'moon', icon: Orbit, title: tx(locale,'Исследуй лунный ритм','Explore the lunar rhythm'), detail: tx(locale,'Загляни в календарь и выбери день, о котором хочется узнать больше.','Visit the calendar and choose a day you would like to explore.'), done: moonDone, action: () => { const next = markQuest('moon', today); setQuestState(next); onMoon?.(); }, actionLabel: moonDone ? tx(locale,'Исследовано','Explored') : tx(locale,'Открыть календарь','Open calendar') }
  ];
  const completed = tasks.filter(task => task.done).length;
  const achievements = [
    { icon: Star, title: tx(locale,'Первый шаг','First step'), detail: tx(locale,'Сделай свой первый расклад.','Complete your first Tarot reading.'), done: readingCount >= 1 },
    { icon: Sparkles, title: tx(locale,'Исследователь','Explorer'), detail: tx(locale,'Сохрани пять раскладов в истории.','Save five readings to your history.'), done: readingCount >= 5 },
    { icon: Orbit, title: tx(locale,'Личный космос','Personal cosmos'), detail: tx(locale,'Заполни профиль рождения.','Complete your birth profile.'), done: hasProfile },
    { icon: Flame, title: tx(locale,'Постоянство','Consistency'), detail: tx(locale,'Собери серию из семи дней.','Build a seven-day streak.'), done: currentStreak >= 7 }
  ];
  const unlocked = achievements.filter(item => item.done).length;
  return <main className="content-page cosmic-quests-page">
    <button className="back-link" onClick={onBack}><ArrowLeft size={16}/> {tx(locale,'На главную','Home')}</button>
    <div className="cosmic-quests-heading"><span className="eyebrow">LUNORA · {tx(locale,'ТВОЙ ПУТЬ','YOUR JOURNEY')}</span><div className="cosmic-quests-orbit"><Compass size={28}/></div><h2>{tx(locale,'Космические','Cosmic')} <span>{tx(locale,'миссии','missions')}</span></h2><p>{tx(locale,'Маленькие ритуалы, которые помогают чаще возвращаться к себе.','Small rituals that help you reconnect with yourself.')}</p></div>
    <section className="quest-daily-panel">
      <div className="quest-panel-top"><div><span className="eyebrow">{tx(locale,'МИССИЯ ДНЯ','DAILY MISSION')}</span><h3>{tx(locale,'Три шага к себе','Three steps back to yourself')}</h3></div><div className="quest-progress-count">{completed}<small>/ 3</small></div></div>
      <div className="quest-progress-track"><span style={{ width: (completed / tasks.length * 100) + '%' }}/></div>
      <p className="quest-progress-caption">{completed === 3 ? tx(locale,'Сегодня ты уделил(а) время всем трём ритуалам.','You made time for all three rituals today.') : tx(locale,'Каждый шаг можно выполнить в своём темпе.','Take each step at your own pace.')}</p>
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
      <div className="quest-section-heading"><div><span className="eyebrow">{tx(locale,'ТВОИ ОТКРЫТИЯ','YOUR DISCOVERIES')}</span><h3>{tx(locale,'Коллекция достижений','Achievement collection')}</h3></div><span className="quest-achievement-count"><Trophy size={15}/> {unlocked}/{achievements.length}</span></div>
      <div className="quest-achievement-grid">{achievements.map(item => {
        const Icon = item.icon;
        return <article className={'quest-achievement' + (item.done ? ' unlocked' : '')} key={item.title}>
          <div className="quest-achievement-icon">{item.done ? <Icon size={22}/> : <LockKeyhole size={19}/>}</div>
          <b>{item.title}</b><p>{item.detail}</p><small>{item.done ? tx(locale,'ДОСТИЖЕНИЕ ОТКРЫТО','ACHIEVEMENT UNLOCKED') : tx(locale,'ЕЩЁ ВПЕРЕДИ','STILL AHEAD')}</small>
        </article>;
      })}</div>
    </section>
    <p className="quest-privacy-note">{tx(locale,'Прогресс сохраняется на устройстве и синхронизируется с Telegram-аккаунтом при подключении; без сети остаётся локальная копия. Это символические отметки — без рейтингов, обязательств и обещаний наград.','Progress is saved on this device and synced with your Telegram account when connected; an offline copy remains available. These are symbolic check-ins, with no rankings, obligations or promised rewards.')}</p>
  </main>;
}
