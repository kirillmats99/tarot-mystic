import React, { useEffect, useState } from 'react';
import { ArrowLeft, RefreshCw, Users, BookOpen, Stars, CreditCard, Gift, Activity, TrendingUp } from 'lucide-react';
import PromoManager from './PromoManager.jsx';
import SupportInbox from './SupportInbox.jsx';

const API_BASE = import.meta.env.VITE_API_URL || 'https://lunora-api.onrender.com';
const card = { background: 'rgba(255,255,255,.045)', border: '1px solid rgba(210,185,225,.13)', borderRadius: 16, padding: 16 };
const muted = { color: '#b8aabd', fontSize: 12 };

export default function AdminPanel({ initData, onBack }) {
  const [channel,setChannel]=useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [broadcast, setBroadcast] = useState(null);
  const [broadcastBusy, setBroadcastBusy] = useState(false);
  const [broadcastError, setBroadcastError] = useState('');
  const loadBroadcast = async () => {
    try {
      const response = await fetch(API_BASE + '/api/admin/broadcast', { headers: { 'X-Telegram-Init-Data': initData } });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Не удалось загрузить аудиторию');
      setBroadcast(result);
    } catch (e) { setBroadcastError(e.message || 'Ошибка загрузки рассылки'); }
  };

  const load = async () => {
    setLoading(true); setError('');
    try {
      const response = await fetch(API_BASE + '/api/admin/analytics', { headers: { 'X-Telegram-Init-Data': initData } });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Не удалось загрузить аналитику');
      setData(result.analytics);
    } catch (e) { setError(e.message || 'Ошибка загрузки'); }
    finally { setLoading(false); }
  };
  useEffect(() => { if (initData) load(); }, [initData]);
  useEffect(() => { if (initData) loadBroadcast(); }, [initData]);
  const o = data?.overview || {};
  const metrics = [
    ['Пользователи', o.total_users, 'сегодня: ' + (o.users_today || 0), Users],
    ['Активные за 7 дней', o.active_7d, 'по последним визитам', Activity],
    ['Все расклады', o.total_readings, 'сегодня: ' + (o.readings_today || 0), BookOpen],
    ['Выручка', (o.stars_revenue || 0) + ' ⭐', 'оплаченные Stars', Stars],
    ['Платежи', o.paid_orders, 'средний чек: ' + (o.average_check || 0) + ' ⭐', CreditCard],
    ['Рефералы', o.invited_users, 'бонусов: ' + (o.referral_rewards || 0), Gift],
  ];
  const maxTrend = Math.max(1, ...(data?.trends || []).map(x => x.stars));
  return <main style={{ padding: '22px 16px 110px', maxWidth: 760, margin: '0 auto', color: '#f5edf7' }}>
    <button className="back-link" onClick={onBack}><ArrowLeft size={16}/> В приложение</button>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, margin: '18px 0' }}>
      <div><p className="eyebrow">LUNORA · CONTROL CENTER</p><h2 style={{ margin: 0 }}>Админ <span>панель</span></h2></div>
      <button className="secondary-btn" onClick={load} disabled={loading} style={{ padding: '10px 12px' }}><RefreshCw size={15}/> Обновить</button>
    </div>
    {loading && !data && <p style={muted}>Загружаем данные из PostgreSQL…</p>}
    {error && <p role="alert" style={{ color: '#ffb2b2' }}>{error}</p>}
    {data && <>
      <section className="universe-tools"><h3>Рекламные каналы</h3>
       <input value={channel} aria-label="Метка канала" placeholder="Например, tarot01" maxLength={48} onChange={e=>setChannel(e.target.value.replace(/[^a-zA-Z0-9_-]/g,''))}/>
       {channel&&<p>https://t.me/LunoraMysticBot?start=ad_{channel}</p>}
       <p>Первый рекламный источник на аккаунт. Учитываются покупки после перехода без повторных продлений.</p>
       {data.channels?.map(x=><details key={x.channel}><summary>{x.channel} · {x.stars} Stars</summary>
        <p>Запуски с меткой · {x.users} / открыли приложение · {x.opens} / сделали расклад · {x.readers} / купили · {x.buyers}</p>
        <p>Конверсия в покупку · {(100*x.buyers/x.users).toFixed(1)}% · Годовые расклады с подарками · {x.annual_buyers} покупателей, {x.annual_stars} Stars</p></details>)}
      </section>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 10 }}>
        {metrics.map(([label, value, note, Icon]) => <section key={label} style={card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: '#d9c0e8' }}><span style={muted}>{label}</span><Icon size={18}/></div>
          <div style={{ fontSize: 25, fontWeight: 650, margin: '9px 0 3px' }}>{value ?? 0}</div><div style={muted}>{note}</div>
        </section>)}
      </div>
      <section style={{ ...card, marginTop: 12 }}>
        <h3 style={{ margin: '0 0 14px' }}><TrendingUp size={17} style={{ verticalAlign: 'middle' }}/> Динамика за 30 дней</h3>
        <div style={{ display: 'grid', gap: 9 }}>
          {data.trends.filter((x,i) => i % 3 === 0 || i === data.trends.length - 1).map(x => <div key={x.day} style={{ display: 'grid', gridTemplateColumns: '74px 1fr 58px', gap: 8, alignItems: 'center' }}>
            <span style={muted}>{new Date(x.day).toLocaleDateString('ru-RU',{day:'2-digit',month:'2-digit'})}</span>
            <div style={{ height: 7, background: 'rgba(255,255,255,.08)', borderRadius: 8, overflow: 'hidden' }}><div style={{ height: '100%', width: (x.stars / maxTrend * 100) + '%', background: 'linear-gradient(90deg,#9870b8,#e2c6ed)', borderRadius: 8 }}/></div>
            <span style={{ ...muted, textAlign: 'right' }}>{x.stars} ⭐</span>
          </div>)}
        </div>
        <p style={muted}>Новые пользователи и расклады доступны в списке ниже; график показывает дневную выручку в Stars.</p>
      </section>
      <section style={{ ...card, marginTop: 12 }}>
        <h3 style={{ margin: '0 0 12px' }}>Продажи по продуктам</h3>
        {data.products.length ? data.products.map(x => <div key={x.productCode} style={{ display: 'flex', justifyContent: 'space-between', padding: '9px 0', borderBottom: '1px solid rgba(255,255,255,.07)' }}><span>{x.productCode}</span><b>{x.orders} · {x.stars} ⭐</b></div>) : <p style={muted}>Оплаченных заказов пока нет.</p>}
      </section>
      <section style={{ ...card, marginTop: 12 }}>
        <h3 style={{ margin: '0 0 12px' }}>Популярные расклады</h3>
        {data.spreads.length ? data.spreads.map(x => <div key={x.spreadId} style={{ display: 'flex', justifyContent: 'space-between', padding: '9px 0', borderBottom: '1px solid rgba(255,255,255,.07)' }}><span>{x.title}</span><b>{x.total}</b></div>) : <p style={muted}>Раскладов пока нет.</p>}
      </section>
      <section style={{ ...card, marginTop: 12 }}>
        <h3 style={{ margin: '0 0 12px' }}>Реферальная программа</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 8 }}>
          <div><b>{data.referrals.invited || 0}</b><div style={muted}>Приглашено</div></div>
          <div><b>{data.referrals.converted || 0}</b><div style={muted}>Купили</div></div>
          <div><b>{data.referrals.rewards || 0}</b><div style={muted}>Бонусы</div></div>
        </div>
      </section>
      <section style={{ ...card, marginTop: 12 }}>
        <h3 style={{ margin: '0 0 8px' }}>MYSTIC PLUS · доступ администратора</h3>
        <p style={muted}>Выдать подписку текущему администратору на 30 дней без списания Stars.</p>
        <button className="secondary-btn" onClick={async () => {
          if (!window.confirm('Выдать этому аккаунту MYSTIC PLUS на 30 дней?')) return;
          try {
            const response = await fetch(API_BASE + '/api/admin/mystic-plus/grant-self', {
              method: 'POST', headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ initData }),
            });
            const result = await response.json();
            if (!response.ok || !result.ok) throw new Error(result.error || 'Не удалось выдать подписку');
            window.alert('MYSTIC PLUS активирован на 30 дней.');
          } catch (e) { window.alert(e.message || 'Ошибка выдачи подписки'); }
        }}>Выдать себе MYSTIC PLUS на 30 дней</button>
      </section>
      <section style={{ ...card, marginTop: 12 }}>
        <h3 style={{ margin: '0 0 8px' }}>Рассылка · Карта дня</h3>
        <p style={muted}>Одноразовое приглашение всем пользователям, которые запускали бота. Сообщение ведёт в LUNORA. Отправка идёт партиями по 50 человек; можно продолжить, если аудитория больше.</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 8, margin: '12px 0' }}>
          <div><b>{broadcast?.audience ?? '—'}</b><div style={muted}>Аудитория</div></div>
          <div><b>{broadcast?.sent ?? 0}</b><div style={muted}>Доставлено</div></div>
          <div><b>{broadcast?.failed ?? 0}</b><div style={muted}>Не доставлено</div></div>
        </div>
        <div style={{ ...muted, marginBottom: 10 }}>Осталось: {broadcast?.remaining ?? '—'}. Недоступные чаты учитываются как ошибки и повторно не отправляются.</div>
        {broadcastError && <p role="alert" style={{ color: '#ffb2b2' }}>{broadcastError}</p>}
        <button className="secondary-btn" disabled={broadcastBusy || !broadcast || broadcast.remaining === 0 || broadcast.audience === 0} onClick={async () => {
          const firstBatch = !broadcast.started;
          const prompt = firstBatch
            ? 'Отправить приглашение к Карте дня всем пользователям LUNORA? Это разовая рассылка.'
            : 'Продолжить рассылку следующей партией из оставшихся пользователей?';
          if (!window.confirm(prompt)) return;
          setBroadcastBusy(true); setBroadcastError('');
          try {
            const response = await fetch(API_BASE + '/api/admin/broadcast/send', {
              method: 'POST', headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ initData, campaignId: broadcast.campaignId, confirm: true }),
            });
            const result = await response.json();
            if (!response.ok || !result.ok) throw new Error(result.error || 'Не удалось отправить рассылку');
            setBroadcast({ ...broadcast, ...result, started: true });
            if (result.remaining > 0) setBroadcastError('Партия отправлена. Нажми «Продолжить рассылку», чтобы отправить следующую.');
          } catch (e) { setBroadcastError(e.message || 'Ошибка рассылки'); }
          finally { setBroadcastBusy(false); }
        }}>{broadcastBusy ? 'Отправляем…' : broadcast?.remaining > 0 && broadcast?.started ? 'Продолжить рассылку' : 'Отправить приглашение всем'}</button>
        <button className="secondary-btn" style={{ marginLeft: 8 }} onClick={loadBroadcast}>Обновить статус</button>
      </section>
      <SupportInbox initData={initData} />
      <PromoManager initData={initData} />
      <section style={{ ...card, marginTop: 12 }}>
        <h3 style={{ margin: '0 0 12px' }}>Последние пользователи</h3>
        {data.users.map(u => <div key={u.id} style={{ padding: '10px 0', borderBottom: '1px solid rgba(255,255,255,.07)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><b>{u.firstName || 'Пользователь'} {u.username ? '@' + u.username : ''}</b><span style={muted}>{u.stars} ⭐</span></div>
          <div style={muted}>ID {u.id} · раскладов: {u.readings} · платежей: {u.orders} · кредитов: {u.credits}</div>
        </div>)}
      </section>
    </>}
    <p style={{ ...muted, marginTop: 18 }}>Данные обновляются по запросу. Выручка указана в Telegram Stars, не в евро.</p>
  </main>;
}

