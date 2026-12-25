import React, { useEffect, useState } from 'react';
import { Plus, RefreshCw, TicketPercent, ToggleLeft, ToggleRight } from 'lucide-react';

const API_BASE = import.meta.env.VITE_API_URL || 'https://lunora-api.onrender.com';
const card = { background: 'rgba(255,255,255,.045)', border: '1px solid rgba(210,185,225,.13)', borderRadius: 16, padding: 16 };
const muted = { color: '#b8aabd', fontSize: 12 };

export default function PromoManager({ initData }) {
  const [promos, setPromos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [form, setForm] = useState({ code: '', type: 'discount', value: 20, maxUses: '', perUserLimit: 1, newUsersOnly: false, expiresAt: '' });
  const load = async () => {
    setLoading(true); setError('');
    try {
      const response = await fetch(API_BASE + '/api/admin/promos', { headers: { 'X-Telegram-Init-Data': initData } });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || 'Не удалось загрузить промокоды.');
      setPromos(data.promos || []);
    } catch (e) { setError(e.message || 'Ошибка загрузки.'); }
    finally { setLoading(false); }
  };
  useEffect(() => { if (initData) load(); }, [initData]);
  const create = async (event) => {
    event.preventDefault(); setSaving(true); setError(''); setNotice('');
    try {
      const response = await fetch(API_BASE + '/api/admin/promos', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ initData, ...form }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || 'Не удалось создать промокод.');
      setPromos(data.promos || []);
      setForm({ code: '', type: 'discount', value: 20, maxUses: '', perUserLimit: 1, newUsersOnly: false, expiresAt: '' });
      setNotice('Промокод создан.');
    } catch (e) { setError(e.message || 'Ошибка создания.'); }
    finally { setSaving(false); }
  };
  const toggle = async (promo) => {
    setError(''); setNotice('');
    try {
      const response = await fetch(API_BASE + '/api/admin/promos/' + promo.id, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ initData, active: !promo.isActive }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || 'Не удалось изменить статус.');
      setPromos(data.promos || []);
    } catch (e) { setError(e.message || 'Ошибка изменения.'); }
  };
  const field = { width: '100%', boxSizing: 'border-box', borderRadius: 10, padding: '11px 12px', color: '#f5edf7', background: 'rgba(255,255,255,.06)', border: '1px solid rgba(210,185,225,.18)', marginTop: 6 };
  return <section style={{ ...card, marginTop: 12 }}>
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
      <h3 style={{ margin: 0 }}><TicketPercent size={17} style={{ verticalAlign: 'middle' }}/> Промокоды</h3>
      <button className="secondary-btn" onClick={load} disabled={loading} style={{ padding: '8px 10px' }}><RefreshCw size={14}/></button>
    </div>
    <p style={muted}>Создавай скидки и бесплатные расклады, отслеживай активации и отключай кампании.</p>
    <form onSubmit={create} style={{ display: 'grid', gap: 10 }}>
      <label style={muted}>Код промокода<input style={field} value={form.code} maxLength={32} placeholder="LUNORA20" onChange={e=>setForm(x=>({...x,code:e.target.value.toUpperCase().replace(/\s/g,'')}))} required /></label>
      <label style={muted}>Тип награды<select style={field} value={form.type} onChange={e=>setForm(x=>({...x,type:e.target.value,value:e.target.value==='discount'?20:1}))}><option value="discount">Скидка на расклад</option><option value="free_reading">Бесплатные расклады</option></select></label>
      <label style={muted}>{form.type==='discount'?'Размер скидки (%)':'Количество бесплатных раскладов'}<input style={field} type="number" min="1" max={form.type==='discount'?90:10} value={form.value} onChange={e=>setForm(x=>({...x,value:e.target.value}))} required /></label>
      <label style={muted}>Общий лимит активаций (пусто — без лимита)<input style={field} type="number" min="1" value={form.maxUses} onChange={e=>setForm(x=>({...x,maxUses:e.target.value}))} placeholder="Например, 100" /></label>
      <label style={muted}>Активаций на одного пользователя<input style={field} type="number" min="1" max="10" value={form.perUserLimit} onChange={e=>setForm(x=>({...x,perUserLimit:e.target.value}))} required /></label>
      <label style={{ ...muted, display: 'flex', alignItems: 'center', gap: 8 }}><input type="checkbox" checked={form.newUsersOnly} onChange={e=>setForm(x=>({...x,newUsersOnly:e.target.checked}))}/> Только для новых пользователей</label>
      <label style={muted}>Действует до (необязательно)<input style={field} type="datetime-local" value={form.expiresAt} onChange={e=>setForm(x=>({...x,expiresAt:e.target.value}))}/></label>
      <button className="primary-btn full" type="submit" disabled={saving}><Plus size={16}/>{saving?'Создаём…':'Создать промокод'}</button>
    </form>
    {error && <p role="alert" style={{ color: '#ffb2b2' }}>{error}</p>}
    {notice && <p style={{ color: '#b8e4c5' }}>{notice}</p>}
    <div style={{ display: 'grid', gap: 8, marginTop: 16 }}>
      {promos.map(p=><div key={p.id} style={{ borderTop: '1px solid rgba(255,255,255,.08)', paddingTop: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <div><b style={{ letterSpacing: 1 }}>{p.code}</b><div style={muted}>{p.type==='discount'?'Скидка '+p.value+'%':p.value+' бесплатных раскладов'} · использован {p.usedCount}{p.maxUses?' / '+p.maxUses:''}</div></div>
          <button className="secondary-btn" onClick={()=>toggle(p)} style={{ padding: '8px 10px' }} aria-label={p.isActive?'Отключить':'Включить'}>{p.isActive?<ToggleRight size={19}/>:<ToggleLeft size={19}/>}</button>
        </div>
        <div style={muted}>{p.newUsersOnly?'Только новые · ':''}{p.expiresAt?'до '+new Date(p.expiresAt).toLocaleString('ru-RU'):'Без срока окончания'} · {p.isActive?'Активен':'Отключён'}</div>
      </div>)}
      {!loading && promos.length===0 && <p style={muted}>Промокодов пока нет.</p>}
    </div>
  </section>;
}
