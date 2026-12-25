import { accountKey } from './accountCache.js';
import React, { useEffect, useState } from 'react';
import { ArrowLeft, Users, Plus, Search, MapPin, Heart, Trash2, Pencil, Sparkles, ShieldCheck, Cloud, CloudOff } from 'lucide-react';
import { qualityText as tx, qualityDateLocale } from './qualityLocale.js';
import './my-people.css';

const API_BASE = import.meta.env.VITE_API_URL || 'https://lunora-api.onrender.com';
const STORAGE_KEY = accountKey('lunora-my-people-v1');
const emptyForm = () => ({ id: '', name: '', relation: 'Близкий человек', birthDate: '', birthTime: '', unknownTime: true, cityQuery: '', location: null, locations: [] });
const zodiacForDate = (value, locale) => {
  if (!value) return '';
  const [,m,d] = value.split('-').map(Number);
  if ((m===3&&d>=21)||(m===4&&d<=19)) return tx(locale,'Овен','Aries');
  if ((m===4&&d>=20)||(m===5&&d<=20)) return tx(locale,'Телец','Taurus');
  if ((m===5&&d>=21)||(m===6&&d<=20)) return tx(locale,'Близнецы','Gemini');
  if ((m===6&&d>=21)||(m===7&&d<=22)) return tx(locale,'Рак','Cancer');
  if ((m===7&&d>=23)||(m===8&&d<=22)) return tx(locale,'Лев','Leo');
  if ((m===8&&d>=23)||(m===9&&d<=22)) return tx(locale,'Дева','Virgo');
  if ((m===9&&d>=23)||(m===10&&d<=22)) return tx(locale,'Весы','Libra');
  if ((m===10&&d>=23)||(m===11&&d<=21)) return tx(locale,'Скорпион','Scorpio');
  if ((m===11&&d>=22)||(m===12&&d<=21)) return tx(locale,'Стрелец','Sagittarius');
  if ((m===12&&d>=22)||(m===1&&d<=19)) return tx(locale,'Козерог','Capricorn');
  if ((m===1&&d>=20)||(m===2&&d<=18)) return tx(locale,'Водолей','Aquarius');
  return tx(locale,'Рыбы','Pisces');
};
const relationLabel = (value, locale) => {
  const labels = {
    'Близкий человек': ['Близкий человек', 'Close person'],
    'Партнёр': ['Партнёр', 'Partner'],
    'Семья': ['Семья', 'Family'],
    'Друг': ['Друг', 'Friend'],
    'Коллега': ['Коллега', 'Colleague'],
    'Другое': ['Другое', 'Other'],
  };
  const pair = labels[value];
  return pair ? tx(locale, pair[0], pair[1]) : value;
};
const readPeople = () => {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(value) ? value.slice(0, 30) : [];
  } catch { return []; }
};

