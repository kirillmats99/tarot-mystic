import React, { useEffect, useState } from 'react';
import { ArrowLeft, UserRound, CalendarDays, Bell, ShieldCheck, Stars, Save, CheckCircle2 } from 'lucide-react';
import './profile-settings.css';

function formatBirthDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value || '') ? value.split('-').reverse().join('.') : '';
}
function parseBirthDate(value) {
  const digits = String(value || '').replace(/\D/g, '').slice(0, 8);
  if (digits.length !== 8) return '';
  const day = Number(digits.slice(0, 2));
  const month = Number(digits.slice(2, 4));
  const year = Number(digits.slice(4, 8));
  const date = new Date(Date.UTC(year, month - 1, day));
  const iso = year + '-' + String(month).padStart(2, '0') + '-' + String(day).padStart(2, '0');
  if (year < 1900 || date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day || iso >= new Date().toISOString().slice(0, 10)) return '';
  return iso;
}

export default function ProfileSettings({ profile, telegramUser, authStatus, creditBalance = 0, subscription, reminder, reminderSaving = false, onReminderToggle, onReminderTimeChange, onSave, onCancelSubscription, onBack }) {
  const [name, setName] = useState(profile?.name || '');
  const [birthDateText, setBirthDateText] = useState(formatBirthDate(profile?.birthDate));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelSaving, setCancelSaving] = useState(false);
  const [cancelError, setCancelError] = useState('');
  useEffect(() => {
    setName(profile?.name || '');
    setBirthDateText(formatBirthDate(profile?.birthDate));
  }, [profile?.name, profile?.birthDate]);
  const handleBirthDate = (value) => {
    const digits = value.replace(/\D/g, '').slice(0, 8);
    const formatted = digits.length > 4 ? digits.slice(0, 2)+'.'+digits.slice(2,4)+'.'+digits.slice(4)
      : digits.length > 2 ? digits.slice(0,2)+'.'+digits.slice(2) : digits;
    setBirthDateText(formatted);
    setSaved(false);
    setError('');
  };
  const submit = async (event) => {
    event.preventDefault();
    const cleanName = name.trim();
    const birthDate = parseBirthDate(birthDateText);
    if (!cleanName || cleanName.length > 40 || /[<>]/.test(cleanName)) { setError('Имя должно содержать от 1 до 40 символов.'); return; }
    if (!birthDate) { setError('Проверь дату рождения в формате ДД.ММ.ГГГГ.'); return; }
    if (typeof onSave !== 'function') return;
    setSaving(true); setError(''); setSaved(false);
    try { await onSave(cleanName, birthDate); setSaved(true); }
    catch (saveError) { setError(saveError.message || 'Не удалось сохранить профиль. Попробуй ещё раз.'); }
    finally { setSaving(false); }
  };
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const reminderTimes = [...new Set([reminder?.time || '09:00', '07:00','08:00','09:00','10:00','12:00','18:00','19:00','20:00','21:00','22:00'])].sort();
  return <main className="content-page profile-settings-page">
    <button className="back-link" type="button" onClick={onBack}><ArrowLeft size={16}/> Назад</button>
    <p className="eyebrow">LUNORA · ЛИЧНЫЕ НАСТРОЙКИ</p>
    <h2>Мой <span>профиль</span></h2>
    <p className="muted intro">Управляй личными данными и ежедневными напоминаниями в одном месте.</p>

    <section className="profile-settings-account">
      <div className="profile-settings-avatar"><UserRound size={25}/></div>
      <div><b>{profile?.name || telegramUser?.first_name || 'Твой профиль'}</b><small>{authStatus === 'authenticated' ? 'Подключён Telegram-аккаунт' : 'Ожидает подключения Telegram'}</small></div>
      <span className="profile-settings-status"><ShieldCheck size={16}/></span>
    </section>

    <form className="profile-settings-form" onSubmit={submit}>
      <div className="profile-settings-section-title"><UserRound size={16}/><b>Личные данные</b></div>
      <label htmlFor="settings-profile-name">Как к тебе обращаться</label>
      <input id="settings-profile-name" value={name} onChange={(event) => { setName(event.target.value); setSaved(false); setError(''); }} maxLength={40} autoComplete="given-name" placeholder="Твоё имя"/>
      <label htmlFor="settings-profile-birth">Дата рождения</label>
      <div className="profile-settings-date"><CalendarDays size={16}/><input id="settings-profile-birth" value={birthDateText} onChange={(event) => handleBirthDate(event.target.value)} inputMode="numeric" autoComplete="bday" maxLength={10} placeholder="ДД.ММ.ГГГГ"/></div>
      {profile?.zodiacSign && <div className="profile-settings-zodiac"><span>ТВОЙ СОЛНЕЧНЫЙ ЗНАК</span><b>{profile.zodiacSign}</b></div>}
      {error && <p className="profile-settings-error" role="alert">{error}</p>}
      {saved && <p className="profile-settings-success" role="status"><CheckCircle2 size={15}/> Изменения сохранены.</p>}
      <button className="primary-btn full profile-settings-save" type="submit" disabled={saving || authStatus !== 'authenticated'}><Save size={16}/>{saving ? 'Сохраняем…' : 'Сохранить профиль'}</button>
      {authStatus !== 'authenticated' && <small className="profile-settings-hint">Открой Mini App через Telegram, чтобы изменить профиль.</small>}
    </form>

    <section className="profile-settings-panel">
      <div className="profile-settings-section-title"><Bell size={16}/><b>Ежедневное напоминание</b></div>
      <p>Получай одно сообщение от LUNORA в выбранное время. Часовой пояс определяется настройками устройства.</p>
      <div className="profile-settings-reminder-row">
        <label htmlFor="settings-reminder-time">Время</label>
        <select id="settings-reminder-time" value={reminder?.time || '09:00'} disabled={reminderSaving} onChange={(event) => onReminderTimeChange?.(event.target.value)}>
          {reminderTimes.map((time) => <option key={time} value={time}>{time}</option>)}
        </select>
      </div>
      <button className={'profile-settings-toggle'+(reminder?.enabled?' enabled':'')} type="button" aria-pressed={Boolean(reminder?.enabled)} aria-label="Включить или выключить ежедневное напоминание" disabled={reminderSaving || !onReminderToggle} onClick={() => onReminderToggle?.(!reminder?.enabled)}>
        <span><b>{reminder?.enabled ? 'Напоминание включено' : 'Напоминание выключено'}</b><small>{reminderSaving ? 'Сохраняем настройки…' : reminder?.enabled ? 'Можно отключить в любой момент' : 'Включи, чтобы получать сообщение каждый день'}</small></span>
        <span className="profile-settings-switch" aria-hidden="true"><i/></span>
      </button>
      <small className="profile-settings-timezone">Часовой пояс устройства: {timezone}</small>
    </section>

    <section className="profile-settings-panel profile-settings-balance">
      <div className="profile-settings-section-title"><Stars size={16}/><b>Мои возможности</b></div>
      <div className="profile-settings-stat-row"><span>Баланс раскладов</span><b>{creditBalance}</b></div>
      <div className="profile-settings-stat-row"><span>MYSTIC PLUS</span><b>{subscription?.active ? 'Активна' : 'Не подключена'}</b></div>
      {subscription?.active && subscription.expiresAt && <small>Доступ до {new Date(subscription.expiresAt).toLocaleDateString('ru-RU')}</small>}
      {subscription?.active && subscription.autoRenew && <div className="profile-settings-cancel">
        <p>Подписка продлевается автоматически. Если отключить продление, доступ останется до конца уже оплаченного периода — новых списаний не будет.</p>
        {!confirmCancel ? <button type="button" onClick={() => { setConfirmCancel(true); setCancelError(''); }}>Отключить автопродление</button> : <div className="profile-settings-cancel-confirm">
          <b>Точно отключить автопродление?</b>
          <div><button type="button" disabled={cancelSaving} onClick={() => setConfirmCancel(false)}>Оставить</button><button type="button" className="danger" disabled={cancelSaving} onClick={async () => { if (!onCancelSubscription || cancelSaving) return; setCancelSaving(true); setCancelError(''); try { await onCancelSubscription(); setConfirmCancel(false); } catch (error) { setCancelError(error.message || 'Не удалось отключить автопродление.'); } finally { setCancelSaving(false); } }}>{cancelSaving ? 'Отключаем…' : 'Да, отключить'}</button></div>
          {cancelError && <small role="alert">{cancelError}</small>}
        </div>}
      </div>}
      {subscription?.active && subscription.autoRenew === false && <div className="profile-settings-cancelled"><b><CheckCircle2 size={14}/> Автопродление отключено</b><span>Подписка продолжает действовать до {subscription.expiresAt ? new Date(subscription.expiresAt).toLocaleDateString('ru-RU') : 'конца оплаченного периода'}. Новых списаний не будет.</span></div>}
    </section>

    <section className="profile-settings-privacy">
      <div className="profile-settings-section-title"><ShieldCheck size={16}/><b>Твои данные и приватность</b></div>
      <ul>
        <li>Имя и дата рождения используются для персонализации и хранятся в профиле LUNORA.</li>
        <li>История раскладов и избранное привязаны к твоему Telegram-аккаунту.</li>
        <li>Профили MY PEOPLE синхронизируются с аккаунтом; записи настроения остаются на устройстве.</li>
      </ul>
      <p>Таро и астрология в LUNORA — символические инструменты для размышления, а не гарантированные предсказания или замена профессиональной консультации.</p>
    </section>
  </main>;
}
