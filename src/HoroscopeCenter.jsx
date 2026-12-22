import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, CalendarDays, CheckCircle2, Crown, Heart, LockKeyhole, Moon, Sparkles, BriefcaseBusiness } from 'lucide-react';
import { getPersonalHoroscope } from './LunoraToday.jsx';
import './horoscope-center.css';

const COPY = {
 ru: {
  eyebrow:'LUNORA · ТВОЙ АСТРОЛОГИЧЕСКИЙ РИТМ', title:'Гороскопы', intro:'Небольшие ориентиры на день, неделю и месяц — с учётом твоего знака зодиака.',
  today:'Сегодня', week:'Неделя', month:'Месяц', free:'БЕСПЛАТНО', sign:'Твой знак', noSign:'Добавь дату рождения в профиле, чтобы открыть персональный гороскоп.',
  dailyTitle:'Твой ориентир на сегодня', details:'Подробнее', love:'Любовь и отношения', work:'Дела и финансы', inner:'Внутреннее состояние', message:'Главная тема', advice:'Подсказка дня',
  unlockWeek:'Открой прогноз на неделю', unlockMonth:'Открой прогноз на месяц', weekDesc:'Семь дней в фокусе: отношения, дела и внутренний баланс.', monthDesc:'Большая картина месяца: на что направить внимание и силы.',
  buyWeek:'Купить прогноз на неделю', buyMonth:'Купить прогноз на месяц', included:'Включено в MYSTIC PLUS', active:'Доступ открыт', loading:'Проверяем доступ…',
  plusNote:'Уже есть MYSTIC PLUS? Расширенные прогнозы доступны без дополнительной оплаты.',
  disclaimer:'Прогноз носит развлекательный и рефлексивный характер, основан на солнечном знаке и не является гарантированным предсказанием или финансовой рекомендацией.',
  back:'Назад', periodWeek:'Прогноз на неделю', periodMonth:'Прогноз на месяц', signBased:'По солнечному знаку'
 },
 en: {
  eyebrow:'LUNORA · YOUR ASTROLOGICAL RHYTHM', title:'Horoscopes', intro:'Gentle daily, weekly and monthly guidance based on your zodiac sign.',
  today:'Today', week:'Week', month:'Month', free:'FREE', sign:'Your sign', noSign:'Add your birth date in your profile to unlock your personal horoscope.',
  dailyTitle:'Your focus for today', details:'Read more', love:'Love & relationships', work:'Work & money', inner:'Inner balance', message:'Main theme', advice:'Daily guidance',
  unlockWeek:'Unlock your weekly forecast', unlockMonth:'Unlock your monthly forecast', weekDesc:'Seven days in focus: relationships, work and balance.', monthDesc:'The bigger picture: where to direct your attention and energy.',
  buyWeek:'Unlock weekly forecast', buyMonth:'Unlock monthly forecast', included:'Included with MYSTIC PLUS', active:'Access unlocked', loading:'Checking access…',
  plusNote:'Have MYSTIC PLUS? Extended forecasts are included at no extra cost.',
  disclaimer:'For reflection and entertainment. This forecast is based on your sun sign and is not a guaranteed prediction or financial advice.',
  back:'Back', periodWeek:'Weekly forecast', periodMonth:'Monthly forecast', signBased:'Sun-sign forecast'
 }
};
const copyFor = (locale) => locale === 'en' ? COPY.en : COPY.ru;

function getPeriodLabel(period, date, locale) {
 const d = new Date(date);
 if (period === 'week') {
  const start = new Date(d); const day = (start.getDay() + 6) % 7; start.setDate(start.getDate() - day);
  const end = new Date(start); end.setDate(start.getDate() + 6);
  return start.toLocaleDateString(locale === 'en' ? 'en-GB' : 'ru-RU', { day:'numeric', month:'short' }) + ' — ' + end.toLocaleDateString(locale === 'en' ? 'en-GB' : 'ru-RU', { day:'numeric', month:'short' });
 }
 return d.toLocaleDateString(locale === 'en' ? 'en-GB' : 'ru-RU', { month:'long', year:'numeric' });
}