export default function MyPeople({ onBack, initData = '', locale = 'en' }) {
  const [people, setPeople] = useState(readPeople);
  const [form, setForm] = useState(emptyForm);
  const [searching, setSearching] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [peopleLoaded, setPeopleLoaded] = useState(!initData);
  const [syncStatus, setSyncStatus] = useState(initData ? 'loading' : 'local');

  useEffect(() => {
    if (!initData) { setPeopleLoaded(true); setSyncStatus('local'); return undefined; }
    let cancelled = false;
    const load = async () => {
      try {
        const response = await fetch(API_BASE + '/api/people', { headers: { 'X-Telegram-Init-Data': initData } });
        const data = await response.json().catch(() => ({}));
        if (!response.ok || !data.ok || !Array.isArray(data.people)) throw new Error(data.error || 'Sync unavailable');
        const remote = data.people.slice(0, 30);
        const local = readPeople();
        if (remote.length) {
          if (!cancelled) {
            setPeople(remote);
            try { localStorage.setItem(STORAGE_KEY, JSON.stringify(remote)); } catch {}
          }
        } else if (local.length) {
          const migration = await fetch(API_BASE + '/api/people', {
            method: 'PUT', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ initData, people: local }),
          });
          const migrated = await migration.json().catch(() => ({}));
          if (!migration.ok || !migrated.ok) throw new Error(migrated.error || 'Migration failed');
          if (!cancelled) setPeople(migrated.people || local);
        }
        if (!cancelled) setSyncStatus('synced');
      } catch {
        if (!cancelled) {
          setSyncStatus('local');
          setError(tx(locale,'Не удалось подключиться к облачной копии. Твои данные остались на этом устройстве.','Could not connect to cloud storage. Your data remains on this device.'));
        }
      } finally { if (!cancelled) setPeopleLoaded(true); }
    };
    load();
    return () => { cancelled = true; };
  }, [initData]);

  const update = (patch) => setForm(current => ({ ...current, ...patch }));
  const persistPeople = async (next) => {
    setPeople(next);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); }
    catch { setError(tx(locale,'Не удалось сохранить локальную копию. Возможно, память устройства заполнена.','Could not save a local copy. Your device storage may be full.')); }
    if (!initData) { setSyncStatus('local'); return false; }
    setSaving(true);
    try {
      const response = await fetch(API_BASE + '/api/people', {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ initData, people: next }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) throw new Error(data.error || 'Sync failed');
      setSyncStatus('synced'); setError(''); return true;
    } catch {
      setSyncStatus('local');
      setError(tx(locale,'Изменения сохранены на этом устройстве, но не синхронизированы. Проверь соединение и повтори сохранение.','Changes are saved on this device but not synced. Check your connection and try saving again.'));
      return false;
    } finally { setSaving(false); }
  };
  const findCity = async () => {
    const query = form.cityQuery.trim();
    if (query.length < 2) { setError(tx(locale,'Введи название города рождения.','Enter the city of birth.')); return; }
    setSearching(true); setError('');
    try {
      const response = await fetch(API_BASE + '/api/astro/geocode', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ initData: initData || window.Telegram?.WebApp?.initData || '', query }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) throw new Error(data.error || tx(locale,'Поиск города временно недоступен.','City search is temporarily unavailable.'));
      const locations = Array.isArray(data.locations) ? data.locations : [];
      if (!locations.length) throw new Error(tx(locale,'Город не найден. Попробуй добавить страну.','City not found. Try adding the country.'));
      update({ locations });
    } catch (e) { setError(e.message || tx(locale,'Не удалось найти город.','Could not find the city.')); }
    finally { setSearching(false); }
  };
  const openNew = () => {
    if (!peopleLoaded || saving) return;
    if (people.length >= 30) { setError(tx(locale,'Можно сохранить не более 30 профилей. Удали один из существующих, чтобы добавить новый.','You can save up to 30 profiles. Remove one before adding another.')); return; }
    setForm(emptyForm()); setError(''); setShowForm(true);
  };
  const edit = (person) => {
    setForm({ ...person, cityQuery: person.location?.displayName || person.location?.name || '', locations: [] });
    setError(''); setShowForm(true);
  };
  const save = async () => {
    setError('');
    if (!form.name.trim()) return setError(tx(locale,'Добавь имя человека.','Enter the person’s name.'));
    if (!form.birthDate) return setError(tx(locale,'Укажи дату рождения.','Enter the date of birth.'));
    const [year, month, day] = form.birthDate.split('-').map(Number);
    const check = new Date(Date.UTC(year, month - 1, day));
    if (year < 1900 || check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day || check.getTime() > Date.now()) return setError(tx(locale,'Проверь дату рождения.','Check the date of birth.'));
    if (!form.unknownTime && !form.birthTime) return setError(tx(locale,'Укажи время рождения или отметь, что оно неизвестно.','Enter the birth time or mark it as unknown.'));
    if (!form.location) return setError(tx(locale,'Найди и выбери город рождения.','Search for and select the city of birth.'));
    const item = {
      id: form.id || (globalThis.crypto?.randomUUID?.() || String(Date.now())),
      name: form.name.trim().slice(0, 50), relation: form.relation, birthDate: form.birthDate,
      birthTime: form.unknownTime ? '' : form.birthTime, unknownTime: Boolean(form.unknownTime),
      location: { name: form.location.name, displayName: form.location.displayName, latitude: Number(form.location.latitude), longitude: Number(form.location.longitude) },
      updatedAt: new Date().toISOString(),
    };
    const exists = people.some(person => person.id === item.id);
    const next = exists ? people.map(person => person.id === item.id ? item : person) : [item, ...people].slice(0, 30);
    setSaving(true); await persistPeople(next); setSaving(false); setShowForm(false); setForm(emptyForm());
  };
  const remove = async (id) => {
    if (saving || !window.confirm(tx(locale,'Удалить этот профиль из MY PEOPLE?','Remove this profile from MY PEOPLE?'))) return;
    await persistPeople(people.filter(person => person.id !== id));
  };
  const dateLabel = (value) => new Date(value + 'T12:00:00').toLocaleDateString(qualityDateLocale(locale), { day: 'numeric', month: 'long', year: 'numeric' });

  return <main className="content-page my-people-page">
    <button className="back-link" onClick={onBack}><ArrowLeft size={16}/> {tx(locale,'На главную','Home')}</button>
    <div className="my-people-heading"><span className="eyebrow">LUNORA · MY PEOPLE</span><h2>{tx(locale,'Твой круг','Your')} <span>{tx(locale,'людей','people')}</span></h2><p>{tx(locale,'Собери профили близких в одном месте: дата, время и город рождения всегда будут под рукой.','Keep the birth date, time and place of the people close to you in one place.')}</p></div>
    {!showForm ? <>
      <section className="my-people-toolbar"><div><Users size={20}/><span><b>{people.length} {tx(locale,'из','of')} 30</b><small>{tx(locale,'сохранённых профилей','saved profiles')}</small></span></div><button type="button" onClick={openNew} disabled={!peopleLoaded || saving || people.length >= 30}><Plus size={16}/> {tx(locale,'Добавить','Add')}</button></section>
      <div className={'my-people-sync '+(syncStatus==='synced'?'is-synced':'')}>{syncStatus==='synced' ? <Cloud size={15}/> : <CloudOff size={15}/>}<span>{syncStatus==='loading' ? tx(locale,'Загружаем облачные профили…','Loading cloud profiles…') : syncStatus==='synced' ? tx(locale,'Синхронизация включена для твоего Telegram-аккаунта','Sync is enabled for your Telegram account') : tx(locale,'Локальная копия на этом устройстве','Local copy on this device')}</span></div>
      {people.length ? <div className="my-people-list">{people.map(person => <article className="my-person-card" key={person.id}>
        <div className="my-person-avatar">{person.name.trim().charAt(0).toUpperCase()}</div><div className="my-person-info"><b>{person.name}</b><small>{relationLabel(person.relation,locale)} · {zodiacForDate(person.birthDate,locale)}</small><p>{dateLabel(person.birthDate)}{person.unknownTime ? tx(locale,' · время неизвестно',' · time unknown') : ' · ' + person.birthTime}<br/><span><MapPin size={12}/>{person.location?.displayName || person.location?.name}</span></p></div>
        <div className="my-person-actions"><button type="button" onClick={()=>edit(person)} disabled={saving} aria-label={tx(locale,'Изменить ','Edit ')+person.name}><Pencil size={15}/></button><button type="button" onClick={()=>remove(person.id)} disabled={saving} aria-label={tx(locale,'Удалить ','Remove ')+person.name}><Trash2 size={15}/></button></div>
      </article>)}</div> : <section className="my-people-empty"><div><Heart size={28}/></div><h3>{tx(locale,'Здесь появятся твои люди','Your people will appear here')}</h3><p>{tx(locale,'Добавь близких, друзей или важных для тебя людей. Если ты вошёл через Telegram, список будет доступен на других устройствах.','Add family, friends or other important people. When signed in with Telegram, your list is available on your other devices.')}</p><button type="button" onClick={openNew} disabled={!peopleLoaded || saving}><Plus size={16}/> {tx(locale,'Добавить первый профиль','Add your first profile')}</button></section>}
    </> : <section className="my-people-form">
      <div className="my-people-form-title"><span className="eyebrow">{form.id ? tx(locale,'РЕДАКТИРОВАНИЕ','EDIT PROFILE') : tx(locale,'НОВЫЙ ПРОФИЛЬ','NEW PROFILE')}</span><h3>{form.id ? tx(locale,'Изменить профиль','Edit profile') : tx(locale,'Добавить человека','Add a person')}</h3></div>
      <label>{tx(locale,'Имя','Name')}<input value={form.name} maxLength={50} placeholder={tx(locale,'Например, Анна','e.g. Anna')} onChange={e=>update({name:e.target.value})}/></label>
      <label>{tx(locale,'Кем приходится','Relationship')}<select value={form.relation} onChange={e=>update({relation:e.target.value})}><option value="Близкий человек">{tx(locale,'Близкий человек','Close person')}</option><option value="Партнёр">{tx(locale,'Партнёр','Partner')}</option><option value="Семья">{tx(locale,'Семья','Family')}</option><option value="Друг">{tx(locale,'Друг','Friend')}</option><option value="Коллега">{tx(locale,'Коллега','Colleague')}</option><option value="Другое">{tx(locale,'Другое','Other')}</option></select></label>
      <label>{tx(locale,'Дата рождения','Date of birth')}<input type="date" value={form.birthDate} max={new Date().toISOString().slice(0,10)} onChange={e=>update({birthDate:e.target.value})}/></label>
      <label className="my-people-time-label">{tx(locale,'Время рождения','Birth time')}<input type="time" value={form.birthTime} disabled={form.unknownTime} onChange={e=>update({birthTime:e.target.value})}/></label>
      <label className="my-people-check"><input type="checkbox" checked={form.unknownTime} onChange={e=>update({unknownTime:e.target.checked,birthTime:e.target.checked?'':form.birthTime})}/> {tx(locale,'Точное время неизвестно','Exact time is unknown')}</label>
      <div className="my-people-city"><label>{tx(locale,'Город и страна рождения','City and country of birth')}<input value={form.cityQuery} maxLength={120} placeholder={tx(locale,'Например, Амстердам, Нидерланды','e.g. Amsterdam, Netherlands')} onChange={e=>update({cityQuery:e.target.value,location:null,locations:[]})}/></label><button type="button" disabled={searching} onClick={findCity}><Search size={15}/>{searching?tx(locale,'Ищем…','Searching…'):tx(locale,'Найти город','Find city')}</button></div>
      {form.locations.length>0&&<div className="my-people-location-results">{form.locations.map((loc,index)=><button type="button" key={loc.displayName+index} onClick={()=>{update({location:loc,locations:[],cityQuery:loc.displayName});setError('');}}><MapPin size={14}/>{loc.displayName}</button>)}</div>}
      {form.location&&<p className="my-people-selected"><MapPin size={14}/> {tx(locale,'Выбран город: ','Selected city: ')}{form.location.displayName}</p>}
      {error&&<p className="astro-form-error" role="alert">{error}</p>}
      <button className="astro-calculate-button" type="button" disabled={saving||searching||!peopleLoaded} onClick={save}><Sparkles size={16}/>{saving?tx(locale,'Сохраняем…','Saving…'):tx(locale,'Сохранить профиль','Save profile')}</button>
      <button className="my-people-cancel" type="button" onClick={()=>{setShowForm(false);setError('');}}>{tx(locale,'Отмена','Cancel')}</button>
      <p className="my-people-privacy"><ShieldCheck size={14}/> {tx(locale,'Профили приватны и доступны только в твоём Telegram-аккаунте. Локальная копия остаётся на устройстве для быстрого доступа.','Profiles are private and available only in your Telegram account. A local copy remains on this device for quick access.')}</p>
    </section>}
    {error && !showForm && <p className="astro-form-error" role="status">{error}</p>}
    <p className="my-people-disclaimer">{tx(locale,'Данные рождения используются для астрологических расчётов и не являются научной оценкой личности или отношений.','Birth details are used for astrological calculations and are not a scientific assessment of personality or relationships.')}</p>
  </main>;
}
