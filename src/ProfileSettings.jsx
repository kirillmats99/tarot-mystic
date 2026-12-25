import {accountKey} from './accountCache.js';
import React, { useEffect, useState } from 'react';
import { ArrowLeft, UserRound, CalendarDays, Bell, ShieldCheck, Stars, Save, CheckCircle2, LifeBuoy } from 'lucide-react';
import SupportCenter from './SupportCenter.jsx';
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

export default function ProfileSettings({ readings, locale = 'ru', onLocaleChange, profile, telegramUser, authStatus, creditBalance = 0, subscription, reminder, reminderSaving = false, onReminderToggle, onReminderTimeChange, onSave, onCancelSubscription, onBack, initData }) {
  const t = (key) => translate(locale, key);
  const [name, setName] = useState(profile?.name || '');
  const [birthDateText, setBirthDateText] = useState(formatBirthDate(profile?.birthDate));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelSaving, setCancelSaving] = useState(false);
  const [cancelError, setCancelError] = useState('');
  const [showAgreement, setShowAgreement] = useState(false);
  const [showSupport, setShowSupport] = useState(false);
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
  if (showSupport) return <SupportCenter locale={locale} initData={initData} onBack={() => setShowSupport(false)} />;
  if (showAgreement) return <main className="content-page profile-settings-page profile-agreement-page">
    <button className="back-link" type="button" onClick={() => setShowAgreement(false)}><ArrowLeft size={16}/> {t('back')}</button>
    <p className="eyebrow">LUNORA · LEGAL</p>
    <h2>{locale === 'ru' ? 'Пользовательское соглашение' : 'User Agreement'}</h2>
    <p className="profile-agreement-updated">{locale === 'ru' ? 'Редакция от 22 декабря 2026 года' : 'Last updated: December 22, 2026'}</p>
    {locale === 'ru' ? <>
      <section className="profile-agreement-section"><h3>1. Общие положения</h3><p>Настоящее соглашение регулирует использование Telegram-бота LUNORA и связанного с ним мини-приложения (далее — «Сервис»). Используя Сервис, вы подтверждаете, что ознакомились с условиями и принимаете их. Если вы не согласны с условиями, прекратите использование Сервиса.</p><p>LUNORA предоставляет цифровые информационно-развлекательные материалы: расклады и справочные материалы Таро, астрологические описания, гороскопы, обучающие материалы и персональные инструменты.</p></section>
      <section className="profile-agreement-section"><h3>2. Условия использования</h3><p>Вы обязуетесь использовать Сервис законно, не нарушать права других лиц, не пытаться обходить ограничения доступа, вмешиваться в работу Сервиса, получать несанкционированный доступ к данным или распространять вредоносный код.</p><p>Вы отвечаете за сохранность доступа к своему аккаунту Telegram и за действия, совершённые с его использованием.</p></section>
      <section className="profile-agreement-section"><h3>3. Аккаунт и персональные настройки</h3><p>Для отдельных функций Сервис может использовать данные Telegram-профиля, а также сведения, которые вы добровольно указываете, например имя и дату рождения. Эти данные используются для работы функций и персонализации. Подробности обработки данных должны быть изложены в отдельной Политике конфиденциальности.</p><p>Вы обязуетесь предоставлять корректные сведения и обновлять их при необходимости.</p></section>
      <section className="profile-agreement-section"><h3>4. Платные функции и Telegram Stars</h3><p>Часть функций и цифровых материалов может предоставляться за плату. Стоимость и состав покупки отображаются до подтверждения оплаты. Оплата внутри Telegram может осуществляться с использованием Telegram Stars и регулируется также правилами и условиями Telegram.</p><p>Цифровой доступ предоставляется после подтверждения платежа. Не подтверждайте покупку, если не согласны с указанной ценой или составом услуги. По вопросам платежа и доступа обратитесь в поддержку через Telegram-бот LUNORA.</p></section>
      <section className="profile-agreement-section"><h3>5. Подписка MYSTIC PLUS</h3><p>Подписка открывает перечисленные в приложении функции на оплаченный период. Если для подписки включено автоматическое продление, последующие списания выполняются в соответствии с условиями платёжной платформы и отображаемыми при покупке параметрами.</p><p>Отключить автоматическое продление можно в профиле, если такая настройка доступна. Отключение продления прекращает будущие списания, но само по себе не отменяет уже оплаченный период.</p></section>
      <section className="profile-agreement-section"><h3>6. Промокоды, бонусы и акции</h3><p>Промокоды, бонусные балансы, бесплатные попытки и акции действуют на условиях, указанных в приложении. Для них могут устанавливаться сроки действия, ограничения по количеству использований и категории пользователей. Если прямо не указано иное, бонусы не являются денежными средствами и не подлежат обмену на деньги.</p><p>LUNORA вправе приостановить использование бонуса при обнаружении технической ошибки, злоупотребления или попытки обойти условия акции.</p></section>
      <section className="profile-agreement-section"><h3>7. Информационный характер материалов</h3><p>Таро, астрология, гороскопы и другие материалы LUNORA предназначены исключительно для развлечения, саморефлексии и общего ознакомления. Они не являются гарантированными предсказаниями, медицинской, психологической, юридической или финансовой консультацией.</p><p>Не принимайте важные решения о здоровье, безопасности, отношениях, праве или финансах исключительно на основании материалов Сервиса. Вы самостоятельно оцениваете информацию и отвечаете за свои решения.</p></section>
      <section className="profile-agreement-section"><h3>8. Интеллектуальная собственность</h3><p>Дизайн, тексты, программные элементы, фирменные обозначения и иные материалы Сервиса охраняются применимым законодательством. Нельзя копировать, продавать, публиковать или использовать материалы в коммерческих целях без разрешения правообладателя, кроме случаев, прямо разрешённых законом.</p></section>
      <section className="profile-agreement-section"><h3>9. Доступность и изменения</h3><p>Мы стремимся поддерживать работу Сервиса, но не гарантируем его непрерывную и безошибочную доступность. Отдельные функции могут обновляться, временно становиться недоступными или изменяться. Существенные изменения условий будут отражаться в актуальной редакции соглашения в приложении.</p></section>
      <section className="profile-agreement-section"><h3>10. Поддержка и заключительные положения</h3><p>По вопросам работы Сервиса, покупок и доступа напишите через <a href="https://t.me/LunoraMysticBot" target="_blank" rel="noreferrer">официальный Telegram-бот LUNORA</a>.</p><p>Если отдельное положение соглашения окажется неприменимым, остальные положения сохраняют силу в допустимой законом мере. Применимое право и сведения об операторе Сервиса определяются с учётом места регистрации оператора и требований законодательства.</p></section>
    </> : <>
      <section className="profile-agreement-section"><h3>1. General</h3><p>This Agreement governs your use of the LUNORA Telegram bot and its associated Mini App (the “Service”). By using the Service, you confirm that you have read and accepted these terms. If you do not agree, stop using the Service.</p><p>LUNORA provides digital informational and entertainment content, including Tarot readings and learning materials, astrology descriptions, horoscopes and personal tools.</p></section>
      <section className="profile-agreement-section"><h3>2. Acceptable use</h3><p>You agree to use the Service lawfully, respect the rights of others, and not bypass access restrictions, interfere with the Service, access data without authorization or distribute malicious code.</p><p>You are responsible for keeping your Telegram account secure and for activity carried out through it.</p></section>
      <section className="profile-agreement-section"><h3>3. Account and personal settings</h3><p>Some features may use your Telegram profile information and details you choose to provide, such as your name and date of birth, to operate and personalize the Service. Details of data processing should be described in a separate Privacy Policy.</p><p>You agree to provide accurate information and update it when necessary.</p></section>
      <section className="profile-agreement-section"><h3>4. Paid features and Telegram Stars</h3><p>Some features and digital content may require payment. The price and contents of a purchase are shown before you confirm it. Payments made inside Telegram may use Telegram Stars and are also subject to Telegram’s applicable terms and rules.</p><p>Digital access is provided after payment confirmation. Do not confirm a purchase if you disagree with its displayed price or contents. For payment or access questions, contact support through the LUNORA Telegram bot.</p></section>
      <section className="profile-agreement-section"><h3>5. MYSTIC PLUS subscription</h3><p>A subscription unlocks the features listed in the app for the paid period. If automatic renewal is enabled, subsequent charges are handled according to the payment platform’s terms and the parameters shown at purchase.</p><p>You can turn off automatic renewal in your profile where that setting is available. Turning renewal off prevents future charges but does not, by itself, cancel an already paid period.</p></section>
      <section className="profile-agreement-section"><h3>6. Promo codes and rewards</h3><p>Promo codes, reward balances, free credits and campaigns are subject to the conditions shown in the app. They may have expiry dates, usage limits and eligibility requirements. Unless expressly stated otherwise, rewards are not money and cannot be exchanged for cash.</p><p>LUNORA may suspend a reward where technical error, abuse or an attempt to circumvent campaign rules is detected.</p></section>
      <section className="profile-agreement-section"><h3>7. Informational nature of content</h3><p>Tarot, astrology, horoscopes and other LUNORA content are provided for entertainment, self-reflection and general information only. They are not guaranteed predictions or medical, psychological, legal or financial advice.</p><p>Do not make important decisions about health, safety, relationships, legal matters or finances solely on the basis of Service content. You are responsible for evaluating the information and making your own decisions.</p></section>
      <section className="profile-agreement-section"><h3>8. Intellectual property</h3><p>The Service’s design, text, software elements, branding and other materials are protected by applicable intellectual property laws. You may not copy, sell, publish or commercially use them without permission, except where permitted by law.</p></section>
      <section className="profile-agreement-section"><h3>9. Availability and changes</h3><p>We aim to keep the Service available but do not guarantee uninterrupted or error-free operation. Features may be updated, temporarily unavailable or changed. Material changes to these terms will be reflected in the current version shown in the app.</p></section>
      <section className="profile-agreement-section"><h3>10. Support and final terms</h3><p>For questions about the Service, purchases or access, contact us through the <a href="https://t.me/LunoraMysticBot" target="_blank" rel="noreferrer">official LUNORA Telegram bot</a>.</p><p>If any provision is unenforceable, the remaining provisions will continue to apply to the extent permitted by law. Applicable law and the Service operator’s details are determined by the operator’s place of establishment and applicable legal requirements.</p></section>
    </>}
    <p className="profile-agreement-note">{locale === 'ru' ? 'Используя LUNORA, вы подтверждаете согласие с настоящими условиями.' : 'By using LUNORA, you confirm that you agree to these terms.'}</p>
  </main>;
  return <main className="content-page profile-settings-page">
    <button className="back-link" type="button" onClick={onBack}><ArrowLeft size={16}/> {t('back')}</button>
    <p className="eyebrow">{t('settingsEyebrow')}</p>
    <h2>{t('profileTitle')}</h2>
    <p className="muted intro">{t('intro')}</p>

    <section className="profile-settings-panel profile-settings-language"><div className="profile-settings-section-title"><b>{t('language')}</b></div><select aria-label={t('language')} value={locale} onChange={(event) => onLocaleChange?.(event.target.value)}>{SUPPORTED_LOCALES.map((item) => <option key={item.code} value={item.code}>{item.nativeLabel}</option>)}</select></section>

    <section className="profile-settings-account">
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

    <details className="universe-tools"><summary>Управление данными</summary>
      <p>Копия содержит профиль и загруженные расклады с личными заметками. Храни её в безопасном месте.</p>
      <button onClick={()=>{
        const a=document.createElement('a');
        a.href=URL.createObjectURL(new Blob([JSON.stringify({profile,readings},null,2)],{type:'application/json'}));
        a.download='lunora.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
      }}>Скачать JSON</button>
      <button onClick={()=>{
        if(!confirm('Стереть локальные сны, палитру и кэш раскладов? Несохранённые записи будут потеряны. Серверные данные останутся.'))return;
        for(const base of ['lunora-dream-history','tarot-history','lunora-palette'])localStorage.removeItem(accountKey(base));
        location.reload();
      }}>Очистить локальные записи</button>
      <button onClick={()=>setShowSupport(true)}>Обратиться по поводу удаления данных</button>
    </details>
    <section className="profile-settings-privacy">
      <div className="profile-settings-section-title"><ShieldCheck size={16}/><b>{t('privacyTitle')}</b></div>
      <ul>
        <li>{t('privacy1')}</li>
        <li>{t('privacy2')}</li>
        <li>{t('privacy3')}</li>
      </ul>
      <p>{t('disclaimer')}</p>
    </section>
    <section className="profile-settings-legal-link">
      <button type="button" onClick={() => { setShowAgreement(true); window.scrollTo({ top: 0, behavior: 'auto' }); }}>
        <span><ShieldCheck size={17}/></span>
        <span><b>{locale === 'ru' ? 'Пользовательское соглашение' : 'User Agreement'}</b><small>{locale === 'ru' ? 'Условия использования LUNORA' : 'Terms for using LUNORA'}</small></span>
        <span className="profile-settings-legal-arrow">›</span>
      </button>
    </section>
    <section className="profile-settings-support-link">
      <button type="button" onClick={() => { setShowSupport(true); window.scrollTo({ top: 0, behavior: 'auto' }); }}>
        <span><LifeBuoy size={17}/></span>
        <span><b>{locale === 'ru' ? 'Поддержка' : 'Support'}</b><small>{locale === 'ru' ? 'Задать вопрос и отслеживать обращения' : 'Ask a question and track your requests'}</small></span>
        <span className="profile-settings-legal-arrow">›</span>
      </button>
    </section>
  </main>;
}

