import React, { useMemo } from 'react';
import { Moon, Sparkles, Orbit, ChevronRight } from 'lucide-react';
import './lunora-today.css';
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
export default function LunoraToday({dailyUsed,onDaily,onAstro,onJournal}) {
 const now=new Date();
 const moon=useMemo(()=>getMoonData(now),[]);
 const dateLabel=now.toLocaleDateString('ru-RU',{weekday:'long',day:'numeric',month:'long'});
 const dayNumber=Math.floor(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/86400000);
 const horoscopes=[
  ['День ясных решений','Не торопись отвечать на всё сразу. Спокойный разговор и один продуманный шаг помогут продвинуть важное дело.'],
  ['День общения','Будь открыта новым идеям и внимательно слушай собеседников. Небольшой контакт может подсказать неожиданное направление.'],
  ['День внутреннего баланса','Распредели силы бережно и не бери на себя чужую ответственность. Сегодня полезно оставить время для восстановления.'],
  ['День возможностей','Присмотрись к тому, что раньше казалось мелочью. Практичная идея может оказаться полезнее грандиозного плана.'],
  ['День отношений','Говори о своих ожиданиях прямо, но мягко. Искренность и уважение к границам помогут избежать недопонимания.'],
  ['День действий','Выбери приоритет и доведи его до конкретного результата. Необязательно делать всё — достаточно начать с главного.'],
  ['День переосмысления','Посмотри на привычную ситуацию под другим углом. Отложенное решение может стать понятнее, если дать себе паузу.']
 ];
 const horoscope=horoscopes[((dayNumber%horoscopes.length)+horoscopes.length)%horoscopes.length];
 return <section className="today-dashboard">
  <div className="today-heading"><div><span className="eyebrow">ТВОЙ ЛИЧНЫЙ КОСМОС</span><h2>Сегодня в <span>LUNORA</span></h2><p>{dateLabel}</p></div><div className="today-orbit"><Moon size={29}/><i/></div></div>
  <div className="today-grid">
   <article className="today-card today-card-feature"><div className="today-card-kicker"><Moon size={15}/> ЛУННЫЙ РИТМ</div><div className="today-moon-row"><div className="today-moon-visual"><span style={{'--moon-phase':moon.phase}}/></div><div><h3>{moon.name}</h3><p>{moon.illumination}% освещённости</p></div></div><p className="today-card-copy">{moon.note}</p><div className="today-progress"><span style={{width:(moon.phase*100)+'%'}}/></div><small className="today-disclaimer">Фаза рассчитана приближённо по среднему синодическому месяцу.</small></article>
   <article className="today-card"><div className="today-card-kicker"><Sparkles size={15}/> КАРТА ДНЯ</div><h3>{dailyUsed?'Твоя подсказка уже открыта':'Открой символ дня'}</h3><p className="today-card-copy">{dailyUsed?'Вернись к сегодняшнему раскладу в истории или продолжи исследовать свой путь.':'Одна бесплатная карта, чтобы настроиться на день и взглянуть на ситуацию под новым углом.'}</p><button className="today-action" onClick={onDaily}><span>{dailyUsed?'Открыть историю':'Получить карту бесплатно'}</span><ChevronRight size={16}/></button></article>
   <article className="today-card"><div className="today-card-kicker"><Sparkles size={15}/> НАСТРОЙ ДНЯ</div><h3>Меньше спешки. Больше ясности.</h3><p className="today-card-copy">Выбери одно важное дело и удели ему внимание без необходимости решить всё сразу.</p></article>
   <article className="today-card today-horoscope-card"><div className="today-card-kicker"><Sparkles size={15}/> ГОРОСКОП ДНЯ</div><h3>{horoscope[0]}</h3><p className="today-card-copy">{horoscope[1]}</p><small className="today-disclaimer">Общий символический прогноз дня, не персональный астрологический расчёт.</small></article>
  </div>
  <button className="today-astro-link" onClick={onAstro}><span><Orbit size={19}/></span><span><b>Исследовать свою натальную карту</b><small>Планеты, знаки и личные астрологические символы</small></span><ChevronRight size={18}/></button>
 </section>;
}
