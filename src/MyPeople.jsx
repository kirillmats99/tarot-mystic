import React, { useEffect, useState } from 'react';
import { ArrowLeft, Users, Plus, Search, MapPin, Heart, Trash2, Pencil, Sparkles, ShieldCheck, Cloud, CloudOff } from 'lucide-react';
import './my-people.css';

const API_BASE = import.meta.env.VITE_API_URL || 'https://lunora-api.onrender.com';
const STORAGE_KEY = 'lunora-my-people-v1';
const emptyForm = () => ({ id: '', name: '', relation: 'Близкий человек', birthDate: '', birthTime: '', unknownTime: true, cityQuery: '', location: null, locations: [] });
const zodiacForDate = (value) => {
  if (!value) return '';
  const [,m,d] = value.split('-').map(Number);
  if ((m===3&&d>=21)||(m===4&&d<=19)) return 'Овен';
  if ((m===4&&d>=20)||(m===5&&d<=20)) return 'Телец';
  if ((m===5&&d>=21)||(m===6&&d<=20)) return 'Близнецы';
  if ((m===6&&d>=21)||(m===7&&d<=22)) return 'Рак';
  if ((m===7&&d>=23)||(m===8&&d<=22)) return 'Лев';
  if ((m===8&&d>=23)||(m===9&&d<=22)) return 'Дева';
  if ((m===9&&d>=23)||(m===10&&d<=22)) return 'Весы';
  if ((m===10&&d>=23)||(m===11&&d<=21)) return 'Скорпион';
  if ((m===11&&d>=22)||(m===12&&d<=21)) return 'Стрелец';
  if ((m===12&&d>=22)||(m===1&&d<=19)) return 'Козерог';
  if ((m===1&&d>=20)||(m===2&&d<=18)) return 'Водолей';
  return 'Рыбы';
};
const readPeople = () => {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(value) ? value.slice(0, 30) : [];
  } catch { return []; }
};

