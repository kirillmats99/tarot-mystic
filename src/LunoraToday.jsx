import { localizeTarotCardName } from './tarotTranslations.js';
import { History } from 'lucide-react';
import { NightSky } from './NightSky.jsx';
import React, { useEffect, useMemo, useState } from 'react';
import { Moon, Sparkles, Orbit, ChevronRight, Sun, Sprout, MoonStar, Cloud, CloudRain, Clock3, BellRing, BellOff, Check } from 'lucide-react';
import './lunora-today.css';
import { getLocalDateKey, getMoodInsights, getMoodWeek, loadMoodEntries, MOOD_OPTIONS, saveMoodEntries, upsertMoodEntry } from './moodJournal.js';
import { translate as t } from './i18n.js';
const MOOD_ICONS = { bright: Sun, calm: Sprout, steady: MoonStar, tired: Cloud, tense: CloudRain };
const SYNODIC_MONTH = 29.530588853;
const KNOWN_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);
function getMoonData(now) {
 const age=((now.getTime()-KNOWN_NEW_MOON)/86400000%SYNODIC_MONTH+SYNODIC_MONTH)%SYNODIC_MONTH;
 const phase=age/SYNODIC_MONTH;
 const illumination=Math.round((1-Math.cos(2*Math.PI*phase))*50);
 const phases=[
  [0.04,0.22,'Растущий серп','Подходит для первых шагов, обучения и постепенного укрепления нового.'],
  [0.22,0.28,'Первая четверть','Полезно проверить план на практике и выбрать следующий конкретный шаг.'],
  [0.28,0.47,'Растущая Луна','Поддерживай начатое и замечай, что уже приносит результат.'],
  [0.47,0.53,'Полнолуние','Хороший момент подвести промежуточные итоги и честно назвать свои чувства.'],
  [0.53,0.72,'Убывающая Луна','Освободи место: заверши одно дело или отпусти лишнее обязательство.'],
  [0.72,0.78,'Последняя четверть','Пересмотри то, что перестало работать, и оставь только важное.'],
  [0.78,0.97,'Убывающий серп','Замедлись, восстанови силы и подготовь пространство для нового цикла.']
 ];
 const match=phases.find(([start,end])=>phase>=start&&phase<end);
 return {phase,illumination,name:match?.[2]||'Новолуние',note:match?.[3]||'Время спокойно обозначить намерение и выбрать одно небольшое начало.'};
}
const zodiacHoroscopes = {
 'Овен': { symbol:'♈', element:'ОГОНЬ', focus:'Инициатива и смелость', message:'Твоя сила сегодня — начинать, но не пытаться ускорить всех вокруг. Выбери одну задачу, где можешь проявить лидерство, и доведи первый шаг до конца.', love:'В отношениях говори прямо о желаниях, оставляя другому человеку пространство для собственного темпа.', work:'В делах лучше всего сработает короткое решительное действие вместо нескольких параллельных начинаний.', inner:'Направь избыток энергии в движение или конкретное дело.' },
 'Телец': { symbol:'♉', element:'ЗЕМЛЯ', focus:'Опора и устойчивость', message:'Сегодня полезно укрепить то, что уже имеет ценность. Не обесценивай медленный прогресс: последовательность даст больше, чем резкий поворот.', love:'Тепло проявится через надёжность, внимание к мелочам и спокойный разговор без проверок.', work:'Проверь ресурсы, сроки и детали. Практичное решение окажется перспективнее рискованного обещания.', inner:'Верни себе ощущение устойчивости через привычный ритм, отдых и заботу о теле.' },
 'Близнецы': { symbol:'♊', element:'ВОЗДУХ', focus:'Общение и новые идеи', message:'День располагает к обмену знаниями и неожиданным связям. Запиши интересную мысль, но прежде чем соглашаться, уточни детали.', love:'Не додумывай за другого. Один искренний вопрос сегодня полезнее длинной переписки намёками.', work:'Обсуждения и обучение могут открыть новый путь. Зафиксируй договорённости письменно.', inner:'Разгрузи внимание: выбери одну тему и дай ей место без постоянного переключения.' },
 'Рак': { symbol:'♋', element:'ВОДА', focus:'Чувства и личные границы', message:'Прислушайся к эмоциональному фону, но не принимай каждое переживание за окончательный ответ. Сегодня важно отличить интуицию от усталости.', love:'Мягко обозначь, что тебе нужно для чувства близости и безопасности.', work:'Сначала оцени атмосферу и реальные обстоятельства, затем принимай решение. Не бери на себя чужую ответственность.', inner:'Найди время для тишины и восстановления; забота о себе — не отступление.' },
 'Лев': { symbol:'♌', element:'ОГОНЬ', focus:'Творчество и уверенность', message:'Позволь себе быть заметным через качество и щедрость, а не через необходимость получить одобрение. Твоя идея заслуживает ясной формы.', love:'Тёплый жест или открытое признание помогут сблизиться сильнее, чем ожидание, что тебя поймут без слов.', work:'Покажи результат и предложи конкретное решение. Признание приходит легче, когда за ним стоит дело.', inner:'Поддержи внутреннюю уверенность, сравнивая себя с собственным вчерашним опытом.' },
 'Дева': { symbol:'♍', element:'ЗЕМЛЯ', focus:'Порядок и точность', message:'Разложи сложное на небольшие части. Сегодня внимательность к деталям поможет заметить то, что раньше ускользало, но не требуй от себя идеальности.', love:'Не превращай заботу в исправление другого. Сначала выслушай, затем предлагай помощь.', work:'Хороший день для проверки, планирования и завершения начатого. Оставь запас времени на непредвиденное.', inner:'Сделай достаточно хорошо — и разреши себе остановиться.' },
 'Весы': { symbol:'♎', element:'ВОЗДУХ', focus:'Баланс и партнёрство', message:'Сегодня важно не только сохранить гармонию, но и честно учесть собственные интересы. Решение будет устойчивее, если в нём есть место обеим сторонам.', love:'Не соглашайся автоматически ради мира. Спокойно озвученная потребность укрепляет близость.', work:'Переговоры и совместные решения пройдут лучше при ясных условиях и распределённых обязанностях.', inner:'Сократи лишние компромиссы и выбери то, что действительно соответствует твоим ценностям.' },
 'Скорпион': { symbol:'♏', element:'ВОДА', focus:'Глубина и обновление', message:'Ты можешь заметить скрытую причину привычной ситуации. Используй наблюдательность для понимания, а не для поспешных выводов.', love:'Доверие растёт через честность и уважение границ, а не через контроль или проверку.', work:'Сосредоточься на одной сложной задаче. Исследование причин даст больше, чем попытка быстро закрыть симптомы.', inner:'Отпусти то, что исчерпало себя, но не требуй от себя мгновенно почувствовать облегчение.' },
 'Стрелец': { symbol:'♐', element:'ОГОНЬ', focus:'Горизонты и развитие', message:'Сегодня полезно расширить взгляд: изучить новый подход, задать большой вопрос или наметить следующий этап. Сверь вдохновение с реальными шагами.', love:'Совместный интерес или разговор о будущем добавит отношениям живости. Не обещай того, что пока не проверил.', work:'Ищи возможности обучения и роста, но оцени условия до того, как брать на себя обязательства.', inner:'Сохрани любопытство и выбери одно направление, в котором хочешь стать сильнее.' },
 'Козерог': { symbol:'♑', element:'ЗЕМЛЯ', focus:'Цели и ответственность', message:'Твой прогресс строится на выдержке. Сегодня пересмотри приоритеты и отдели действительно важную цель от задач, которые просто создают ощущение занятости.', love:'Покажи близким не только надёжность, но и чувства. Не всё важное можно выразить делами.', work:'Составь реалистичный план и обозначь границы нагрузки. Последовательность важнее переработки.', inner:'Разреши себе отдых без необходимости сначала заслужить его.' },
 'Водолей': { symbol:'♒', element:'ВОЗДУХ', focus:'Свобода и нестандартный взгляд', message:'Необычная идея может подсветить выход из привычного сценария. Проверь её небольшим экспериментом, сохраняя связь с реальностью.', love:'Уважай потребность в личном пространстве — своём и другого человека. Близость не отменяет свободу.', work:'Предложи новый способ решения, но объясни его пользу простыми и конкретными словами.', inner:'Позволь себе мыслить иначе, не обязывая себя немедленно менять всё.' },
 'Рыбы': { symbol:'♓', element:'ВОДА', focus:'Интуиция и воображение', message:'Тонкие ощущения могут подсказать, на что обратить внимание. Сопоставь их с фактами и не принимай важные решения только под влиянием настроения.', love:'Сочувствие важно, но не растворяйся в чужих эмоциях. Чёткие границы помогают сохранить нежность.', work:'Творческая задача пойдёт легче, если сначала создать спокойное пространство, а затем определить конкретный результат.', inner:'Запиши сны, мысли или образы — это поможет понять собственные чувства.' }
};
const dailyThemes = [
 { title:'День ясности', prompt:'Убери лишний шум и выбери один главный ориентир.' },
 { title:'День общения', prompt:'Слова и вопросы могут прояснить то, что долго оставалось неопределённым.' },
 { title:'День баланса', prompt:'Распредели силы так, чтобы важное не вытесняло отдых.' },
 { title:'День возможностей', prompt:'Заметь небольшой шанс и проверь его простым действием.' },
 { title:'День отношений', prompt:'Внимание, честность и уважение границ сегодня особенно важны.' },
 { title:'День действий', prompt:'Переведи намерение в один конкретный и выполнимый шаг.' },
 { title:'День переосмысления', prompt:'Посмотри на привычную ситуацию с другой стороны, прежде чем делать вывод.' }
];
export function getPersonalHoroscope(sign, date) {
 const entry=zodiacHoroscopes[sign];
 if(!entry) return null;
 const dayIndex=Math.floor(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000);
 const signs=Object.keys(zodiacHoroscopes);
 const theme=dailyThemes[((dayIndex+signs.indexOf(sign))%dailyThemes.length+dailyThemes.length)%dailyThemes.length];
 return { ...entry, ...theme };
}

