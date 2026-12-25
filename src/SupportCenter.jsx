import React, { useEffect, useState } from 'react';
import { ArrowLeft, LifeBuoy, Send, RefreshCw, ChevronDown, MessageCircle, Clock3, CheckCircle2 } from 'lucide-react';
import './support-center.css';

const API_BASE = import.meta.env.VITE_API_URL || 'https://lunora-api.onrender.com';
const labels = {
  ru: { title: 'Поддержка LUNORA', intro: 'Расскажи, что произошло. Обращение попадёт в нашу команду поддержки.', subject: 'Тема обращения', subjectPlaceholder: 'Например: проблема с оплатой', message: 'Сообщение', messagePlaceholder: 'Опиши вопрос подробнее…', send: 'Отправить обращение', sending: 'Отправляем…', history: 'Мои обращения', empty: 'Пока нет обращений', refresh: 'Обновить', new: 'Новое', in_progress: 'В работе', answered: 'Есть ответ', closed: 'Закрыто', sent: 'Обращение отправлено', reply: 'Ответ поддержки', you: 'Вы', error: 'Не удалось выполнить запрос', back: 'Назад', min: 'Минимум 10 символов', count: 'символов' },
  en: { title: 'LUNORA Support', intro: 'Tell us what happened. Your request will be sent to our support team.', subject: 'Subject', subjectPlaceholder: 'For example: payment issue', message: 'Message', messagePlaceholder: 'Describe your question…', send: 'Send request', sending: 'Sending…', history: 'My requests', empty: 'No requests yet', refresh: 'Refresh', new: 'New', in_progress: 'In progress', answered: 'Answered', closed: 'Closed', sent: 'Request sent', reply: 'Support reply', you: 'You', error: 'Request failed', back: 'Back', min: 'At least 10 characters', count: 'characters' }
};
const statusIcon = { new: Clock3, in_progress: RefreshCw, answered: CheckCircle2, closed: CheckCircle2 };

