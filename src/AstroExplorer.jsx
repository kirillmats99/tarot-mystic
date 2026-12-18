import React, { useState } from 'react';
import { ArrowLeft, Minus, Plus, Sparkles, Heart } from 'lucide-react';
import './astro.css';
import AstroNatalChart from './AstroNatalChart.jsx';
import AstroCompatibility from './AstroCompatibility.jsx';

const planets = [
 {id:'mercury',name:'Меркурий',en:'MERCURY',orbit:.16,angle:-78,size:9,color:'#aaa39a',type:'Каменистая планета',fact:'Ближайшая к Солнцу планета. У Меркурия почти нет атмосферы, способной удерживать тепло.',day:'58,6 земных суток',year:'88 земных суток'},
 {id:'venus',name:'Венера',en:'VENUS',orbit:.25,angle:-22,size:13,color:'#e4c28e',type:'Каменистая планета',fact:'Плотная атмосфера Венеры создаёт мощный парниковый эффект. Это самая горячая планета системы.',day:'243 земных суток',year:'225 земных суток'},
 {id:'earth',name:'Земля',en:'EARTH',orbit:.34,angle:48,size:14,color:'#5b9fd2',type:'Каменистая планета',fact:'Единственный известный мир с устойчивой поверхностной жидкой водой и жизнью.',day:'23 ч 56 мин',year:'365,25 суток'},
 {id:'mars',name:'Марс',en:'MARS',orbit:.43,angle:145,size:11,color:'#c56e4d',type:'Каменистая планета',fact:'Красный оттенок Марса связан с оксидами железа в пыли и породах. На планете есть вулканы и древние речные долины.',day:'24 ч 37 мин',year:'687 земных суток'},
 {id:'jupiter',name:'Юпитер',en:'JUPITER',orbit:.57,angle:205,size:25,color:'#d5ad84',type:'Газовый гигант',fact:'Крупнейшая планета Солнечной системы. Большое красное пятно — гигантский атмосферный вихрь.',day:'9 ч 56 мин',year:'11,86 года',image:'https://images-assets.nasa.gov/image/PIA22946/PIA22946~orig.jpg',credit:'NASA/JPL-Caltech/SwRI/MSSS'},
 {id:'saturn',name:'Сатурн',en:'SATURN',orbit:.70,angle:265,size:22,color:'#d7c18e',type:'Газовый гигант',fact:'Сатурн знаменит системой ледяных и каменных колец. Его средняя плотность меньше плотности воды.',day:'10 ч 33 мин',year:'29,4 года'},
 {id:'uranus',name:'Уран',en:'URANUS',orbit:.83,angle:320,size:17,color:'#8bcbd0',type:'Ледяной гигант',fact:'Ось вращения Урана сильно наклонена: планета словно вращается, лёжа на боку.',day:'17 ч 14 мин',year:'84 года'},
 {id:'neptune',name:'Нептун',en:'NEPTUNE',orbit:.96,angle:18,size:17,color:'#5279d5',type:'Ледяной гигант',fact:'Самая дальняя от Солнца планета. В атмосфере Нептуна наблюдаются чрезвычайно быстрые ветры.',day:'16 ч 6 мин',year:'164,8 года'}
];

