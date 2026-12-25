import React, { useState } from 'react';
import { ArrowLeft, Minus, Plus, Sparkles, Heart } from 'lucide-react';
import './astro.css';
import AstroNatalChart from './AstroNatalChart.jsx';
import AstroCompatibility from './AstroCompatibility.jsx';
import { getAstroExplorerCopy } from './astroExplorerTranslations.js';

function buildPlanets(copy) { return [
 {id:'mercury',name:copy.planetNames[0],en:'MERCURY',orbit:.16,angle:-78,size:9,color:'#aaa39a',type:copy.types[0],fact:copy.facts[0] || 'Ближайшая к Солнцу планета. У Меркурия почти нет атмосферы, способной удерживать тепло.',day:copy.days[0],year:copy.years[0]},
 {id:'venus',name:copy.planetNames[1],en:'VENUS',orbit:.25,angle:-22,size:13,color:'#e4c28e',type:copy.types[0],fact:copy.facts[1] || 'Плотная атмосфера Венеры создаёт мощный парниковый эффект. Это самая горячая планета системы.',day:copy.days[1],year:copy.years[1]},
 {id:'earth',name:copy.planetNames[2],en:'EARTH',orbit:.34,angle:48,size:14,color:'#5b9fd2',type:'Каменистая планета',fact:copy.facts[2] || 'Единственный известный мир с устойчивой поверхностной жидкой водой и жизнью.',day:copy.days[2],year:copy.years[2]},
 {id:'mars',name:copy.planetNames[3],en:'MARS',orbit:.43,angle:145,size:11,color:'#c56e4d',type:'Каменистая планета',fact:copy.facts[3] || 'Красный оттенок Марса связан с оксидами железа в пыли и породах. На планете есть вулканы и древние речные долины.',day:copy.days[3],year:copy.years[3]},
 {id:'jupiter',name:copy.planetNames[4],en:'JUPITER',orbit:.57,angle:205,size:25,color:'#d5ad84',type:copy.types[4],fact:copy.facts[4] || 'Крупнейшая планета Солнечной системы. Большое красное пятно — гигантский атмосферный вихрь.',day:copy.days[4],year:copy.years[4],image:'https://images-assets.nasa.gov/image/PIA22946/PIA22946~orig.jpg',credit:'NASA/JPL-Caltech/SwRI/MSSS'},
 {id:'saturn',name:copy.planetNames[5],en:'SATURN',orbit:.70,angle:265,size:22,color:'#d7c18e',type:copy.types[4],fact:copy.facts[5] || 'Сатурн знаменит системой ледяных и каменных колец. Его средняя плотность меньше плотности воды.',day:copy.days[5],year:copy.years[5]},
 {id:'uranus',name:copy.planetNames[6],en:'URANUS',orbit:.83,angle:320,size:17,color:'#8bcbd0',type:copy.types[6],fact:copy.facts[6] || 'Ось вращения Урана сильно наклонена: планета словно вращается, лёжа на боку.',day:copy.days[6],year:copy.years[6]},
 {id:'neptune',name:copy.planetNames[7],en:'NEPTUNE',orbit:.96,angle:18,size:17,color:'#5279d5',type:copy.types[6],fact:copy.facts[7] || 'Самая дальняя от Солнца планета. В атмосфере Нептуна наблюдаются чрезвычайно быстрые ветры.',day:copy.days[7],year:copy.years[7]}
]; }

