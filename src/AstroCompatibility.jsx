import React, { useEffect, useMemo, useState } from 'react';
import { Share2 } from 'lucide-react';
import { downloadLunoraStory, shareLunoraStory } from './shareCard.js';
import { ArrowLeft, Search, Sparkles, MapPin, Heart, ShieldCheck } from 'lucide-react';
import astrologyLibrary from 'circular-natal-horoscope-js/dist/index.js';
import './astro-natal.css';

const { Origin, Horoscope } = astrologyLibrary;
const API_BASE = import.meta.env.VITE_API_URL || 'https://lunora-api.onrender.com';
const SIGN_NAMES = {
  aries:'Овен',taurus:'Телец',gemini:'Близнецы',cancer:'Рак',leo:'Лев',virgo:'Дева',
  libra:'Весы',scorpio:'Скорпион',sagittarius:'Стрелец',capricorn:'Козерог',aquarius:'Водолей',pisces:'Рыбы',
};
const PLANETS = {
  sun:'Солнце',moon:'Луна',mercury:'Меркурий',venus:'Венера',mars:'Марс',
  jupiter:'Юпитер',saturn:'Сатурн',uranus:'Уран',neptune:'Нептун',pluto:'Плутон',
};
const ELEMENT = {
  Овен:'Огонь',Лев:'Огонь',Стрелец:'Огонь',Телец:'Земля',Дева:'Земля',Козерог:'Земля',
  Близнецы:'Воздух',Весы:'Воздух',Водолей:'Воздух',Рак:'Вода',Скорпион:'Вода',Рыбы:'Вода',
};
const ASPECTS = [
  {name:'Соединение',angle:0,orb:7,meaning:'сильное сближение и заметное влияние друг на друга'},
  {name:'Секстиль',angle:60,orb:5,meaning:'возможность сотрудничать и поддерживать инициативы друг друга'},
  {name:'Квадрат',angle:90,orb:6,meaning:'различия, которые требуют гибкости и ясных договорённостей'},
  {name:'Трин',angle:120,orb:6,meaning:'естественное взаимопонимание и лёгкость в этой теме'},
  {name:'Оппозиция',angle:180,orb:7,meaning:'взаимное дополнение и необходимость искать баланс'},
];



const MY_PEOPLE_STORAGE_KEY = 'lunora-my-people-v1';
const emptyPerson = () => ({date:'',time:'',unknown:false,query:'',location:null,locations:[],savedProfileId:''});
function readSavedPeople() {
  try {
    const value = JSON.parse(localStorage.getItem(MY_PEOPLE_STORAGE_KEY) || '[]');
    return Array.isArray(value) ? value.filter(person => person && person.id && person.name && person.birthDate && person.location) : [];
  } catch { return []; }
}

async function searchDirect(query) {
  const providers = [
    async () => {
      const url = new URL('https://photon.komoot.io/api/');
      url.searchParams.set('q', query);
      url.searchParams.set('limit', '5');
      url.searchParams.set('lang', 'ru');
      const response = await fetch(url, { signal: AbortSignal.timeout(9000) });
      if (!response.ok) throw new Error('Photon HTTP ' + response.status);
      const data = await response.json();
      return (data.features || []).map((feature) => {
        const p = feature.properties || {};
        const c = feature.geometry?.coordinates || [];
        const name = p.name || p.city || p.town || p.village || p.state || '';
        const extra = [p.city, p.state, p.country]
          .filter((v, i, a) => v && v !== name && a.indexOf(v) === i);
        return { name, displayName: [name, ...extra].join(', '), latitude: Number(c[1]), longitude: Number(c[0]) };
      });
    },
    async () => {
      const url = new URL('https://nominatim.openstreetmap.org/search');
      url.searchParams.set('format', 'jsonv2');
      url.searchParams.set('limit', '5');
      url.searchParams.set('q', query);
      const response = await fetch(url, {
        headers: { 'Accept-Language': 'ru,en' },
        signal: AbortSignal.timeout(9000),
      });
      if (!response.ok) throw new Error('Nominatim HTTP ' + response.status);
      const data = await response.json();
      return (Array.isArray(data) ? data : []).map((item) => ({
        name: String(item.name || item.display_name || ''),
        displayName: String(item.display_name || item.name || ''),
        latitude: Number(item.lat),
        longitude: Number(item.lon),
      }));
    },
  ];

  let lastError;
  for (const provider of providers) {
    try {
      const results = await provider();
      const valid = results.filter((x) => x.name
        && Number.isFinite(x.latitude) && Number.isFinite(x.longitude)
        && x.latitude >= -90 && x.latitude <= 90
        && x.longitude >= -180 && x.longitude <= 180);
      if (valid.length) return valid;
    } catch (error) {
      lastError = error;
      console.warn('Compatibility direct city search provider failed:', error.message);
    }
  }
  throw new Error(lastError
    ? 'Не удалось связаться с сервисами поиска городов. Проверь интернет и попробуй ещё раз.'
    : 'Город не найден. Попробуй добавить страну.');
}

