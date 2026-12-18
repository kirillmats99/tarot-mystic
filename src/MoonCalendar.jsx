import React, { useMemo, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import './moon-calendar.css';

const MONTH = 29.530588853;
const EPOCH = Date.UTC(2000, 0, 6, 18, 14);
const PHASES = [
 { edge:.035, name:'Новолуние', symbol:'🌑', note:'Начало нового цикла — символическое время тишины и обновления.', advice:'Запиши одно намерение и первый небольшой шаг.' },
 { edge:.22, name:'Растущий серп', symbol:'🌒', note:'Луна постепенно набирает свет — время укреплять выбранный курс.', advice:'Начни с малого и поддерживай устойчивый ритм.' },
 { edge:.28, name:'Первая четверть', symbol:'🌓', note:'Промежуточная точка цикла — полезно сверить план с реальностью.', advice:'Проверь план и устрани одно препятствие.' },
 { edge:.47, name:'Прибывающая Луна', symbol:'🌔', note:'Период роста освещённости и подготовки к полнолунию.', advice:'Доведи начатое до более устойчивого состояния.' },
 { edge:.53, name:'Полнолуние', symbol:'🌕', note:'Кульминация цикла — повод подвести итоги и заметить важное.', advice:'Отметь результат и оцени, что пора изменить.' },
 { edge:.72, name:'Убывающая Луна', symbol:'🌖', note:'После полнолуния начинается символический этап освобождения пространства.', advice:'Заверши одно дело или освободи время от лишнего.' },
 { edge:.78, name:'Последняя четверть', symbol:'🌗', note:'Время пересмотреть привычки и оставить только полезное.', advice:'Отпусти то, что перестало помогать.' },
 { edge:.965, name:'Убывающий серп', symbol:'🌘', note:'Завершение цикла и подготовка к новому началу.', advice:'Снизь темп и подготовь новый ориентир.' },
 { edge:1, name:'Новолуние', symbol:'🌑', note:'Начало нового лунного цикла.', advice:'Сформулируй намерение на следующий цикл.' }
];
function moonData(date) {
 const age=((date.getTime()-EPOCH)/86400000%MONTH+MONTH)%MONTH;
 const phase=age/MONTH;
 return { age, phase, illumination:Math.round((1-Math.cos(2*Math.PI*phase))*50), lunarDay:Math.min(30,Math.floor(age)+1), ...PHASES.find(p=>phase<p.edge) };
}
const pad=n=>String(n).padStart(2,'0');
const key=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
function buildMonth(year,month) {
 const first=new Date(year,month,1), offset=(first.getDay()+6)%7;
 const start=new Date(year,month,1-offset);
 return Array.from({length:42},(_,i)=>{const date=new Date(start.getFullYear(),start.getMonth(),start.getDate()+i);return {date,inMonth:date.getMonth()===month,data:moonData(date)};});
}
export default function MoonCalendar({onBack}) {
 const [month,setMonth]=useState(()=>{const d=new Date();return new Date(d.getFullYear(),d.getMonth(),1);});
 const [selectedKey,setSelectedKey]=useState(key(new Date()));
 const days=useMemo(()=>buildMonth(month.getFullYear(),month.getMonth()),[month]);
 const selected=days.find(d=>key(d.date)===selectedKey)||days.find(d=>d.inMonth);
 const today=key(new Date());
 return <main className="moon-calendar-page">
  <button className="back-link" onClick={onBack}><ArrowLeft size={16}/> На главную</button>
  <div className="moon-calendar-heading"><span className="eyebrow">LUNORA · ЛУННЫЕ ЦИКЛЫ</span><h2>Лунный <span>календарь</span></h2><p>Фазы Луны и символический ритм каждого дня.</p></div>
  <section className="moon-current-card">
   <div className="moon-current-art"><div/><span>{selected.data.symbol}</span></div>
   <div className="moon-current-copy"><small>{selected.date.toLocaleDateString('ru-RU',{weekday:'long',day:'numeric',month:'long'})}</small><h3>{selected.data.name}</h3><p>{selected.data.illumination}% освещённости · лунный день {selected.data.lunarDay}</p></div>
   <p className="moon-current-note">{selected.data.note}</p>
   <div className="moon-advice"><Sparkles size={16}/><span><b>Подсказка дня</b>{selected.data.advice}</span></div>
  </section>
  <section className="moon-month-panel">
   <div className="moon-month-toolbar"><button aria-label="Предыдущий месяц" onClick={()=>setMonth(new Date(month.getFullYear(),month.getMonth()-1,1))}><ChevronLeft/></button><h3>{month.toLocaleDateString('ru-RU',{month:'long',year:'numeric'})}</h3><button aria-label="Следующий месяц" onClick={()=>setMonth(new Date(month.getFullYear(),month.getMonth()+1,1))}><ChevronRight/></button></div>
   <div className="moon-weekdays">{['ПН','ВТ','СР','ЧТ','ПТ','СБ','ВС'].map(x=><span key={x}>{x}</span>)}</div>
   <div className="moon-month-grid">{days.map(d=><button key={key(d.date)} className={'moon-day'+(!d.inMonth?' outside':'')+(key(d.date)===selectedKey?' selected':'')+(key(d.date)===today?' today':'')} onClick={()=>setSelectedKey(key(d.date))} aria-label={d.date.toLocaleDateString('ru-RU')+', '+d.data.name}><span>{d.date.getDate()}</span><i>{d.data.symbol}</i></button>)}</div>
   <div className="moon-legend"><span>🌑 Новолуние</span><span>🌓 Первая четверть</span><span>🌕 Полнолуние</span><span>🌗 Последняя четверть</span></div>
  </section>
  <p className="moon-calendar-disclaimer">Фазы и лунный день рассчитаны приблизительно по среднему синодическому месяцу, без точного времени астрономических фаз и часового пояса. Рекомендации символические, не научные прогнозы.</p>
 </main>;
}