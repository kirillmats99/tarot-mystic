import React, { useEffect, useMemo, useState } from 'react';
import { Moon, Sparkles, Orbit, ChevronRight } from 'lucide-react';
import './lunora-today.css';
import { getLocalDateKey, getMoodInsights, getMoodWeek, loadMoodEntries, MOOD_OPTIONS, saveMoodEntries, upsertMoodEntry } from './moodJournal.js';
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
function getPersonalHoroscope(sign, date) {
 const entry=zodiacHoroscopes[sign];
 if(!entry) return null;
 const dayIndex=Math.floor(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000);
 const signs=Object.keys(zodiacHoroscopes);
 const theme=dailyThemes[((dayIndex+signs.indexOf(sign))%dailyThemes.length+dailyThemes.length)%dailyThemes.length];
 return { ...entry, ...theme };
}

export default function LunoraToday({dailyUsed,onDaily,onAstro,onJournal,onMoonCalendar,profile,reminder={enabled:false,time:'09:00'},reminderSaving=false,onReminderToggle,onReminderTimeChange,onReminderTest,showReminderTest=false,reminderTestSending=false}) {
 const now=new Date();
 const moon=useMemo(()=>getMoonData(now),[]);
 const dateLabel=now.toLocaleDateString('ru-RU',{weekday:'long',day:'numeric',month:'long'});
 const horoscopeDateKey=[now.getFullYear(),now.getMonth()+1,now.getDate()].join('-');
 const horoscope=useMemo(()=>getPersonalHoroscope(profile?.zodiacSign,now),[profile?.zodiacSign,horoscopeDateKey]);
 const todayKey=getLocalDateKey(now);
 const [moodEntries,setMoodEntries]=useState(()=>loadMoodEntries());
 const todayMood=moodEntries.find((entry)=>entry.date===todayKey)?.mood||null;
 const moodWeek=useMemo(()=>getMoodWeek(moodEntries,now),[moodEntries,horoscopeDateKey]);
 const moodInsights=useMemo(()=>getMoodInsights(moodEntries,now),[moodEntries,horoscopeDateKey]);
 useEffect(()=>{saveMoodEntries(moodEntries);},[moodEntries]);
 const chooseMood=(mood)=>setMoodEntries((current)=>upsertMoodEntry(current,mood,todayKey));
 const moodLabels=new Map(MOOD_OPTIONS.map((mood)=>[mood.id,mood]));
 return <section className="today-dashboard">
  <div className="today-heading"><div><span className="eyebrow">ТВОЙ ЛИЧНЫЙ КОСМОС</span><h2>Сегодня в <span>LUNORA</span></h2><p>{dateLabel}</p></div><div className="today-orbit"><Moon size={29}/><i/></div></div>
  <div className="today-grid">
   <article className="today-card today-card-feature"><div className="today-card-kicker"><Moon size={15}/> ЛУННЫЙ РИТМ</div><div className="today-moon-row"><div className="today-moon-visual"><span style={{'--moon-phase':moon.phase}}/></div><div><h3>{moon.name}</h3><p>{moon.illumination}% освещённости</p></div></div><p className="today-card-copy">{moon.note}</p><div className="today-progress"><span style={{width:(moon.phase*100)+'%'}}/></div><small className="today-disclaimer">Фаза рассчитана приближённо по среднему синодическому месяцу.</small><button className="today-action" onClick={onMoonCalendar}><span>Открыть лунный календарь</span><ChevronRight size={16}/></button></article>
   <article className="today-card"><div className="today-card-kicker"><Sparkles size={15}/> КАРТА ДНЯ</div><h3>{dailyUsed?'Твоя подсказка уже открыта':'Открой символ дня'}</h3><p className="today-card-copy">{dailyUsed?'Вернись к сегодняшнему раскладу в истории или продолжи исследовать свой путь.':'Одна бесплатная карта, чтобы настроиться на день и взглянуть на ситуацию под новым углом.'}</p><button className="today-action" onClick={onDaily}><span>{dailyUsed?'Открыть историю':'Получить карту бесплатно'}</span><ChevronRight size={16}/></button></article>
   <article className="today-card"><div className="today-card-kicker"><Sparkles size={15}/> МАЛЕНЬКИЙ ШАГ</div><h3>{horoscope?.title || "Меньше спешки. Больше ясности."}</h3><p className="today-card-copy">{horoscope?.prompt || "Выбери одно важное дело и удели ему внимание без необходимости решить всё сразу."}</p><small className="today-disclaimer">Небольшая идея для размышления — не обязательное предписание.</small></article>
   <article className="today-card today-horoscope-card"><div className="today-card-kicker"><Sparkles size={15}/> ПЕРСОНАЛЬНЫЙ ГОРОСКОП</div>
    {horoscope ? <>
      <div className="personal-horoscope-sign"><span className="personal-horoscope-symbol">{horoscope.symbol}</span><span><b>{profile?.name ? 'Для '+profile.name : 'Твой знак'} · {profile.zodiacSign}</b><small>{horoscope.element} · СОЛНЕЧНЫЙ ЗНАК</small></span></div>
      <h3>{horoscope.title}</h3><p className="today-card-copy personal-horoscope-focus">{horoscope.focus}</p><p className="today-card-copy">{horoscope.message}</p>
      <div className="personal-horoscope-details"><div><b>Отношения</b><p>{horoscope.love}</p></div><div><b>Дела и деньги</b><p>{horoscope.work}</p></div><div><b>Внутреннее состояние</b><p>{horoscope.inner}</p></div></div>
      <div className="personal-horoscope-theme"><b>Тема дня: {horoscope.title}</b><p>{horoscope.prompt}</p></div>
    </> : <>
      <h3>Открой свой персональный прогноз</h3><p className="today-card-copy">Укажи дату рождения в профиле LUNORA — мы определим твой знак и подготовим ежедневный гороскоп с отдельными подсказками для отношений, дел и внутреннего состояния.</p>
    </>}
    <small className="today-disclaimer">Символический прогноз по солнечному знаку, рассчитанному по дате рождения. Это не персональный транзитный расчёт и не предсказание неизбежных событий.</small>
   </article>
  </div>
  <article className="today-card today-mood-card">
   <div className="today-card-kicker"><Sparkles size={15}/> МОЁ СОСТОЯНИЕ</div>
   <h3>{todayMood ? "Ты отметил(а) своё состояние" : "Как ты себя чувствуешь сегодня?"}</h3>
   <p className="today-card-copy">Один короткий чек-ин поможет замечать собственные изменения со временем. Выбери то, что ближе именно сейчас.</p>
   <div className="today-mood-options" role="group" aria-label="Выбери настроение на сегодня">
    {MOOD_OPTIONS.map((mood)=><button key={mood.id} type="button" className="today-mood-option" aria-pressed={todayMood===mood.id} onClick={()=>chooseMood(mood.id)}><span aria-hidden="true">{mood.emoji}</span><small>{mood.label}</small></button>)}
   </div>
   <div className="today-mood-week" aria-label="Настроение за последние семь дней">
    {moodWeek.map((day)=><div className={"today-mood-day"+(day.mood?" has-mood":"")} key={day.date}><b title={day.mood ? moodLabels.get(day.mood)?.label : "Нет отметки"}>{day.mood ? moodLabels.get(day.mood)?.emoji : "·"}</b><span>{day.label}</span></div>)}
   </div>
   <section className="today-mood-insights" aria-label="Сводка отметок настроения за 30 дней">
    <div className="today-mood-insights-heading"><b>ТВОИ НАБЛЮДЕНИЯ</b><span>{moodInsights.recordedDays} из 30 дней</span></div>
    {moodInsights.recordedDays ? <>
      <p className="today-mood-insights-summary">{moodInsights.dominantMood ? `Чаще всего ты отмечал(а): ${moodLabels.get(moodInsights.dominantMood)?.label.toLowerCase()}.` : 'Отметки появятся здесь по мере заполнения дневника.'}</p>
      <div className="today-mood-distribution">
       {moodInsights.counts.map((item)=> <div className="today-mood-distribution-row" key={item.id}>
        <span><i aria-hidden="true">{item.emoji}</i>{item.label}</span>
        <div className="today-mood-bar" role="progressbar" aria-label={item.label} aria-valuemin={0} aria-valuemax={moodInsights.recordedDays} aria-valuenow={item.count}><i style={{width:(item.count/moodInsights.recordedDays*100)+'%'}}/></div>
        <b>{item.count}</b>
       </div>)}
      </div>
    </> : <p className="today-mood-insights-empty">Здесь появится спокойная сводка твоих отметок за последние 30 дней. Заполняй дневник в своём темпе.</p>}
   </section>
   <div className="today-mood-footer"><small>История хранится только на этом устройстве. Можно изменить отметку за сегодня.</small>{onJournal && <button type="button" onClick={onJournal}>Открыть дневник →</button>}</div>
  </article>
  <article className="today-card today-reminder-card">
   <div className="today-card-kicker"><Sparkles size={15}/> РИТУАЛ КАЖДОГО ДНЯ</div>
   <h3>{reminder.enabled ? 'Твоё напоминание включено' : 'Не пропускай свой момент'}</h3>
   <p className="today-card-copy">{reminder.enabled ? 'LUNORA будет присылать тебе короткое приглашение вернуться в свой личный космос.' : 'Получай одно бережное сообщение в Telegram каждый день: гороскоп, лунный ритм и карта дня.'}</p>
   <div className="today-reminder-controls">
    <label className="today-reminder-time"><span>Время</span><select value={reminder.time || '09:00'} disabled={reminderSaving} onChange={(event)=>onReminderTimeChange?.(event.target.value)}><option value="08:00">08:00</option><option value="09:00">09:00</option><option value="10:00">10:00</option><option value="12:00">12:00</option><option value="18:00">18:00</option><option value="20:00">20:00</option><option value="21:00">21:00</option></select></label>
    <button className="today-action today-reminder-toggle" disabled={reminderSaving || !onReminderToggle} onClick={()=>onReminderToggle(!reminder.enabled)}><span>{reminderSaving ? 'Сохраняем…' : reminder.enabled ? 'Выключить' : 'Включить напоминание'}</span><ChevronRight size={16}/></button>
   </div>
    {showReminderTest && <button className="today-action today-reminder-test" disabled={reminderTestSending || !onReminderTest} onClick={onReminderTest}><span>{reminderTestSending ? "Отправляем тест…" : "Отправить тестовое сообщение сейчас"}</span><ChevronRight size={16}/></button>}
   <small className="today-disclaimer">Время указано по часовому поясу устройства. Можно отключить в любой момент.</small>
  </article>
  <button className="today-astro-link" onClick={onAstro}><span><Orbit size={19}/></span><span><b>Исследовать свою натальную карту</b><small>Планеты, знаки и личные астрологические символы</small></span><ChevronRight size={18}/></button>
 </section>;
}