function calculatePerson(person) {
  if(!person.date||!person.location) throw new Error('Укажи дату рождения и выбери город для обоих людей.');
  if(!person.unknown&&!person.time) throw new Error('Укажи время рождения или отметь, что оно неизвестно.');
  const [year,month,day]=person.date.split('-').map(Number);
  const check=new Date(Date.UTC(year,month-1,day));
  if(check.getUTCFullYear()!==year||check.getUTCMonth()!==month-1||check.getUTCDate()!==day||year<1||check.getTime()>Date.now()) throw new Error('Проверь даты рождения.');
  const [hour,minute]=person.unknown?[12,0]:person.time.split(':').map(Number);
  const origin=new Origin({year,month:month-1,date:day,hour,minute,latitude:person.location.latitude,longitude:person.location.longitude});
  if(!origin.localTime?.isValid?.()) throw new Error('Не удалось определить местное время для одного из городов.');
  const requested=person.date+' '+String(hour).padStart(2,'0')+':'+String(minute).padStart(2,'0');
  if(!person.unknown&&origin.localTime.format('YYYY-MM-DD HH:mm')!==requested) throw new Error('Одно из указанных времён попадает на переход часов. Проверь время рождения.');
  const highLatitude=Math.abs(person.location.latitude)>60;
  const horoscope=new Horoscope({origin,houseSystem:highLatitude||person.unknown?'whole-sign':'placidus',zodiac:'tropical',aspectTypes:['major'],aspectPoints:['bodies'],aspectWithPoints:['bodies'],language:'en'});
  const planets=(horoscope.CelestialBodies?.all||[]).filter(p=>PLANETS[p.key]).map(p=>({
    key:p.key,name:PLANETS[p.key],sign:SIGN_NAMES[p.Sign?.key]||'—',
    longitude:Number(p.ChartPosition?.Ecliptic?.DecimalDegrees),
    retrograde:Boolean(p.isRetrograde),
  })).filter(p=>Number.isFinite(p.longitude));
  if(!planets.length) throw new Error('Не удалось рассчитать планеты. Попробуй ещё раз.');
  return {date:person.date,time:person.unknown?null:person.time,unknown:person.unknown,city:person.location.displayName||person.location.name,highLatitude,planets};
}
const angularDistance=(a,b)=>{const d=Math.abs(a-b)%360;return Math.min(d,360-d);};
function buildSynastry(a,b) {
  const found=[];
  for(const pa of a.planets) for(const pb of b.planets) {
    const distance=angularDistance(pa.longitude,pb.longitude);
    const match=ASPECTS.map(x=>({...x,deviation:Math.abs(distance-x.angle)})).filter(x=>x.deviation<=x.orb).sort((x,y)=>x.deviation-y.deviation)[0];
    if(match) found.push({a:pa.name,b:pb.name,name:match.name,meaning:match.meaning,orb:match.deviation.toFixed(1),angle:match.angle});
  }
  return found.sort((x,y)=>Number(x.orb)-Number(y.orb));
}
function getPlanet(chart,key){return chart.planets.find(p=>p.key===key);}
function elementText(a,b) {
  const ea=ELEMENT[a], eb=ELEMENT[b];
  if(ea===eb) return 'У вас одинаковая стихия ('+ea+'): похожие базовые реакции могут помогать быстрее понимать друг друга.';
  const pair=[ea,eb].sort().join('/');
  const notes={
    'Воздух/Огонь':'Воздух и Огонь часто связывают с обменом идеями, движением и интересом к новому.',
    'Вода/Земля':'Вода и Земля символически сочетают эмоциональную глубину с потребностью в надёжности.',
    'Воздух/Земля':'Воздух и Земля могут по-разному подходить к решениям: идеи важно соединять с конкретными шагами.',
    'Вода/Огонь':'Вода и Огонь могут различаться по темпу эмоциональных реакций; полезно уточнять намерения.',
    'Земля/Огонь':'Земля и Огонь могут сочетать осторожность и импульс; договорённости помогают направить энергию.',
    'Воздух/Вода':'Воздух и Вода могут по-разному выражать переживания: разговору важно оставлять место чувствам.',
  };
  return notes[pair]||'Различия темпераментов могут стать ресурсом, если обсуждать ожидания открыто.';
}
function makeReport(aspects) {
  const specs=[
    {title:'Эмоциональная близость',keys:['Луна'],intro:'Луна связана с привычными эмоциональными реакциями и ощущением безопасности.'},
    {title:'Притяжение и романтика',keys:['Венера','Марс'],intro:'Венера и Марс описывают символические темы симпатии, инициативы и проявления желаний.'},
    {title:'Общение и понимание',keys:['Меркурий'],intro:'Меркурий помогает рассмотреть различия в стиле мышления и разговора.'},
    {title:'Устойчивость и границы',keys:['Сатурн'],intro:'Сатурн добавляет тему ответственности, терпения и договорённостей.'},
    {title:'Рост и общие планы',keys:['Юпитер'],intro:'Юпитер связан с интересом к развитию, обучению и расширению горизонтов.'},
  ];
  return specs.map(s=>{
    const items=aspects.filter(x=>s.keys.includes(x.a)||s.keys.includes(x.b)).slice(0,5);
    return {...s,items};
  });
}