export default function AstroExplorer({onBack,onPurchase,paymentLoading,adminAllowed,initData}) {
 const [selectedId,setSelectedId]=useState('earth');
 const [zoom,setZoom]=useState(100);
 const [showNatal,setShowNatal]=useState(false);
 const [showCompatibility,setShowCompatibility]=useState(false);
 const selected=planets.find(p=>p.id===selectedId)||planets[2];
 if(showNatal) return <AstroNatalChart onBack={()=>setShowNatal(false)} onPurchase={onPurchase} paymentLoading={paymentLoading} adminAllowed={adminAllowed} initData={initData}/>;
 if(showCompatibility) return <AstroCompatibility onBack={()=>setShowCompatibility(false)} onPurchase={onPurchase} paymentLoading={paymentLoading} adminAllowed={adminAllowed} initData={initData}/>;
 return <main className="content-page astro-page">
  <button className="back-link" onClick={onBack}><ArrowLeft size={16}/> На главную</button>
  <div className="astro-heading"><span className="eyebrow">LUNORA · ASTRO</span><h2>Путешествие по <span>космосу</span></h2><p>Исследуй планеты, выбирай их на карте и открывай интересные факты.</p></div>
  <div className="astro-mode-note"><Sparkles size={15}/><span>Интерактивная иллюстрация. Размеры и расстояния условные.</span></div>
  <section className="astro-map-card">
   <div className="astro-map-top"><span>СОЛНЕЧНАЯ СИСТЕМА</span><span>● 8 планет</span></div>
   <div className="astro-map-viewport"><div className="astro-map" style={{'--astro-zoom':zoom/100}}>
    {planets.map(p=><div key={p.id} className="astro-orbit" style={{'--orbit':p.orbit}}/>)}
    <div className="astro-sun"/>
    {planets.map(p=>{const a=p.angle*Math.PI/180;const x=50+Math.cos(a)*p.orbit*43;const y=50+Math.sin(a)*p.orbit*39;return <button key={p.id} className={'astro-planet-button '+(selectedId===p.id?'selected':'')} style={{left:x+'%',top:y+'%','--planet-color':p.color,'--planet-size':p.size+'px'}} onClick={()=>setSelectedId(p.id)} aria-label={'Выбрать планету '+p.name}><span className={'astro-planet astro-'+p.id}>{p.id==='saturn'&&<i/>}</span><small>{p.name}</small></button>})}
   </div></div>
   <div className="astro-zoom"><span>МАСШТАБ</span><button onClick={()=>setZoom(v=>Math.max(75,v-10))}><Minus size={15}/></button><input type="range" min="75" max="125" step="5" value={zoom} onChange={e=>setZoom(Number(e.target.value))}/><button onClick={()=>setZoom(v=>Math.min(125,v+10))}><Plus size={15}/></button><b>{zoom}%</b></div>
  </section>
  <div className="astro-planet-picker">{planets.map(p=><button key={p.id} className={selectedId===p.id?'active':''} onClick={()=>setSelectedId(p.id)}><span style={{'--planet-color':p.color}}/><small>{p.name}</small></button>)}</div>
  <section className="astro-detail">
   <div className="astro-detail-visual">{selected.image?<img src={selected.image} alt={selected.name} loading="lazy"/>:<div className={'astro-detail-planet astro-'+selected.id}>{selected.id==='saturn'&&<i/>}</div>}<span>{selected.en}</span></div>
   <div className="astro-detail-copy"><span className="eyebrow">{selected.type}</span><h3>{selected.name}</h3><p>{selected.fact}</p><div className="astro-facts"><div><small>Сутки</small><b>{selected.day}</b></div><div><small>Год</small><b>{selected.year}</b></div></div>{selected.credit&&<small className="astro-credit">Изображение: {selected.credit} · NASA</small>}</div>
  </section>
  <section className="astro-next-card"><Sparkles size={18}/><span><b>Следующий шаг — твоя натальная карта</b><small>Построим её по дате, времени и месту рождения. Планетные позиции будут рассчитаны отдельно, а не взяты с этой иллюстрации.</small></span><button type="button" className="astro-natal-open" onClick={()=>setShowNatal(true)}>Создать карту</button></section>
  <section className="astro-next-card astro-compat-entry"><Heart size={18}/><span><b>Совместимость двух натальных карт</b><small>Сравним эмоциональный ритм, притяжение, общение и взаимные аспекты планет.</small></span><button type="button" className="astro-natal-open" onClick={()=>setShowCompatibility(true)}>Проверить пару</button></section>
  <p className="astro-source">Факты и изображение Юпитера: NASA. Карта не показывает текущие астрономические координаты.</p>
 </main>;
}