export default function LunoraToday({ locale = 'en', initData = '', apiBase = '', dailyUsed,dailyCard,onDaily,onAstro,onJournal,onMoonCalendar,profile,reminder={enabled:false,time:'09:00'},reminderSaving=false,onReminderToggle,onReminderTimeChange,onReminderTest,showReminderTest=false,reminderTestSending=false,onHoroscopes}) {
 const now=new Date();
 const moon=useMemo(()=>getMoonData(now),[]);
 const dateLabel=now.toLocaleDateString(locale,{weekday:'long',day:'numeric',month:'long'});
 const horoscopeDateKey=[now.getFullYear(),now.getMonth()+1,now.getDate()].join('-');
 const horoscope=useMemo(()=>getPersonalHoroscope(profile?.zodiacSign,now),[profile?.zodiacSign,horoscopeDateKey]);
 const todayKey=getLocalDateKey(now);
 const [moodEntries,setMoodEntries]=useState(()=>loadMoodEntries());
 const [moodCloudReady,setMoodCloudReady]=useState(!initData);
 const [moodSyncStatus,setMoodSyncStatus]=useState(initData?'loading':'local');
 useEffect(()=>{
  if(!initData||!apiBase){setMoodCloudReady(true);setMoodSyncStatus('local');return undefined;}
  let cancelled=false;
  fetch(apiBase + '/api/user-state?' + new URLSearchParams({ key:'mood' }), { headers: { 'X-Telegram-Init-Data': initData } })
   .then(async response=>{const data=await response.json().catch(()=>({}));if(!response.ok||!data.ok)throw new Error(data.error||'Sync unavailable');return data;})
   .then(data=>{
    if(cancelled)return;
    const merged=[...loadMoodEntries(),...(Array.isArray(data.state)?data.state:[])];
    const byDate=new Map();merged.forEach(entry=>{if(entry&&entry.date&&entry.mood)byDate.set(entry.date,entry);});
    const next=[...byDate.values()].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,90);
    setMoodEntries(next);saveMoodEntries(next);setMoodSyncStatus('synced');
   })
   .catch(()=>{if(!cancelled)setMoodSyncStatus('local');})
   .finally(()=>{if(!cancelled)setMoodCloudReady(true);});
  return ()=>{cancelled=true;};
 },[initData,apiBase]);

 const todayMood=moodEntries.find((entry)=>entry.date===todayKey)?.mood||null;
 const moodWeek=useMemo(()=>getMoodWeek(moodEntries,now),[moodEntries,horoscopeDateKey]);
 const moodInsights=useMemo(()=>getMoodInsights(moodEntries,now),[moodEntries,horoscopeDateKey]);
 useEffect(()=>{
  saveMoodEntries(moodEntries);
  if(!moodCloudReady||!initData||!apiBase)return;
  fetch(apiBase+'/api/user-state',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({initData,key:'mood',state:moodEntries})})
   .then(response=>{if(!response.ok)throw new Error('sync');setMoodSyncStatus('synced');})
   .catch(()=>setMoodSyncStatus('local'));
 },[moodEntries,moodCloudReady,initData,apiBase]);
 const chooseMood=(mood)=>setMoodEntries((current)=>upsertMoodEntry(current,mood,todayKey));
 const moodLabels=new Map(MOOD_OPTIONS.map((mood)=>[mood.id,mood]));
 return <section className="today-dashboard today-dashboard-compact">
  <div className="today-heading"><div><h2>{t(locale, 'todayTitle')} <span>LUNORA</span></h2><p>{dateLabel}</p></div><button className="today-journal" aria-label={t(locale, "dailyHistory")} title={t(locale, "dailyHistory")} onClick={onJournal}><History size={18}/></button></div>
  <article className="today-welcome-card">
   <NightSky />
   <div className="sky-copy">
   <div className="today-card-kicker"><Sparkles size={15}/> {t(locale, 'day')}</div>
   <h3>{horoscope ? horoscope.title : locale === 'ru' ? 'Карта дня' : ({es: 'Carta del día', 'pt-BR': 'Carta do dia'}[locale] || 'Daily card')}</h3>
   <p>{horoscope ? horoscope.prompt : locale === 'ru' ? 'Один вопрос, одна карта и подсказка на сегодня.' : ({es: 'Una pregunta, una carta y una reflexión para hoy.', 'pt-BR': 'Uma pergunta, uma carta e uma reflexão para hoje.'}[locale] || 'One question, one card and a thought for today.')}</p>
   </div>
   {profile?.zodiacSign && <div className="today-welcome-meta">{profile.zodiacSign} · {moon.name}</div>}
   {horoscope && <details className="today-insight-details"><summary>Подробнее о прогнозе</summary><p>{horoscope.message}</p><div><b>Отношения</b><span>{horoscope.love}</span><b>Дела и деньги</b><span>{horoscope.work}</span><b>Внутреннее состояние</b><span>{horoscope.inner}</span></div><small>Символическая подсказка по солнечному знаку, не предсказание событий.</small></details>}
   <button className="today-welcome-action" type="button" onClick={onDaily}><span>{dailyCard ? localizeTarotCardName(dailyCard.name, locale) + ' · ' + (locale === 'ru' ? 'Карта дня' : ({es: 'Carta del día', 'pt-BR': 'Carta do dia'}[locale] || 'Daily card')) : dailyUsed ? t(locale, 'dailyHistory') : t(locale, 'dailyOpen')}</span><ChevronRight size={17}/></button>
   <button className="today-horoscope-link" type="button" onClick={onHoroscopes}>Все гороскопы <ChevronRight size={15}/></button>
  </article>
  <div className="today-compact-grid">
   <button className="today-compact-card" type="button" onClick={onMoonCalendar}>
    <span className="today-compact-icon"><Moon size={19}/></span><small>{t(locale, 'moon')}</small><b>{moon.name}</b><span>{moon.illumination}% освещённости</span><i>{t(locale, 'moonCalendar')} <ChevronRight size={14}/></i>
   </button>
   <button className="today-compact-card" type="button" onClick={onAstro}>
    <span className="today-compact-icon"><Orbit size={19}/></span><small>{t(locale, 'astrology')}</small><b>{t(locale, 'natal')}</b><span>{t(locale, 'planets')}</span><i>{t(locale, 'explore')} <ChevronRight size={14}/></i>
   </button>
  </div>
  <details className="today-insight-details today-moon-details"><summary>О лунном ритме</summary><p>{moon.note}</p><small>Фаза и освещённость рассчитаны приблизительно по среднему синодическому месяцу.</small></details>
  <article className="today-card today-mood-card today-mood-compact">
   <div className="today-card-kicker"><Sparkles size={15}/> {t(locale, 'mood')}</div>
   <div className="today-mood-compact-heading"><h3>{todayMood ? t(locale, 'moodSaved') : t(locale, 'moodQuestion')}</h3><span>{todayMood ? React.createElement(MOOD_ICONS[todayMood] || Sparkles, { size: 23, strokeWidth: 1.5 }) : <Sparkles size={23} strokeWidth={1.5}/>}</span></div>
   <div className="today-mood-options" role="group" aria-label="Выбери настроение на сегодня">
    {MOOD_OPTIONS.map((mood)=><button key={mood.id} type="button" className="today-mood-option" aria-label={mood.label} title={mood.label} aria-pressed={todayMood===mood.id} onClick={()=>chooseMood(mood.id)}>{React.createElement(MOOD_ICONS[mood.id] || Sparkles, { className: 'today-mood-glyph', size: 25, strokeWidth: 1.45, 'aria-hidden': true })}</button>)}
   </div>
   <div className="today-mood-footer"><small>{moodSyncStatus==='synced' ? 'Синхронизируется с твоим Telegram-аккаунтом.' : moodSyncStatus==='loading' ? 'Проверяем облачную копию…' : 'Локальная копия на этом устройстве.'}</small><span>{moodInsights.recordedDays} из 30 дней отмечено</span></div>
   <details className="today-insight-details today-mood-history"><summary>Мои наблюдения за неделю</summary><div className="today-mood-week" aria-label="Настроение за последние семь дней">{moodWeek.map((day)=><div className={"today-mood-day"+(day.mood?" has-mood":"")} key={day.date}><b title={day.mood ? moodLabels.get(day.mood)?.label : "Нет отметки"}>{day.mood ? moodLabels.get(day.mood)?.emoji : "·"}</b><span>{day.label}</span></div>)}</div>{moodInsights.recordedDays>0 && <p>{moodInsights.dominantMood ? 'Чаще всего: '+moodLabels.get(moodInsights.dominantMood)?.label.toLowerCase()+'.' : 'Продолжай отмечать своё состояние.'}</p>}</details>
  </article>
  <article className="today-card today-reminder-card today-reminder-compact">
   <div className="today-reminder-top">
    <div className="today-reminder-emblem">{reminder.enabled ? <BellRing size={23} strokeWidth={1.45}/> : <BellOff size={23} strokeWidth={1.45}/>}<i/></div>
    <div className="today-reminder-copy">
     <div className="today-card-kicker"><Sparkles size={15}/> {t(locale, 'reminder')}</div>
     <h3>{reminder.enabled ? 'Твой ритуал настроен' : 'Создай свой ежедневный ритуал'}</h3>
     <p className="today-card-copy">{reminder.enabled ? 'В назначенное время LUNORA пригласит тебя уделить минуту себе.' : 'Выбери удобное время — и LUNORA бережно напомнит сделать паузу.'}</p>
    </div>
    <span className={'today-reminder-status'+(reminder.enabled?' is-active':'')}>{reminder.enabled ? <><Check size={12}/> Активен</> : 'Пауза'}</span>
   </div>
   <div className="today-reminder-settings">
    <label className="today-reminder-time"><span><Clock3 size={14}/> ВРЕМЯ РИТУАЛА</span><select value={reminder.time || '09:00'} disabled={reminderSaving} onChange={(event)=>onReminderTimeChange?.(event.target.value)}><option value="08:00">08:00</option><option value="09:00">09:00</option><option value="10:00">10:00</option><option value="12:00">12:00</option><option value="18:00">18:00</option><option value="20:00">20:00</option><option value="21:00">21:00</option></select></label>
    <button className={'today-reminder-toggle'+(reminder.enabled?' is-enabled':'')} disabled={reminderSaving || !onReminderToggle} onClick={()=>onReminderToggle(!reminder.enabled)}>{reminderSaving ? <><span className="today-reminder-spinner"/> Сохраняем…</> : reminder.enabled ? <><BellOff size={16}/> Выключить напоминание</> : <><BellRing size={16}/> Включить ритуал <ChevronRight size={16}/></>}</button>
   </div>
   {showReminderTest && <button className="today-action today-reminder-test" disabled={reminderTestSending || !onReminderTest} onClick={onReminderTest}><span>{reminderTestSending ? 'Отправляем тест…' : 'Отправить тестовое сообщение'}</span><ChevronRight size={16}/></button>}
   <small className="today-disclaimer today-reminder-note">Время указано по часовому поясу устройства. Настройку можно изменить или отключить в любой момент.</small>
  </article>
 </section>;
}