export default function SupportCenter({ locale = 'ru', initData, onBack }) {
  const t = labels[locale] || labels.ru;
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [opened, setOpened] = useState(null);
  const [replyDrafts, setReplyDrafts] = useState({});
  const [replySending, setReplySending] = useState('');
  const load = async () => {
    if (!initData) { setLoading(false); setError(t.error); return; }
    setLoading(true); setError('');
    try {
      const response = await fetch(API_BASE + '/api/support/tickets', { headers: { 'X-Telegram-Init-Data': initData } });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || t.error);
      setTickets(data.tickets || []);
    } catch (e) { setError(e.message || t.error); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [initData]);
  const submit = async (event) => {
    event.preventDefault();
    if (subject.trim().length < 3 || message.trim().length < 10 || sending) return;
    setSending(true); setError(''); setSent(false);
    try {
      const response = await fetch(API_BASE + '/api/support/tickets', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ initData, subject: subject.trim(), message: message.trim() })
      });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || t.error);
      setSubject(''); setMessage(''); setSent(true); setOpened(String(data.ticket.id));
      await load();
    } catch (e) { setError(e.message || t.error); }
    finally { setSending(false); }
  };
  const sendReply = async (event, ticket) => {
    event.preventDefault();
    const text = String(replyDrafts[ticket.id] || '').trim();
    if (text.length < 10 || text.length > 3000 || replySending) return;
    setReplySending(String(ticket.id)); setError('');
    try {
      const response = await fetch(API_BASE + '/api/support/tickets/' + ticket.id + '/messages', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ initData, message: text })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) throw new Error(data.error || t.error);
      setReplyDrafts(current => ({ ...current, [ticket.id]: '' }));
      await load();
    } catch (e) { setError(e.message || t.error); }
    finally { setReplySending(''); }
  };
  const statusText = (status) => t[status] || t.new;
  return <main className="content-page profile-settings-page support-center-page">
    <button className="back-link" type="button" onClick={onBack}><ArrowLeft size={16}/> {t.back}</button>
    <div className="support-center-heading"><span><LifeBuoy size={23}/></span><div><p className="eyebrow">LUNORA · CARE</p><h2>{t.title}</h2></div></div>
    <p className="muted intro">{t.intro}</p>
    <form className="support-form" onSubmit={submit}>
      <label htmlFor="support-subject">{t.subject}</label>
      <input id="support-subject" value={subject} onChange={e=>setSubject(e.target.value)} maxLength={100} minLength={3} required placeholder={t.subjectPlaceholder}/>
      <label htmlFor="support-message">{t.message}</label>
      <textarea id="support-message" value={message} onChange={e=>setMessage(e.target.value)} maxLength={3000} minLength={10} required rows={5} placeholder={t.messagePlaceholder}/>
      <small className="support-counter">{message.length}/3000 {t.count}</small>
      {error && <p className="support-error" role="alert">{error}</p>}
      {sent && <p className="support-success" role="status"><CheckCircle2 size={15}/>{t.sent}</p>}
      <button className="primary-btn full support-send" type="submit" disabled={sending || subject.trim().length<3 || message.trim().length<10}><Send size={16}/>{sending ? t.sending : t.send}</button>
    </form>
    <section className="support-history">
      <div className="support-history-heading"><h3>{t.history}</h3><button type="button" onClick={load} disabled={loading}><RefreshCw size={14}/>{t.refresh}</button></div>
      {loading && <p className="support-empty">Загружаем…</p>}
      {!loading && !tickets.length && <p className="support-empty">{t.empty}</p>}
      {tickets.map(ticket => {
        const expanded = opened === String(ticket.id);
        const Icon = statusIcon[ticket.status] || Clock3;
        return <article className={'support-ticket'+(expanded?' expanded':'')} key={ticket.id}>
          <button type="button" className="support-ticket-toggle" onClick={()=>setOpened(expanded?null:String(ticket.id))}>
            <span className="support-ticket-icon"><MessageCircle size={16}/></span>
            <span className="support-ticket-summary"><b>{ticket.subject}</b><small>#{ticket.id} · {new Date(ticket.createdAt).toLocaleDateString(locale==='ru'?'ru-RU':'en-GB')}</small></span>
            <span className={'support-status '+ticket.status}><Icon size={12}/>{statusText(ticket.status)}</span>
            <ChevronDown size={16} className="support-ticket-chevron"/>
          </button>
          {expanded && <div className="support-ticket-thread">
            {(ticket.messages||[]).map((item,index)=><div className={'support-message '+item.senderRole} key={item.id||index}><small>{item.senderRole==='admin'?t.reply:t.you} · {new Date(item.createdAt).toLocaleString(locale==='ru'?'ru-RU':'en-GB')}</small><p>{item.message}</p></div>)}
            {ticket.status !== 'closed' && <form className="support-reply-form" onSubmit={event=>sendReply(event,ticket)}>
              <label htmlFor={'support-reply-'+ticket.id}>{locale==='ru'?'Продолжить диалог':'Continue conversation'}</label>
              <textarea id={'support-reply-'+ticket.id} rows={3} maxLength={3000} minLength={10} value={replyDrafts[ticket.id] || ''} onChange={event=>setReplyDrafts(current=>({...current,[ticket.id]:event.target.value}))} placeholder={locale==='ru'?'Напиши дополнительное сообщение…':'Write a follow-up message…'}/>
              <button className="secondary-btn full" type="submit" disabled={replySending===String(ticket.id)||(replyDrafts[ticket.id]||'').trim().length<10}><Send size={14}/>{replySending===String(ticket.id)?(locale==='ru'?'Отправляем…':'Sending…'):(locale==='ru'?'Отправить сообщение':'Send message')}</button>
            </form>}
          </div>}
        </article>;
      })}
    </section>
  </main>;
}
