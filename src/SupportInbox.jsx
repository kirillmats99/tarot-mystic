import React, { useEffect, useState } from 'react';
import { LifeBuoy, RefreshCw, Send, ChevronDown, UserRound, MessageCircle, Clock3, CheckCircle2 } from 'lucide-react';

const API_BASE = import.meta.env.VITE_API_URL || 'https://lunora-api.onrender.com';
const statuses = [
  { value: 'new', label: 'Новое' },
  { value: 'in_progress', label: 'В работе' },
  { value: 'answered', label: 'Отвечено' },
  { value: 'closed', label: 'Закрыто' },
];
const statusIcon = { new: Clock3, in_progress: RefreshCw, answered: CheckCircle2, closed: CheckCircle2 };
const card = { background: 'rgba(255,255,255,.035)', border: '1px solid rgba(210,185,225,.12)', borderRadius: 13, padding: 12 };

export default function SupportInbox({ initData }) {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [opened, setOpened] = useState(null);
  const [reply, setReply] = useState('');
  const [status, setStatus] = useState('in_progress');
  const [saving, setSaving] = useState(false);
  const load = async () => {
    setLoading(true); setError('');
    try {
      const response = await fetch(API_BASE + '/api/admin/support', { headers: { 'X-Telegram-Init-Data': initData } });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || 'Не удалось загрузить обращения');
      setTickets(data.tickets || []);
    } catch (e) { setError(e.message || 'Ошибка загрузки'); }
    finally { setLoading(false); }
  };
  useEffect(() => {
    if (!initData) return undefined;
    load();
    const timer = window.setInterval(() => load(), 30000);
    return () => window.clearInterval(timer);
  }, [initData]);
  const openTicket = (ticket) => {
    const next = opened === String(ticket.id) ? null : String(ticket.id);
    setOpened(next); setReply('');
    setStatus(ticket.status === 'new' ? 'in_progress' : ticket.status);
  };
  const submit = async (event, ticket) => {
    event.preventDefault();
    if (saving || (reply.trim() && reply.trim().length < 10)) return;
    setSaving(true); setError('');
    try {
      const response = await fetch(API_BASE + '/api/admin/support/' + ticket.id, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ initData, status, reply: reply.trim() })
      });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || 'Не удалось сохранить ответ');
      setReply('');
      await load();
      setOpened(String(ticket.id));
    } catch (e) { setError(e.message || 'Ошибка сохранения'); }
    finally { setSaving(false); }
  };
  const newCount = tickets.filter(ticket => ticket.status === 'new').length;
  return <section style={{ ...card, marginTop: 12 }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 12 }}>
      <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 7 }}><LifeBuoy size={17}/> Поддержка {newCount > 0 && <span style={{ padding: '3px 7px', borderRadius: 20, background: 'rgba(216,183,124,.14)', color: '#edc58b', fontSize: 10 }}>{newCount} новых</span>}</h3>
      <button className="secondary-btn" onClick={load} disabled={loading} style={{ padding: '8px 10px' }}><RefreshCw size={13}/> Обновить</button>
    </div>
    {loading && !tickets.length && <p style={{ color: '#b8aabd', fontSize: 12 }}>Загружаем обращения…</p>}
    {error && <p role="alert" style={{ color: '#ffb2b2', fontSize: 11 }}>{error}</p>}
    {!loading && !tickets.length && <p style={{ color: '#b8aabd', fontSize: 12 }}>Обращений пока нет.</p>}
    <div style={{ display: 'grid', gap: 9 }}>
      {tickets.map(ticket => {
        const expanded = opened === String(ticket.id);
        const Icon = statusIcon[ticket.status] || Clock3;
        return <article key={ticket.id} style={{ border: '1px solid rgba(210,185,225,.12)', borderRadius: 12, overflow: 'hidden', background: 'rgba(0,0,0,.12)' }}>
          <button type="button" onClick={() => openTicket(ticket)} style={{ display: 'flex', alignItems: 'center', gap: 9, width: '100%', padding: 11, border: 0, background: 'transparent', color: '#f5edf7', textAlign: 'left' }}>
            <span style={{ display: 'grid', placeItems: 'center', width: 32, height: 32, borderRadius: 10, background: 'rgba(210,185,225,.09)', color: '#d9c0e8' }}><MessageCircle size={16}/></span>
            <span style={{ display: 'grid', gap: 4, flex: 1, minWidth: 0 }}><b style={{ fontSize: 12, overflowWrap: 'anywhere' }}>#{ticket.id} · {ticket.subject}</b><small style={{ color: '#b8aabd', fontSize: 10 }}><UserRound size={11} style={{ verticalAlign: 'middle' }}/> {ticket.userName || 'Пользователь'} {ticket.username ? '@'+ticket.username : ''} · ID {ticket.telegramUserId}</small><small style={{ color: '#91849b', fontSize: 9 }}>{new Date(ticket.updatedAt).toLocaleString('ru-RU')}</small></span>
            <span style={{ display: 'grid', justifyItems: 'end', gap: 4, color: ticket.status === 'new' ? '#edc58b' : '#b8aabd', fontSize: 9 }}><Icon size={13}/>{statuses.find(x=>x.value===ticket.status)?.label || ticket.status}</span>
            <ChevronDown size={15} style={{ flex: 'none', transform: expanded ? 'rotate(180deg)' : 'none' }}/>
          </button>
          {expanded && <div style={{ padding: '0 11px 12px', display: 'grid', gap: 9 }}>
            {(ticket.messages||[]).map((item,index)=><div key={item.id||index} style={{ padding: 10, borderRadius: 10, background: item.senderRole==='admin'?'rgba(216,183,124,.07)':'rgba(255,255,255,.035)', border: '1px solid rgba(210,185,225,.09)' }}>
              <small style={{ color: '#b8aabd', fontSize: 9 }}>{item.senderRole==='admin'?'Ответ поддержки':'Сообщение пользователя'} · {new Date(item.createdAt).toLocaleString('ru-RU')}</small>
              <p style={{ margin: '6px 0 0', color: '#f0eaf2', fontSize: 11, lineHeight: 1.65, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{item.message}</p>
            </div>)}
            <form onSubmit={event=>submit(event,ticket)} style={{ display: 'grid', gap: 8 }}>
              <label style={{ color: '#d9c0e8', fontSize: 10 }}>Статус обращения</label>
              <select value={status} onChange={event=>setStatus(event.target.value)} style={{ minHeight: 39, padding: '0 10px', borderRadius: 9, border: '1px solid rgba(210,185,225,.18)', background: '#211a29', color: '#f5edf7' }}>{statuses.map(item=><option key={item.value} value={item.value}>{item.label}</option>)}</select>
              <label style={{ color: '#d9c0e8', fontSize: 10 }}>Ответ пользователю</label>
              <textarea value={reply} onChange={event=>setReply(event.target.value)} rows={3} maxLength={3000} placeholder="Напиши ответ… (необязательно, если меняешь только статус)" style={{ width: '100%', boxSizing: 'border-box', padding: 10, borderRadius: 9, border: '1px solid rgba(210,185,225,.18)', background: 'rgba(0,0,0,.18)', color: '#f5edf7', font: 'inherit', fontSize: 11, resize: 'vertical' }}/>
              <button type="submit" className="primary-btn full" disabled={saving || (reply.trim().length>0 && reply.trim().length<10)}><Send size={14}/>{saving?'Сохраняем…':'Сохранить ответ и статус'}</button>
            </form>
          </div>}
        </article>;
      })}
    </div>
  </section>;
}
