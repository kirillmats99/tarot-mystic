import React, { useMemo, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { qualityText as tx, qualityDateLocale } from './qualityLocale.js';
import './moon-calendar.css';

const MONTH = 29.530588853;
const EPOCH = Date.UTC(2000, 0, 6, 18, 14);
const PHASES = [
 { edge:.035, nameRu:'Новолуние', nameEn:'New Moon', symbol:'🌑', noteRu:'Начало нового цикла — символическое время тишины и обновления.', noteEn:'A new cycle: a symbolic time for stillness and renewal.', adviceRu:'Запиши одно намерение и первый небольшой шаг.', adviceEn:'Write down one intention and one small first step.' },
 { edge:.22, nameRu:'Растущий серп', nameEn:'Waxing Crescent', symbol:'🌒', noteRu:'Луна постепенно набирает свет — время укреплять выбранный курс.', noteEn:'The Moon is gaining light — a time to strengthen your chosen direction.', adviceRu:'Начни с малого и поддерживай устойчивый ритм.', adviceEn:'Start small and keep a steady rhythm.' },
 { edge:.28, nameRu:'Первая четверть', nameEn:'First Quarter', symbol:'🌓', noteRu:'Промежуточная точка цикла — полезно сверить план с реальностью.', noteEn:'A turning point in the cycle — a good moment to compare plans with reality.', adviceRu:'Проверь план и устрани одно препятствие.', adviceEn:'Review your plan and remove one obstacle.' },
 { edge:.47, nameRu:'Прибывающая Луна', nameEn:'Waxing Gibbous', symbol:'🌔', noteRu:'Период роста освещённости и подготовки к полнолунию.', noteEn:'A period of increasing illumination and preparation for the Full Moon.', adviceRu:'Доведи начатое до более устойчивого состояния.', adviceEn:'Bring what you started to a steadier place.' },
 { edge:.53, nameRu:'Полнолуние', nameEn:'Full Moon', symbol:'🌕', noteRu:'Кульминация цикла — повод подвести итоги и заметить важное.', noteEn:'A cycle peak — an opportunity to reflect and notice what matters.', adviceRu:'Отметь результат и оцени, что пора изменить.', adviceEn:'Acknowledge your progress and consider what needs to change.' },
 { edge:.72, nameRu:'Убывающая Луна', nameEn:'Waning Gibbous', symbol:'🌖', noteRu:'После полнолуния начинается символический этап освобождения пространства.', noteEn:'After the Full Moon comes a symbolic phase of making space.', adviceRu:'Заверши одно дело или освободи время от лишнего.', adviceEn:'Finish one task or make room by letting go of something unnecessary.' },
 { edge:.78, nameRu:'Последняя четверть', nameEn:'Last Quarter', symbol:'🌗', noteRu:'Время пересмотреть привычки и оставить только полезное.', noteEn:'A time to review habits and keep what is useful.', adviceRu:'Отпусти то, что перестало помогать.', adviceEn:'Let go of what no longer helps.' },
 { edge:.965, nameRu:'Убывающий серп', nameEn:'Waning Crescent', symbol:'🌘', noteRu:'Завершение цикла и подготовка к новому началу.', noteEn:'The cycle is winding down, making room for a new beginning.', adviceRu:'Снизь темп и подготовь новый ориентир.', adviceEn:'Slow down and choose a new point of focus.' },
 { edge:1, nameRu:'Новолуние', nameEn:'New Moon', symbol:'🌑', noteRu:'Начало нового лунного цикла.', noteEn:'The beginning of a new lunar cycle.', adviceRu:'Сформулируй намерение на следующий цикл.', adviceEn:'Set an intention for the next cycle.' }
];
function moonData(date, locale) {
 const age=((date.getTime()-EPOCH)/86400000%MONTH+MONTH)%MONTH;
 const phase=age/MONTH;
 const entry=PHASES.find(p=>phase<p.edge)||PHASES[0];
 return { age, phase, illumination:Math.round((1-Math.cos(2*Math.PI*phase))*50), lunarDay:Math.min(30,Math.floor(age)+1), name:tx(locale,entry.nameRu,entry.nameEn), symbol:entry.symbol, note:tx(locale,entry.noteRu,entry.noteEn), advice:tx(locale,entry.adviceRu,entry.adviceEn) };
}
const pad=n=>String(n).padStart(2,'0');
const key=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
function buildMonth(year,month,locale) {
 const first=new Date(year,month,1), offset=(first.getDay()+6)%7;
 const start=new Date(year,month,1-offset);
 return Array.from({length:42},(_,i)=>{const date=new Date(start.getFullYear(),start.getMonth(),start.getDate()+i);return {date,inMonth:date.getMonth()===month,data:moonData(date,locale)};});
}
export default function MoonCalendar({onBack,locale='en'}) {
 const [month,setMonth]=useState(()=>{const d=new Date();return new Date(d.getFullYear(),d.getMonth(),1);});
 const [selectedKey,setSelectedKey]=useState(key(new Date()));
 const days=useMemo(()=>buildMonth(month.getFullYear(),month.getMonth(),locale),[month,locale]);
 const selected=days.find(d=>key(d.date)===selectedKey)||days.find(d=>d.inMonth);
 const today=key(new Date());
 const dateLocale=qualityDateLocale(locale);
 const weekdays=tx(locale,['ПН','ВТ','СР','ЧТ','ПТ','СБ','ВС'],['MO','TU','WE','TH','FR','SA','SU']);
 return <main className="moon-calendar-page">
  <button className="back-link" onClick={onBack}><ArrowLeft size={16}/> {tx(locale,'На главную','Home')}</button>
  <div className="moon-calendar-heading"><span className="eyebrow">LUNORA · {tx(locale,'ЛУННЫЕ ЦИКЛЫ','LUNAR CYCLES')}</span><h2>{tx(locale,'Лунный','Lunar')} <span>{tx(locale,'календарь','calendar')}</span></h2><p>{tx(locale,'Фазы Луны и символический ритм каждого дня.','Moon phases and the symbolic rhythm of each day.')}</p></div>
  <section className="moon-current-card">
   <div className="moon-current-art"><div/><span>{selected.data.symbol}</span></div>
   <div className="moon-current-copy"><small>{selected.date.toLocaleDateString(dateLocale,{weekday:'long',day:'numeric',month:'long'})}</small><h3>{selected.data.name}</h3><p>{selected.data.illumination}% {tx(locale,'освещённости · лунный день','illumination · lunar day')} {selected.data.lunarDay}</p></div>
   <p className="moon-current-note">{selected.data.note}</p>
   <div className="moon-advice"><Sparkles size={16}/><span><b>{tx(locale,'Подсказка дня','Daily reflection')}</b>{selected.data.advice}</span></div>
  </section>
  <section className="moon-month-panel">
   <div className="moon-month-toolbar"><button aria-label={tx(locale,'Предыдущий месяц','Previous month')} onClick={()=>setMonth(new Date(month.getFullYear(),month.getMonth()-1,1))}><ChevronLeft/></button><h3>{month.toLocaleDateString(dateLocale,{month:'long',year:'numeric'})}</h3><button aria-label={tx(locale,'Следующий месяц','Next month')} onClick={()=>setMonth(new Date(month.getFullYear(),month.getMonth()+1,1))}><ChevronRight/></button></div>
   <div className="moon-weekdays">{weekdays.map(x=><span key={x}>{x}</span>)}</div>
   <div className="moon-month-grid">{days.map(d=><button key={key(d.date)} className={'moon-day'+(!d.inMonth?' outside':'')+(key(d.date)===selectedKey?' selected':'')+(key(d.date)===today?' today':'')} onClick={()=>setSelectedKey(key(d.date))} aria-label={d.date.toLocaleDateString(dateLocale)+', '+d.data.name}><span>{d.date.getDate()}</span><i>{d.data.symbol}</i></button>)}</div>
   <div className="moon-legend"><span>🌑 {tx(locale,'Новолуние','New Moon')}</span><span>🌓 {tx(locale,'Первая четверть','First Quarter')}</span><span>🌕 {tx(locale,'Полнолуние','Full Moon')}</span><span>🌗 {tx(locale,'Последняя четверть','Last Quarter')}</span></div>
  </section>
  <p className="moon-calendar-disclaimer">{tx(locale,'Фазы и лунный день рассчитаны приблизительно по среднему синодическому месяцу, без точного времени астрономических фаз и часового пояса. Рекомендации символические, не научные прогнозы.','Phases and lunar day are estimated from the average synodic month, without exact astronomical phase times or time-zone adjustments. Reflections are symbolic, not scientific forecasts.')}</p>
 </main>;
}