export default function HoroscopeCenter({ locale='ru', profile, initData, apiBase, onBack, onPurchase, paymentLoading=false, paymentCatalog=[], subscription }) {
 const c = copyFor(locale);
 const [period, setPeriod] = useState('today');
 const [access, setAccess] = useState({ weekUnlocked:false, monthUnlocked:false, plusActive:Boolean(subscription?.active) });
 const [accessLoading, setAccessLoading] = useState(Boolean(initData));
 const now = new Date();
 const horoscope = useMemo(() => getPersonalHoroscope(profile?.zodiacSign, now), [profile?.zodiacSign]);
 const sign = profile?.zodiacSign;
 const loadAccess = async () => {
  if (!initData) { setAccessLoading(false); return; }
  try {
   const response = await fetch(`${apiBase}/api/horoscopes/access?${new URLSearchParams({ initData })}`);
   const data = await response.json().catch(() => ({}));
   if (response.ok && data.ok) setAccess({ weekUnlocked:Boolean(data.weekUnlocked), monthUnlocked:Boolean(data.monthUnlocked), plusActive:Boolean(data.plusActive) });
  } catch (error) { console.error('LUNORA horoscope access:', error); }
  finally { setAccessLoading(false); }
 };
 useEffect(() => { let cancelled=false; if (!initData) { setAccessLoading(false); return () => {}; } (async()=>{ try { const response=await fetch(`${apiBase}/api/horoscopes/access?${new URLSearchParams({initData})}`); const data=await response.json().catch(()=>({})); if(!cancelled&&response.ok&&data.ok)setAccess({weekUnlocked:Boolean(data.weekUnlocked),monthUnlocked:Boolean(data.monthUnlocked),plusActive:Boolean(data.plusActive)}); } catch(error){ console.error('LUNORA horoscope access:',error); } finally { if(!cancelled)setAccessLoading(false); } })(); return ()=>{cancelled=true;}; }, [initData, apiBase]);
 const isUnlocked = period === 'week' ? access.weekUnlocked || access.plusActive : period === 'month' ? access.monthUnlocked || access.plusActive : true;
 const priceFor = (code, fallback) => paymentCatalog.find(item => item.code === code)?.amount ?? fallback;
 const unlock = (which) => {
  const code = which === 'week' ? 'horoscope_week_29' : 'horoscope_month_59';
  onPurchase?.(code, () => { setAccess(current => ({ ...current, [which + 'Unlocked']:true })); setPeriod(which); });
 };
 const premiumForecast = useMemo(() => {
  if (!horoscope || period === 'today') return null;
  const isWeek = period === 'week';
  const dateSeed = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
  const openings = locale === 'en'
   ? (isWeek ? ['A steady pace will be more useful than trying to do everything at once.','Small, consistent steps can bring more clarity than a sudden change.','Keep your plans flexible and focus on what you can influence.'] : ['This month invites you to review priorities and make room for what matters.','A useful month for patient progress, honest conversations and practical choices.','Let your plans grow at a realistic pace; consistency is your strongest resource.'])
   : (isWeek ? ['На этой неделе спокойный темп окажется полезнее попытки успеть всё сразу.','Небольшие последовательные шаги принесут больше ясности, чем резкие перемены.','Оставь планам пространство для гибкости и сосредоточься на том, что можешь изменить.'] : ['В этом месяце полезно пересмотреть приоритеты и освободить место для действительно важного.','Период для последовательного движения, честных разговоров и практичных решений.','Дай планам развиваться в реалистичном темпе: постоянство станет твоей опорой.']);
  const opening = openings[(dateSeed + (isWeek ? 1 : 2)) % openings.length];
  const message = isWeek ? horoscope.message : (locale === 'en' ? 'Look at the bigger picture without rushing to conclusions. ' : 'Посмотри на общую картину, не торопясь с окончательными выводами. ') + horoscope.message;
  return { opening, message, love:horoscope.love, work:horoscope.work, inner:horoscope.inner, periodLabel:getPeriodLabel(period, now, locale) };
 }, [horoscope, period, locale]);
 const periodName = period === 'week' ? c.week : c.month;
 const premiumCode = period === 'week' ? 'horoscope_week_29' : 'horoscope_month_59';
 const premiumPrice = period === 'week' ? priceFor(premiumCode,29) : priceFor(premiumCode,59);

 return <main className="content-page horoscope-page">
  <button className="back-link" type="button" onClick={onBack}><ArrowLeft size={16}/> {c.back}</button>
  <header className="horoscope-heading">
   <span className="eyebrow">{c.eyebrow}</span>
   <h2>{c.title} <span>LUNORA</span></h2>
   <p>{c.intro}</p>
   {sign && <div className="horoscope-sign"><Moon size={15}/><span>{c.sign}: <b>{sign}</b></span><small>{c.signBased}</small></div>}
  </header>
  <div className="horoscope-tabs" role="tablist" aria-label={c.title}>
   {['today','week','month'].map(key=><button type="button" role="tab" aria-selected={period===key} className={period===key?'active':''} key={key} onClick={()=>setPeriod(key)}>{key==='today'?c.today:key==='week'?c.week:c.month}</button>)}
  </div>
  {!sign ? <section className="horoscope-empty"><Sparkles size={25}/><p>{c.noSign}</p></section> : period === 'today' ? (
   <section className="horoscope-report">
    <div className="horoscope-report-top"><span><Sparkles size={15}/>{c.free}</span><small>{now.toLocaleDateString(locale==='en'?'en-GB':'ru-RU',{weekday:'long',day:'numeric',month:'long'})}</small></div>
    <h3>{horoscope?.title || c.dailyTitle}</h3>
    <p className="horoscope-lead">{horoscope?.prompt}</p>
    <div className="horoscope-insight"><b>{c.message}</b><p>{horoscope?.message}</p></div>
    <div className="horoscope-topic-grid">
     <article><Heart size={17}/><b>{c.love}</b><p>{horoscope?.love}</p></article>
     <article><BriefcaseBusiness size={17}/><b>{c.work}</b><p>{horoscope?.work}</p></article>
     <article><Moon size={17}/><b>{c.inner}</b><p>{horoscope?.inner}</p></article>
    </div>
    <p className="horoscope-disclaimer">{c.disclaimer}</p>
   </section>
  ) : accessLoading ? <section className="horoscope-locked"><Sparkles size={22}/><p>{c.loading}</p></section> : isUnlocked ? (
   <section className="horoscope-report">
    <div className="horoscope-report-top"><span><CheckCircle2 size={15}/>{c.active}</span><small>{premiumForecast?.periodLabel}</small></div>
    <h3>{period==='week'?c.periodWeek:c.periodMonth}</h3>
    <p className="horoscope-lead">{premiumForecast?.opening}</p>
    <div className="horoscope-insight"><b>{c.message}</b><p>{premiumForecast?.message}</p></div>
    <div className="horoscope-topic-grid">
     <article><Heart size={17}/><b>{c.love}</b><p>{premiumForecast?.love}</p></article>
     <article><BriefcaseBusiness size={17}/><b>{c.work}</b><p>{premiumForecast?.work}</p></article>
     <article><Moon size={17}/><b>{c.inner}</b><p>{premiumForecast?.inner}</p></article>
    </div>
    <p className="horoscope-disclaimer">{c.disclaimer}</p>
   </section>
  ) : (
   <section className="horoscope-locked">
    <div className="horoscope-lock-icon"><LockKeyhole size={21}/></div>
    <span className="eyebrow">{period==='week'?c.periodWeek:c.periodMonth}</span>
    <h3>{period==='week'?c.unlockWeek:c.unlockMonth}</h3>
    <p>{period==='week'?c.weekDesc:c.monthDesc}</p>
    <div className="horoscope-price">{premiumPrice} <small>⭐</small></div>
    <button className="horoscope-buy" type="button" disabled={paymentLoading || !paymentCatalog.some(item=>item.code===premiumCode)} onClick={()=>unlock(period)}>{paymentLoading ? '…' : period==='week'?c.buyWeek:c.buyMonth}</button>
    <p className="horoscope-plus-note"><Crown size={15}/>{c.plusNote}</p>
   </section>
  )}
  <footer className="horoscope-footer"><CalendarDays size={14}/><span>{c.disclaimer}</span></footer>
 </main>;
}