export default function AstroCompatibility({onBack,onPurchase,paymentLoading=false,adminAllowed=false,initData=''}) {
  const [people,setPeople]=useState({a:emptyPerson(),b:emptyPerson()});
  const [savedPeople]=useState(readSavedPeople);
  const [searching,setSearching]=useState('');
  const [calculating,setCalculating]=useState(false);
  const [error,setError]=useState('');
  const [pair,setPair]=useState(null);
  const [unlocked,setUnlocked]=useState(Boolean(adminAllowed));
  const [accessLoading,setAccessLoading]=useState(true);
  useEffect(()=>{
    if(adminAllowed){setUnlocked(true);setAccessLoading(false);return;}
    if(!initData){setAccessLoading(false);return;}
    let active=true;
    fetch(API_BASE+'/api/astro/compatibility/access?'+new URLSearchParams({initData}))
      .then(r=>r.json()).then(data=>{if(active&&data.ok)setUnlocked(Boolean(data.unlocked));})
      .catch(()=>{}).finally(()=>{if(active)setAccessLoading(false);});
    return ()=>{active=false;};
  },[initData,adminAllowed]);
  const update=(key,patch)=>setPeople(current=>({...current,[key]:{...current[key],...patch}}));
  const selectSavedPerson=(key,id)=>{
    if(!id){update(key,{savedProfileId:''});return;}
    const saved=savedPeople.find(person=>person.id===id);
    if(!saved)return;
    update(key,{
      savedProfileId:id,
      date:saved.birthDate,
      time:saved.unknownTime?'':(saved.birthTime||''),
      unknown:Boolean(saved.unknownTime),
      query:saved.location?.displayName||saved.location?.name||'',
      location:saved.location,
      locations:[],
    });
    setError('');
  };
  const findCity=async(key)=>{
    const person=people[key];
    if(person.query.trim().length<2){setError('Введи название города рождения.');return;}
    setSearching(key);setError('');
    try{
      let locations=[];
      try{
        const response=await fetch(API_BASE+'/api/astro/geocode',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({initData:initData||window.Telegram?.WebApp?.initData||'',query:person.query.trim()})});
        const data=await response.json().catch(()=>({}));
        if(!response.ok||!data.ok) throw new Error(data.error||'Поиск через API недоступен.');
        locations=Array.isArray(data.locations)?data.locations:[];
      }catch(apiError){
        console.warn('LUNORA compatibility geocoder fallback:',apiError.message);
      }
      // An empty successful API response is also a reason to try browser providers.
      if(!locations.length) locations=await searchDirect(person.query.trim());
      if(!locations.length) setError('Город не найден. Попробуй добавить страну.');
      update(key,{locations});
    }catch(e){setError(e.message||'Не удалось найти город.');}
    finally{setSearching('');}
  };
  const calculate=()=>{
    setError('');setCalculating(true);
    try{
      const a=calculatePerson(people.a),b=calculatePerson(people.b);
      const aspects=buildSynastry(a,b);
      setPair({a,b,aspects});
    }catch(e){setError(e.message||'Не удалось рассчитать совместимость.');}
    finally{setCalculating(false);}
  };
  const report=useMemo(()=>pair?makeReport(pair.aspects):[],[pair]);
  const summary=useMemo(()=>{
    if(!pair)return null;
    const sunA=getPlanet(pair.a,'sun'),sunB=getPlanet(pair.b,'sun');
    const moonA=getPlanet(pair.a,'moon'),moonB=getPlanet(pair.b,'moon');
    const venusA=getPlanet(pair.a,'venus'),marsB=getPlanet(pair.b,'mars');
    const venusB=getPlanet(pair.b,'venus'),marsA=getPlanet(pair.a,'mars');
    return [
      {title:'Основной темперамент',text:elementText(sunA?.sign,sunB?.sign),detail:'Солнце: '+sunA?.sign+' и '+sunB?.sign},
      {title:'Эмоциональный ритм',text:elementText(moonA?.sign,moonB?.sign),detail:'Луна: '+moonA?.sign+' и '+moonB?.sign},
      {title:'Романтика и инициатива',text:'Венера первого человека в '+venusA?.sign+', Марс второго — в '+marsB?.sign+'. Венера второго в '+venusB?.sign+', Марс первого — в '+marsA?.sign+'. Эти положения дают темы для разговора о том, как каждый проявляет симпатию и инициативу.',detail:'Венера и Марс'},
    ];
  },[pair]);
  return <main className="content-page astro-page astro-compat-page">
    <button className="back-link" onClick={onBack}><ArrowLeft size={16}/> Назад к ASTRO</button>
    <div className="astro-heading"><span className="eyebrow">LUNORA · ASTRO</span><h2>Совместимость <span>двух карт</span></h2><p>Сравним реальные положения планет двух людей — без случайных процентов и обещаний судьбы.</p></div>
    {!pair?<>
      <div className="astro-mode-note"><Heart size={15}/><span>Западная астрология · тропический зодиак · планетные аспекты между картами.</span></div>
      {['a','b'].map((key,index)=>{
        const person=people[key],label=index===0?'Первый человек':'Второй человек';
        return <section className="astro-natal-form astro-compat-person" key={key}>
          <span className="eyebrow">{index===0?'КАРТА №1':'КАРТА №2'}</span><h3>{label}</h3>
          {savedPeople.length>0&&<label className="astro-saved-person-label">Выбрать из MY PEOPLE
            <select className="astro-saved-person-select" value={person.savedProfileId||''} onChange={e=>selectSavedPerson(key,e.target.value)}>
              <option value="">Заполнить вручную</option>
              {savedPeople.map(saved=><option key={saved.id} value={saved.id}>{saved.name} · {saved.relation||'Профиль'}</option>)}
            </select>
          </label>}
          <label>Дата рождения<input type="date" value={person.date} max={new Date().toISOString().slice(0,10)} onChange={e=>update(key,{date:e.target.value})}/></label>
          <label className={person.unknown?'is-muted':''}>Время рождения<input type="time" value={person.time} disabled={person.unknown} onChange={e=>update(key,{time:e.target.value})}/></label>
          <label className="astro-unknown-time"><input type="checkbox" checked={person.unknown} onChange={e=>update(key,{unknown:e.target.checked,time:e.target.checked?'':person.time})}/> Точное время неизвестно</label>
          <div className="astro-place-search"><label>Город и страна рождения<input type="text" value={person.query} onChange={e=>update(key,{query:e.target.value,location:null,locations:[]})} placeholder="Например, Москва, Россия" maxLength={120}/></label><button type="button" disabled={searching===key} onClick={()=>findCity(key)}><Search size={15}/>{searching===key?'Ищем…':'Найти город'}</button></div>
          {person.locations.length>0&&<div className="astro-location-results">{person.locations.map((loc,i)=><button type="button" key={loc.displayName+i} onClick={()=>{update(key,{location:loc,locations:[],query:loc.displayName});setError('');}}><MapPin size={14}/><span>{loc.displayName}</span></button>)}</div>}
          {person.location&&<div className="astro-location-selected"><MapPin size={14}/><span>Выбран город: {person.location.displayName}</span></div>}
        </section>;
      })}
      {error&&<p className="astro-form-error">{error}</p>}
      <button className="astro-calculate-button" type="button" disabled={calculating||Boolean(searching)} onClick={calculate}><Sparkles size={16}/>{calculating?'Рассчитываем две карты…':'Рассчитать совместимость'}</button>
      <p className="astro-privacy-note"><ShieldCheck size={13}/> Даты и время рождения обрабатываются на устройстве. Для поиска отправляется только название города.</p>
    </>:<>
      <section className="lunora-share-card">
        <span className="eyebrow">LUNORA · YOUR PERSONAL COSMOS</span>
        <div className="lunora-share-orbit"><Heart size={24}/><i/></div>
        <small>ВАША АСТРОЛОГИЧЕСКАЯ СОВМЕСТИМОСТЬ</small>
        <h3>Две карты. Один диалог.</h3>
        <p>{summary.slice(0,2).map(item=>item.title+": "+item.text).join(" ")}</p>
        <div className="lunora-share-footer">Символический астрологический разбор · Не прогноз отношений</div>
        <div className="lunora-share-actions">
          <button className="lunora-share-button" type="button" onClick={()=>downloadLunoraStory({
          type: 'compatibility',
          eyebrow: 'ВАША АСТРОЛОГИЧЕСКАЯ СОВМЕСТИМОСТЬ',
          title: 'Две карты. Один диалог.',
          subtitle: pair.a.date + ' · ' + pair.b.date,
          points: summary.slice(0, 4).map(item => ({ label: item.title, value: item.text })),
          message: 'Межкартных аспектов найдено: ' + pair.aspects.length + '. Отношения раскрываются через диалог, выбор и реальные поступки.',
          footer: 'Символический астрологический разбор · Не прогноз отношений'
        })}>
            <Share2 size={16}/> Скачать сторис-карточку 9:16
          </button>
          <button className="lunora-share-button secondary" type="button" onClick={()=>shareLunoraStory({
          type: 'compatibility',
          eyebrow: 'ВАША АСТРОЛОГИЧЕСКАЯ СОВМЕСТИМОСТЬ',
          title: 'Две карты. Один диалог.',
          subtitle: pair.a.date + ' · ' + pair.b.date,
          points: summary.slice(0, 4).map(item => ({ label: item.title, value: item.text })),
          message: 'Межкартных аспектов найдено: ' + pair.aspects.length + '. Отношения раскрываются через диалог, выбор и реальные поступки.',
          footer: 'Символический астрологический разбор · Не прогноз отношений'
        })}>
            <Share2 size={16}/> Отправить изображение
          </button>
        </div>
      </section>
      <section className="astro-compat-summary">
        <span className="eyebrow">СРАВНЕНИЕ ДВУХ НАТАЛЬНЫХ КАРТ</span>
        <div className="astro-compat-names"><div><b>Человек 1</b><small>{pair.a.date} · {pair.a.city}</small></div><Heart size={18}/><div><b>Человек 2</b><small>{pair.b.date} · {pair.b.city}</small></div></div>
        {(pair.a.unknown||pair.b.unknown)&&<p className="astro-result-warning">Для одной или обеих карт время рождения неизвестно: положения рассчитаны на условный местный полдень. Луна и планеты рядом с границами знаков могут отличаться.</p>}
        {(pair.a.highLatitude||pair.b.highLatitude)&&<p className="astro-result-warning">Для одного из мест рождения широта выше 60°. Дома не используются в этом сравнении.</p>}
      </section>
      <section className="astro-result-section"><h3>Краткий результат</h3>{summary.map((s)=><article className="astro-compat-insight" key={s.title}><b>{s.title}</b><p>{s.text}</p><small>{s.detail}</small></article>)}</section>
      <section className="astro-result-section"><h3>Межкартные аспекты</h3><p className="astro-compat-muted">Это геометрические связи между долготами планет двух карт. Они описывают символические темы, а не гарантируют исход отношений.</p>
        {pair.aspects.length?<div className="astro-aspect-list">{pair.aspects.slice(0,unlocked?30:6).map((x,i)=><div key={x.a+x.b+x.name+i}><span>{x.a} (1) — {x.b} (2)</span><b>{x.name}</b><small>{x.orb}°</small></div>)}</div>:<p className="astro-compat-muted">В выбранном орбисе основных межкартных аспектов не найдено. Это не означает отсутствия совместимости.</p>}
      </section>
      {!unlocked?<section className="astro-report-offer">
        <span className="eyebrow">LUNORA · ПОЛНЫЙ РАЗБОР ПАРЫ</span><h3>Узнайте больше о вашей динамике</h3>
        <p>Подробные главы об эмоциональной близости, притяжении, общении, границах и совместном развитии. Доступ открывается один раз и остаётся у аккаунта.</p>
        <div className="astro-report-price"><b>{adminAllowed?'ТЕСТ':'99 ⭐'}</b><span>{adminAllowed?'бесплатный доступ администратора':'разовая покупка · постоянный доступ'}</span></div>
        <button className="astro-report-buy" type="button" disabled={paymentLoading||accessLoading} onClick={()=>onPurchase?.('astro_compat_99',()=>setUnlocked(true))}><Sparkles size={16}/>{paymentLoading?'Обрабатываем оплату…':adminAllowed?'Открыть бесплатно':'Открыть полную совместимость · 99 ⭐'}</button>
        <small>После подтверждения оплаты полный разбор откроется автоматически.</small>
      </section>:<section className="astro-full-report">
        <span className="eyebrow">ПЕРСОНАЛЬНЫЙ РАЗБОР ПАРЫ</span><h3>Как взаимодействуют ваши карты</h3>
        <p className="astro-report-intro">Интерпретация основана на рассчитанных положениях планет и межкартных аспектах. Астрология — символическая практика, а не научный тест совместимости и не прогноз будущего отношений.</p>
        {report.map(section=><article className="astro-deep-card" key={section.title}><h5>{section.title}</h5><p className="astro-deep-intro">{section.intro}</p>
          {section.items.length?section.items.map((x,i)=><p className="astro-deep-item" key={i}>{x.a} одного человека и {x.b} другого образуют аспект «{x.name}» (орбис {x.orb}°): {x.meaning}. Это может быть ресурсом или поводом для диалога в зависимости от контекста и поведения обоих людей.</p>):<p className="astro-deep-item">В выбранном орбисе точных основных аспектов для этой темы нет. Посмотрите на различия знаков и обсудите ожидания напрямую.</p>}
        </article>)}
        <h4>Планеты в знаках</h4>
        <div className="astro-planet-positions">{[pair.a,pair.b].map((p,i)=><div key={i}><b>{i===0?'Человек 1':'Человек 2'}</b>{p.planets.filter(x=>['sun','moon','mercury','venus','mars','jupiter','saturn'].includes(x.key)).map(x=><small key={x.key}>{x.name}: {x.sign}{x.retrograde?' ℞':''}</small>)}</div>)}</div>
        <h4>Вопросы для разговора</h4><ul><li>Что помогает каждому из вас чувствовать эмоциональную безопасность?</li><li>Как вы предпочитаете обсуждать разногласия — сразу или после паузы?</li><li>Какие общие планы действительно важны обоим?</li><li>Какие личные границы важно уважать даже в близких отношениях?</li></ul>
      </section>}
      <button className="astro-recalculate-button" type="button" onClick={()=>{setPair(null);setError('');}}>Сравнить другие карты</button>
    </>}
    <p className="astro-source">Расчёт: circular-natal-horoscope-js · Moshier ephemeris. Символическая интерпретация не заменяет открытое общение и реальные поступки.</p>
  </main>;
}