export default function MyPeople({ onBack, initData = '' }) {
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
        const response = await fetch(API_BASE + '/api/people?' + new URLSearchParams({ initData }));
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
          setError('Не удалось подключиться к облачной копии. Твои данные остались на этом устройстве.');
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
    catch { setError('Не удалось сохранить локальную копию. Возможно, память устройства заполнена.'); }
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
      setError('Изменения сохранены на этом устройстве, но не синхронизированы. Проверь соединение и повтори сохранение.');
      return false;
    } finally { setSaving(false); }
  };
  const findCity = async () => {
    const query = form.cityQuery.trim();
    if (query.length < 2) { setError('Введи название города рождения.'); return; }
    setSearching(true); setError('');
    try {
      const response = await fetch(API_BASE + '/api/astro/geocode', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ initData: initData || window.Telegram?.WebApp?.initData || '', query }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) throw new Error(data.error || 'Поиск города временно недоступен.');
      const locations = Array.isArray(data.locations) ? data.locations : [];
      if (!locations.length) throw new Error('Город не найден. Попробуй добавить страну.');
      update({ locations });
    } catch (e) { setError(e.message || 'Не удалось найти город.'); }
    finally { setSearching(false); }
  };
  const openNew = () => {
    if (!peopleLoaded || saving) return;
    if (people.length >= 30) { setError('Можно сохранить не более 30 профилей. Удали один из существующих, чтобы добавить новый.'); return; }
    setForm(emptyForm()); setError(''); setShowForm(true);
  };
  const edit = (person) => {
    setForm({ ...person, cityQuery: person.location?.displayName || person.location?.name || '', locations: [] });
    setError(''); setShowForm(true);
  };
  const save = async () => {
    setError('');
    if (!form.name.trim()) return setError('Добавь имя человека.');
    if (!form.birthDate) return setError('Укажи дату рождения.');
    const [year, month, day] = form.birthDate.split('-').map(Number);
    const check = new Date(Date.UTC(year, month - 1, day));
    if (year < 1900 || check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day || check.getTime() > Date.now()) return setError('Проверь дату рождения.');
    if (!form.unknownTime && !form.birthTime) return setError('Укажи время рождения или отметь, что оно неизвестно.');
    if (!form.location) return setError('Найди и выбери город рождения.');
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
    if (saving || !window.confirm('Удалить этот профиль из MY PEOPLE?')) return;
    await persistPeople(people.filter(person => person.id !== id));
  };
  const dateLabel = (value) => new Date(value + 'T12:00:00').toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });

  return <main className="content-page my-people-page">
    <button className="back-link" onClick={onBack}><ArrowLeft size={16}/> На главную</button>
    <div className="my-people-heading"><span className="eyebrow">LUNORA · MY PEOPLE</span><h2>Твой круг <span>людей</span></h2><p>Собери профили близких в одном месте: дата, время и город рождения всегда будут под рукой.</p></div>
    {!showForm ? <>
      <section className="my-people-toolbar"><div><Users size={20}/><span><b>{people.length} из 30</b><small>сохранённых профилей</small></span></div><button type="button" onClick={openNew} disabled={!peopleLoaded || saving || people.length >= 30}><Plus size={16}/> Добавить</button></section>
      <div className={'my-people-sync '+(syncStatus==='synced'?'is-synced':'')}>{syncStatus==='synced' ? <Cloud size={15}/> : <CloudOff size={15}/>}<span>{syncStatus==='loading' ? 'Загружаем облачные профили…' : syncStatus==='synced' ? 'Синхронизация включена для твоего Telegram-аккаунта' : 'Локальная копия на этом устройстве'}</span></div>
      {people.length ? <div className="my-people-list">{people.map(person => <article className="my-person-card" key={person.id}>
        <div className="my-person-avatar">{person.name.trim().charAt(0).toUpperCase()}</div><div className="my-person-info"><b>{person.name}</b><small>{person.relation} · {zodiacForDate(person.birthDate)}</small><p>{dateLabel(person.birthDate)}{person.unknownTime ? ' · время неизвестно' : ' · ' + person.birthTime}<br/><span><MapPin size={12}/>{person.location?.displayName || person.location?.name}</span></p></div>
        <div className="my-person-actions"><button type="button" onClick={()=>edit(person)} disabled={saving} aria-label={'Изменить '+person.name}><Pencil size={15}/></button><button type="button" onClick={()=>remove(person.id)} disabled={saving} aria-label={'Удалить '+person.name}><Trash2 size={15}/></button></div>
      </article>)}</div> : <section className="my-people-empty"><div><Heart size={28}/></div><h3>Здесь появятся твои люди</h3><p>Добавь близких, друзей или важных для тебя людей. Если ты вошёл через Telegram, список будет доступен на других устройствах.</p><button type="button" onClick={openNew} disabled={!peopleLoaded || saving}><Plus size={16}/> Добавить первый профиль</button></section>}
    </> : <section className="my-people-form">
      <div className="my-people-form-title"><span className="eyebrow">{form.id ? 'РЕДАКТИРОВАНИЕ' : 'НОВЫЙ ПРОФИЛЬ'}</span><h3>{form.id ? 'Изменить профиль' : 'Добавить человека'}</h3></div>
      <label>Имя<input value={form.name} maxLength={50} placeholder="Например, Анна" onChange={e=>update({name:e.target.value})}/></label>
      <label>Кем приходится<select value={form.relation} onChange={e=>update({relation:e.target.value})}><option>Близкий человек</option><option>Партнёр</option><option>Семья</option><option>Друг</option><option>Коллега</option><option>Другое</option></select></label>
      <label>Дата рождения<input type="date" value={form.birthDate} max={new Date().toISOString().slice(0,10)} onChange={e=>update({birthDate:e.target.value})}/></label>
      <label className="my-people-time-label">Время рождения<input type="time" value={form.birthTime} disabled={form.unknownTime} onChange={e=>update({birthTime:e.target.value})}/></label>
      <label className="my-people-check"><input type="checkbox" checked={form.unknownTime} onChange={e=>update({unknownTime:e.target.checked,birthTime:e.target.checked?'':form.birthTime})}/> Точное время неизвестно</label>
      <div className="my-people-city"><label>Город и страна рождения<input value={form.cityQuery} maxLength={120} placeholder="Например, Амстердам, Нидерланды" onChange={e=>update({cityQuery:e.target.value,location:null,locations:[]})}/></label><button type="button" disabled={searching} onClick={findCity}><Search size={15}/>{searching?'Ищем…':'Найти город'}</button></div>
      {form.locations.length>0&&<div className="my-people-location-results">{form.locations.map((loc,index)=><button type="button" key={loc.displayName+index} onClick={()=>{update({location:loc,locations:[],cityQuery:loc.displayName});setError('');}}><MapPin size={14}/>{loc.displayName}</button>)}</div>}
      {form.location&&<p className="my-people-selected"><MapPin size={14}/> Выбран город: {form.location.displayName}</p>}
      {error&&<p className="astro-form-error" role="alert">{error}</p>}
      <button className="astro-calculate-button" type="button" disabled={saving||searching||!peopleLoaded} onClick={save}><Sparkles size={16}/>{saving?'Сохраняем…':'Сохранить профиль'}</button>
      <button className="my-people-cancel" type="button" onClick={()=>{setShowForm(false);setError('');}}>Отмена</button>
      <p className="my-people-privacy"><ShieldCheck size={14}/> Профили приватны и доступны только в твоём Telegram-аккаунте. Локальная копия остаётся на устройстве для быстрого доступа.</p>
    </section>}
    {error && !showForm && <p className="astro-form-error" role="status">{error}</p>}
    <p className="my-people-disclaimer">Данные рождения используются для астрологических расчётов и не являются научной оценкой личности или отношений.</p>
  </main>;
}