export default function AstroExplorer({premium,onBack,onPurchase,paymentLoading,adminAllowed,initData,locale='ru'}) {
 const copy=getAstroExplorerCopy(locale);
 const planets=buildPlanets(copy);
 const [selectedId,setSelectedId]=useState('earth');
 const [zoom,setZoom]=useState(100);
 const [showNatal,setShowNatal]=useState(false);
 const [showCompatibility,setShowCompatibility]=useState(false);
 const selected=planets.find(p=>p.id===selectedId)||planets[2];
 if(showNatal) return <AstroNatalChart premium={premium} locale={locale} onBack={()=>setShowNatal(false)} onPurchase={onPurchase} paymentLoading={paymentLoading} adminAllowed={adminAllowed} initData={initData}/>;
 if(showCompatibility) return <AstroCompatibility locale={locale} onBack={()=>setShowCompatibility(false)} onPurchase={onPurchase} paymentLoading={paymentLoading} adminAllowed={adminAllowed} initData={initData}/>;
 return <main className="content-page astro-page">
  <button className="back-link" onClick={onBack}><ArrowLeft size={16}/> {copy.back}</button>
  <div className="astro-heading"><span className="eyebrow">LUNORA · ASTRO</span><h2>{copy.title} <span>{copy.cosmos}</span></h2><p>{copy.intro}</p></div>
  <div className="astro-mode-note"><Sparkles size={15}/><span>{copy.note}</span></div>
  <section className="astro-map-card">
   <div className="astro-map-top"><span>{copy.system}</span><span>● {copy.planets}</span></div>
   <div className="astro-map-viewport"><div className="astro-map" style={{'--astro-zoom':zoom/100}}>
    {planets.map(p=><div key={p.id} className="astro-orbit" style={{'--orbit':p.orbit}}/>)}
    <div className="astro-sun"/>
    {planets.map(p=>{const a=p.angle*Math.PI/180;const x=50+Math.cos(a)*p.orbit*43;const y=50+Math.sin(a)*p.orbit*39;return <button key={p.id} className={'astro-planet-button '+(selectedId===p.id?'selected':'')} style={{left:x+'%',top:y+'%','--planet-color':p.color,'--planet-size':p.size+'px'}} onClick={()=>setSelectedId(p.id)} aria-label={(locale==='ru'?'Выбрать планету ':'Select planet ')+p.name}><span className={'astro-planet astro-'+p.id}>{p.id==='saturn'&&<i/>}</span><small>{p.name}</small></button>})}
   </div></div>
   <div className="astro-zoom"><span>{copy.scale}</span><button onClick={()=>setZoom(v=>Math.max(75,v-10))}><Minus size={15}/></button><input type="range" min="75" max="125" step="5" value={zoom} onChange={e=>setZoom(Number(e.target.value))}/><button onClick={()=>setZoom(v=>Math.min(125,v+10))}><Plus size={15}/></button><b>{zoom}%</b></div>
  </section>
  <div className="astro-planet-picker">{planets.map(p=><button key={p.id} className={selectedId===p.id?'active':''} onClick={()=>setSelectedId(p.id)}><span style={{'--planet-color':p.color}}/><small>{p.name}</small></button>)}</div>
  <section className="astro-detail">
   <div className="astro-detail-visual">{selected.image?<img src={selected.image} alt={selected.name} loading="lazy"/>:<div className={'astro-detail-planet astro-'+selected.id}>{selected.id==='saturn'&&<i/>}</div>}<span>{selected.en}</span></div>
   <div className="astro-detail-copy"><span className="eyebrow">{selected.type}</span><h3>{selected.name}</h3><p>{selected.fact}</p><div className="astro-facts"><div><small>{copy.day}</small><b>{selected.day}</b></div><div><small>{copy.year}</small><b>{selected.year}</b></div></div>{selected.credit&&<small className="astro-credit">{copy.image}: {selected.credit} · NASA</small>}</div>
  </section>
  <section className="astro-next-card"><Sparkles size={18}/><span><b>{copy.next}</b><small>{copy.nextText}</small></span><button type="button" className="astro-natal-open" onClick={()=>setShowNatal(true)}>{copy.create}</button></section>
  <section className="astro-next-card astro-compat-entry"><Heart size={18}/><span><b>{copy.compat}</b><small>{copy.compatText}</small></span><button type="button" className="astro-natal-open" onClick={()=>setShowCompatibility(true)}>{copy.compare}</button></section>
  <p className="astro-source">{copy.source}</p>
 </main>;
}

