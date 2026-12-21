import React, { useEffect, useState } from 'react';
import { ArrowLeft, UserRound, CalendarDays, Bell, ShieldCheck, Stars, Save, CheckCircle2 } from 'lucide-react';
import './profile-settings.css';
import { SUPPORTED_LOCALES, translate } from './i18n.js';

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

export default function ProfileSettings({ locale = 'ru', onLocaleChange, profile, telegramUser, authStatus, creditBalance = 0, subscription, reminder, reminderSaving = false, onReminderToggle, onReminderTimeChange, onSave, onCancelSubscription, onBack }) {\n  const t = (key) => translate(locale, key);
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
    if (!cleanName || cleanName.length > 40 || /[<>]/.test(cleanName)) { setError(t('nameError')); return; }
    if (!birthDate) { setError(t('birthError')); return; }
    if (typeof onSave !== 'function') return;
    setSaving(true); setError(''); setSaved(false);
    try { await onSave(cleanName, birthDate); setSaved(true); }
    catch (saveError) { setError(saveError.message || t('saveError')); }
    finally { setSaving(false); }
  };
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const reminderTimes = [...new Set([reminder?.time || '09:00', '07:00','08:00','09:00','10:00','12:00','18:00','19:00','20:00','21:00','22:00'])].sort();
  return <main className="content-page profile-settings-page">
    <button className="back-link" type="button" onClick={onBack}><ArrowLeft size={16}/> {t('back')}</button>
    <p className="eyebrow">{t('settingsEyebrow')}</p>
    <h2>{t('profileTitle')}</h2>
    <p className="muted intro">{t('intro')}</p>

    <section className="profile-settings-panel profile-settings-language"><div className="profile-settings-section-title"><b>{t('language')}</b></div><select aria-label={t('language')} value={locale} onChange={(event) => onLocaleChange?.(event.target.value)}>{SUPPORTED_LOCALES.map((item) => <option key={item.code} value={item.code}>{item.nativeLabel}</option>)}</select></section>\n\n    <section className="profile-settings-account">
      <div className="profile-settings-avatar"><UserRound size={25}/></div>
      <div><b>{profile?.name || telegramUser?.first_name || t('profileFallback')}</b><small>{authStatus === 'authenticated' ? t('authConnected') : t('authWaiting')}</small></div>
      <span className="profile-settings-status"><ShieldCheck size={16}/></span>
    </section>

    <form className="profile-settings-form" onSubmit={submit}>
      <div className="profile-settings-section-title"><UserRound size={16}/><b>{t('personal')}</b></div>
      <label htmlFor="settings-profile-name">{t('nameLabel')}</label>
      <input id="settings-profile-name" value={name} onChange={(event) => { setName(event.target.value); setSaved(false); setError(''); }} maxLength={40} autoComplete="given-name" placeholder={t('namePlaceholder')}/>
      <label htmlFor="settings-profile-birth" >{t('birthLabel')}</label>
      <div className="profile-settings-date"><CalendarDays size={16}/><input id="settings-profile-birth" value={birthDateText} onChange={(event) => handleBirthDate(event.target.value)} inputMode="numeric" autoComplete="bday" maxLength={10} placeholder={t('birthPlaceholder')}/></div>
      {profile?.zodiacSign && <div className="profile-settings-zodiac"><span>{t('zodiac')}</span><b>{profile.zodiacSign}</b></div>}
      {error && <p className="profile-settings-error" role="alert">{error}</p>}
      {saved && <p className="profile-settings-success" role="status"><CheckCircle2 size={15}/> {t('saved')}</p>}
      <button className="primary-btn full profile-settings-save" type="submit" disabled={saving || authStatus !== 'authenticated'}><Save size={16}/>{saving ? t('saving') : t('save')}</button>
      {authStatus !== 'authenticated' && <small className="profile-settings-hint">{t('authHint')}</small>}
    </form>

    <section className="profile-settings-panel">
      <div className="profile-settings-section-title"><Bell size={16}/><b>{t('reminderTitle')}</b></div>
      <p>{t('reminderDescription')}</p>
      <div className="profile-settings-reminder-row">
        <label htmlFor="settings-reminder-time" >{t('time')}</label>
        <select id="settings-reminder-time" value={reminder?.time || '09:00'} disabled={reminderSaving} onChange={(event) => onReminderTimeChange?.(event.target.value)}>
          {reminderTimes.map((time) => <option key={time} value={time}>{time}</option>)}
        </select>
      </div>
      <button className={'profile-settings-toggle'+(reminder?.enabled?' enabled':'')} type="button" aria-pressed={Boolean(reminder?.enabled)} aria-label={t('reminderAria')} disabled={reminderSaving || !onReminderToggle} onClick={() => onReminderToggle?.(!reminder?.enabled)}>
        <span><b>{reminder?.enabled ? t('reminderOn') : t('reminderOff')}</b><small>{reminderSaving ? t('reminderSaving') : reminder?.enabled ? t('reminderCanOff') : t('reminderEnable')}</small></span>
        <span className="profile-settings-switch" aria-hidden="true"><i/></span>
      </button>
      <small className="profile-settings-timezone">{t('timezone')}: {timezone}</small>
    </section>

    <section className="profile-settings-panel profile-settings-balance">
      <div className="profile-settings-section-title"><Stars size={16}/><b>{t('balanceTitle')}</b></div>
      <div className="profile-settings-stat-row"><span>{t('credits')}</span><b>{creditBalance}</b></div>
      <div className="profile-settings-stat-row"><span>MYSTIC PLUS</span><b>{subscription?.active ? t('active') : t('inactive')}</b></div>
      {subscription?.active && subscription.expiresAt && <small>{t('subscriptionUntil')} ({new Date(subscription.expiresAt).toLocaleDateString(locale)})</small>}
      {subscription?.active && subscription.autoRenew && <div className="profile-settings-cancel">
        <p>{t('autoRenewInfo')}</p>
        {!confirmCancel ? <button type="button" onClick={() => { setConfirmCancel(true); setCancelError(''); }}>{t('cancelRenew')}</button> : <div className="profile-settings-cancel-confirm">
          <b>{t('cancelQuestion')}</b>
          <div><button type="button" disabled={cancelSaving} onClick={() => setConfirmCancel(false)} >{t('keep')}</button><button type="button" className="danger" disabled={cancelSaving} onClick={async () => { if (!onCancelSubscription || cancelSaving) return; setCancelSaving(true); setCancelError(''); try { await onCancelSubscription(); setConfirmCancel(false); } catch (error) { setCancelError(error.message || t('cancelError')); } finally { setCancelSaving(false); } }}>{cancelSaving ? t('cancelling') : t('confirmCancel')}</button></div>
          {cancelError && <small role="alert">{cancelError}</small>}
        </div>}
      </div>}
      {subscription?.active && subscription.autoRenew === false && <div className="profile-settings-cancelled"><b><CheckCircle2 size={14}/> {t('cancelled')}</b><span>{t('subscriptionUntil')}</span></div>}
    </section>

    <section className="profile-settings-privacy">
      <div className="profile-settings-section-title"><ShieldCheck size={16}/><b>{t('privacyTitle')}</b></div>
      <ul>
        <li>{t('privacy1')}</li>
        <li>{t('privacy2')}</li>
        <li>{t('privacy3')}</li>
      </ul>
      <p>{t('disclaimer')}</p>
    </section>
  </main>;
}
