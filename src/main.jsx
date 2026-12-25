import { drawOrder, restoreClaim, storeProgress, todaysReading } from './readingProgress.js';
import { ResumeReadings, ReadingGallery } from './ReadingExperience.jsx';
import './reading-experience.css';
import ReadingArchive from './ReadingArchive.jsx';
import { ArrowUpRight } from 'lucide-react';
import { CardBack } from './NightSky.jsx';
import { ReadingOptions, ReadingSteps, CardImage, QuestionField } from './ReadingControls.jsx';
import { navigation } from './navigation.js';
import { cacheValue, mergeHistory } from './accountCache.js';
import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Sparkles, Moon, Sun, History, UserRound, ChevronRight, ArrowLeft, RotateCcw, Plus, LockKeyhole, Stars, Heart, BriefcaseBusiness, Scale, Cross, Orbit, Star, Gift, Users, Copy, Share2, BadgeCheck, Crown, CalendarDays, BookOpen, Gem, Flame, Trophy, Compass, Clock3 } from 'lucide-react';
import './style.css';
import './lunora-redesign.css';
import './journal.css';
import './onboarding.css';
const AdminPanel = React.lazy(() => import('./AdminPanel.jsx'));
const AstroExplorer = React.lazy(() => import('./AstroExplorer.jsx'));
import LunoraToday from './LunoraToday.jsx';
const HoroscopeCenter = React.lazy(() => import('./HoroscopeCenter.jsx'));
const MoonCalendar = React.lazy(() => import('./MoonCalendar.jsx'));
const MyPeople = React.lazy(() => import('./MyPeople.jsx'));
import CosmicQuests from './CosmicQuests.jsx';
import CosmicTimeline from './CosmicTimeline.jsx';
import ReadingCollections from './ReadingCollections.jsx';
import SpaceHub from './SpaceHub.jsx';
const TarotLibrary = React.lazy(() => import('./TarotLibrary.jsx'));
const TarotAcademy = React.lazy(() => import('./TarotAcademy.jsx'));
import ProfileSettings from './ProfileSettings.jsx';
import './space-hub.css';
import { shareLunoraStory } from './shareCard.js';
import './design-system.css';
import './experience-polish.css';
import './cosmic-timeline.css';
import { getInitialLocale, translate as t } from './i18n.js';
import { localizeTarotCardName, localizeTarotCardMeaning } from './tarotTranslations.js';
import './lunora-ux-finish.css';
import './navigation.css';
import './ritual.css';
import LunaGuide from './LunaGuide.jsx';
const DreamInterpreter=React.lazy(()=>import('./DreamInterpreter.jsx'));
const Universe=React.lazy(()=>import('./Universe.jsx'));
import {annualReadingPrice} from './annualReading.js';
import {accountKey} from './accountCache.js';
import './universe.css';

const API_BASE = import.meta.env.VITE_API_URL || 'https://lunora-api.onrender.com';




const SpreadIcon = ({ name, size = 22 }) => {
  const icons = { moon: Moon, heart: Heart, sparkles: Sparkles, briefcase: BriefcaseBusiness, scale: Scale, cross: Cross };
  const Icon = icons[name] || Sparkles;
  return <Icon size={size} strokeWidth={1.5} aria-hidden="true" />;
};

const getLocalDateKey = () => { const d = new Date(); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'); };
const getRecentUtcDays = () => Array.from({ length: 30 }, (_, index) => { const date = new Date(); date.setUTCHours(0, 0, 0, 0); date.setUTCDate(date.getUTCDate() - (29 - index)); return date.toISOString().slice(0, 10); });

const tabs = [
  { id: 'home', Icon: Moon, children: [] },
  { id: 'tarot', Icon: Sparkles, children: ['spreads','question','draw','result','history','collections','journal','library','academy'] },
  { id: 'astro', Icon: Orbit, children: [] },
  { id: 'world', Icon: Users, children: ['universe','people','timeline','quests','streak','horoscopes','dreams'] },
  { id: 'more', Icon: Compass, children: ['offers','referral','wheel','moon','settings'] },
];

const spreads = [
  { id: 'daily', icon: 'moon', title: 'Карта дня', subtitle: 'Подсказка и энергия сегодняшнего дня', count: 1, tag: 'БЫСТРЫЙ РАСКЛАД' },
  { id: 'love', icon: 'heart', title: 'Любовь и отношения', subtitle: 'Чувства, взаимность и развитие отношений', count: 3, tag: 'ОТНОШЕНИЯ' },
  { id: 'past', icon: 'sparkles', title: 'Прошлое · Настоящее · Будущее', subtitle: 'Три этапа одной истории', count: 3, tag: 'КЛАССИКА' },
  { id: 'money', icon: 'briefcase', title: 'Деньги и карьера', subtitle: 'Возможности, препятствия и решения', count: 3, tag: 'ПУТЬ И УСПЕХ' },
  { id: 'choice', icon: 'scale', title: 'Выбор пути', subtitle: 'Две дороги и возможные последствия', count: 3, tag: 'РЕШЕНИЕ' },
  { id: 'cross', icon: 'cross', title: 'Кельтский крест', subtitle: 'Подробный анализ ситуации', count: 10, tag: 'ГЛУБОКИЙ РАСКЛАД' },
];

import {deck, cardArt, CARD_ASSET_BASE} from './deck.js';
const zodiacForDate = (dateValue) => {
  const date = new Date(`${dateValue}T12:00:00`);
  const month = date.getMonth() + 1;
  const day = date.getDate();
  if ((month === 3 && day >= 21) || (month === 4 && day <= 19)) return 'Овен';
  if ((month === 4 && day >= 20) || (month === 5 && day <= 20)) return 'Телец';
  if ((month === 5 && day >= 21) || (month === 6 && day <= 20)) return 'Близнецы';
  if ((month === 6 && day >= 21) || (month === 7 && day <= 22)) return 'Рак';
  if ((month === 7 && day >= 23) || (month === 8 && day <= 22)) return 'Лев';
  if ((month === 8 && day >= 23) || (month === 9 && day <= 22)) return 'Дева';
  if ((month === 9 && day >= 23) || (month === 10 && day <= 22)) return 'Весы';
  if ((month === 10 && day >= 23) || (month === 11 && day <= 21)) return 'Скорпион';
  if ((month === 11 && day >= 22) || (month === 12 && day <= 21)) return 'Стрелец';
  if ((month === 12 && day >= 22) || (month === 1 && day <= 19)) return 'Козерог';
  if ((month === 1 && day >= 20) || (month === 2 && day <= 18)) return 'Водолей';
  return 'Рыбы';
};

function LunoraMark({ large = false }) {
  return <svg className={large ? 'lunora-mark large' : 'lunora-mark'} viewBox="0 0 64 64" aria-hidden="true">
    <defs><linearGradient id="lunoraMarkGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff0c8"/><stop offset=".55" stopColor="#d8b77c"/><stop offset="1" stopColor="#9f7b49"/></linearGradient></defs>
    <path d="M39 7a23 23 0 1 0 17 36A25 25 0 0 1 39 7Z" fill="none" stroke="url(#lunoraMarkGold)" strokeWidth="2.3" strokeLinecap="round"/>
    <path d="m21 17 3.2 8.8L33 29l-8.8 3.2L21 41l-3.2-8.8L9 29l8.8-3.2L21 17Z" fill="url(#lunoraMarkGold)"/>
    <path d="m48 8 1.8 5 5 1.8-5 1.8-1.8 5-1.8-5-5-1.8 5-1.8L48 8Z" fill="#f0d7a3"/>
  </svg>;
}

function SplashScreen({ locale = 'en' }) {
  return <main className="lunora-splash">
    <div className="splash-stars" aria-hidden="true"><i/><i/><i/><i/><i/><i/><i/></div>
    <div className="splash-center">
      <div className="splash-moon-orbit"><div className="splash-moon"><span/></div><i/><b/></div>
      <LunoraMark large />
      <h1>LUNORA</h1>
      <p className="splash-tagline">{t(locale, 'tagline')}</p>
      <div className="splash-services">{t(locale, 'services')}</div>
      <div className="splash-loading"><span/></div>
    </div>
    <small className="splash-caption">{t(locale, 'listen')}</small>
    <small className="splash-credit">By VIKRILL 2026</small>
  </main>;
}

function WorldEntryScreen({ locale = 'en' }) {
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    const timers = [
      window.setTimeout(() => setPhase(1), 1050),
      window.setTimeout(() => setPhase(2), 2150),
    ];
    return () => timers.forEach(window.clearTimeout);
  }, []);
  const messages = [t(locale, 'awakening'), t(locale, 'threads'), t(locale, 'ready')];
  return <main className="lunora-world-entry" role="status" aria-live="polite">
    <div className="world-entry-nebula world-entry-nebula-one"/>
    <div className="world-entry-nebula world-entry-nebula-two"/>
    <div className="world-entry-stars" aria-hidden="true">{Array.from({length:24},(_,i)=><i key={i} style={{top: `${(i * 37 + 11) % 88 + 5}%`, left: `${(i * 53 + 7) % 90 + 5}%`, animationDelay: `${(i % 7) * .23}s`}}/>)}</div>
    <div className="world-entry-scene" aria-hidden="true">
      <div className="world-entry-orbit world-entry-orbit-one"><span/></div>
      <div className="world-entry-orbit world-entry-orbit-two"><span/></div>
      <div className="world-entry-planet"><span/></div>
      <div className="world-entry-card world-entry-card-left">✧</div>
      <div className="world-entry-card world-entry-card-right">☾</div>
      <div className="world-entry-sigil">✦</div>
    </div>
    <div className="world-entry-copy">
      <LunoraMark large/>
      <p className="world-entry-eyebrow">{t(locale, 'worldEyebrow')}</p>
      <h1>{messages[phase]}</h1>
      <p>{t(locale, 'worldCopy')}</p>
      <div className="world-entry-progress"><span key={phase}/></div>
    </div>
    <small className="world-entry-foot">{t(locale, 'worldFoot')}</small>
  </main>;
}

function ProfileOnboarding({ locale = 'en', name, setName, birthDate, setBirthDate, onSubmit, saving, error }) {
  const [birthDateText, setBirthDateText] = useState(() => birthDate ? birthDate.split('-').reverse().join('.') : '');
  const zodiac = birthDate && /^\d{4}-\d{2}-\d{2}$/.test(birthDate) ? zodiacForDate(birthDate) : '';
  const handleBirthDateChange = (value) => {
    const digits = value.replace(/\D/g, '').slice(0, 8);
    const formatted = digits.length > 4
      ? digits.slice(0, 2) + '.' + digits.slice(2, 4) + '.' + digits.slice(4)
      : digits.length > 2 ? digits.slice(0, 2) + '.' + digits.slice(2) : digits;
    setBirthDateText(formatted);
    if (digits.length !== 8) { setBirthDate(''); return; }
    const day = Number(digits.slice(0, 2));
    const month = Number(digits.slice(2, 4));
    const year = Number(digits.slice(4, 8));
    const date = new Date(Date.UTC(year, month - 1, day));
    const valid = year >= 1900 && date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day && date < new Date(new Date().toISOString().slice(0, 10) + 'T00:00:00Z');
    setBirthDate(valid ? year + '-' + String(month).padStart(2, '0') + '-' + String(day).padStart(2, '0') : '');
  };
  return <main className="lunora-onboarding">
    <div className="onboarding-top"><LunoraMark/><span>LUNORA</span><small>ТВОЙ ЛИЧНЫЙ КОСМОС</small></div>
    <div className="onboarding-orbit" aria-hidden="true"><div className="onboarding-moon"/><i/><b/></div>
    <section className="onboarding-panel">
      <p className="onboarding-eyebrow">{t(locale, 'onboardingEyebrow')}</p>
      <h1>{t(locale, 'onboardingTitle')}</h1>
      <p className="onboarding-copy">{t(locale, 'onboardingCopy')}</p>
      <label htmlFor="lunora-profile-name">{t(locale, 'nameQuestion')}</label>
      <input id="lunora-profile-name" type="text" autoComplete="given-name" maxLength="40" placeholder={t(locale, 'namePlaceholder')} value={name} onChange={(event) => setName(event.target.value)} />
      <label htmlFor="lunora-profile-birth">{t(locale, 'birthDate')}</label>
      <input id="lunora-profile-birth" type="text" inputMode="numeric" autoComplete="bday" maxLength={10} placeholder={t(locale, 'birthPlaceholder')} value={birthDateText} onChange={(event) => handleBirthDateChange(event.target.value)} aria-describedby="lunora-birth-hint" />
      <small id="lunora-birth-hint" className="onboarding-privacy">{t(locale, 'birthHint')}</small>
      {zodiac && <div className="zodiac-preview"><span>{t(locale, 'zodiac')}</span><b>{zodiac}</b></div>}
      {error && <p className="onboarding-error" role="alert">{error}</p>}
      <button className="onboarding-submit" onClick={onSubmit} disabled={saving || !name.trim() || !birthDate}>{saving ? t(locale, 'saving') : t(locale, 'enter')} <span>✦</span></button>
      <small className="onboarding-privacy">{t(locale, 'privacy')}</small>
    </section>
  </main>;
}

function App() {
  const [locale, setLocale] = useState(getInitialLocale);
  const nav = navigation(locale);
  useEffect(() => { document.title = 'LUNORA — ' + t(locale, 'services'); }, [locale]);
  const changeLocale = (nextLocale) => {
    setLocale(nextLocale);
    try { localStorage.setItem('lunora-locale', nextLocale); } catch {}
  };
  useEffect(() => { document.documentElement.lang = locale; document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr'; }, [locale]);
  const [page, setPage] = useState('home');
  React.useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [page]);
  const [splashFinished, setSplashFinished] = useState(false);
  const [enteringWorld, setEnteringWorld] = useState(false);
  const [lunaGuidePending, setLunaGuidePending] = useState(false);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [userProfile, setUserProfile] = useState(null);
  const [profileName, setProfileName] = useState('');
  const [profileBirthDate, setProfileBirthDate] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [spread, setSpread] = useState(null);
  const [question, setQuestion] = useState('');
  const [cards, setCards] = useState([]);
  const [revealed, setRevealed] = useState([]);
  const [historyItems, setHistoryItems] = useState([]);
  const [activeReading, setActiveReading] = useState(null);
  const [journalInsights, setJournalInsights] = useState(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [noteSaving, setNoteSaving] = useState(false);
  const [favoriteSavingId, setFavoriteSavingId] = useState('');
  const [readingTier, setReadingTier] = useState(50);
  const [readingClaimToken, setReadingClaimToken] = useState('');
  const [reservations, setReservations] = useState([]);
  const [reservationError, setReservationError] = useState(false);
  const [reservationRetry, setReservationRetry] = useState(0);
  const drawVersion = React.useRef(0);

  const [includeQuestion, setIncludeQuestion] = useState(false);
  const [noteStatus, setNoteStatus] = useState('');
  useEffect(() => {
    setIncludeQuestion(false);
    setNoteStatus('');
    setNoteDraft(activeReading?.personalNote || '');
  }, [activeReading?.id, page]);

  useEffect(() => {
    if (!enteringWorld) return;
    const timer = window.setTimeout(() => setEnteringWorld(false), window.matchMedia("(prefers-reduced-motion: reduce)").matches?0:3400);
    return () => window.clearTimeout(timer);
  }, [enteringWorld]);

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(() => setSplashFinished(true), reducedMotion ? 0 : 550);
    return () => window.clearTimeout(timer);
  }, []);
  const [dailyUsed, setDailyUsed] = useState(false);

  const [telegramUser, setTelegramUser] = useState(null);
  const historyKey = 'tarot-history:' + (telegramUser?.id || 'guest');
  const dailyKey = 'tarot-daily-date:' + (telegramUser?.id || 'guest');
  const pendingPaymentKey = 'lunora-pending-payment:' + (telegramUser?.id || 'guest');
  const [telegramInitData, setTelegramInitData] = useState('');
  const [telegramAuthStatus, setTelegramAuthStatus] = useState('checking');
  const [telegramAuthError, setTelegramAuthError] = useState('');
  const [telegramAuthRetry, setTelegramAuthRetry] = useState(0);
  const [creditBalance, setCreditBalance] = useState(0);
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [paymentCatalog, setPaymentCatalog] = useState([]);
  const [promoCodeInput, setPromoCodeInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [promoApplying, setPromoApplying] = useState(false);
  const [promoError, setPromoError] = useState('');
  const [referralData, setReferralData] = useState(null);
  const [adminAllowed, setAdminAllowed] = useState(false);
  const [subscription, setSubscription] = useState(null);
  const [wheelData, setWheelData] = useState({ dailyAvailable: false, bonusSpins: 0, dailyTaskDone: false, rewards: [] });
  const [wheelSpinning, setWheelSpinning] = useState(false);
  const [wheelRotation, setWheelRotation] = useState(0);
  const [wheelResult, setWheelResult] = useState(null);
  const [streakData, setStreakData] = useState({ currentStreak: 0, longestStreak: 0, claimedToday: false, nextMilestone: 3, calendar: [], rewards: [] });
  const [streakLoading, setStreakLoading] = useState(false);
  const [reminderSettings, setReminderSettings] = useState({ enabled: false, time: '09:00', timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC' });
  const [reminderSaving, setReminderSaving] = useState(false);
  const [reminderTestSending, setReminderTestSending] = useState(false);

  useEffect(() => {
    const tg = window.Telegram?.WebApp;
    if (tg) { tg.ready(); tg.expand(); tg.setHeaderColor('#100d12'); tg.setBackgroundColor('#100d12'); }

    const initData = tg?.initData;
    if (!initData) {
      setTelegramAuthStatus('unavailable');
      try {
        const saved = JSON.parse(localStorage.getItem('tarot-history:guest') || '[]');
        if (Array.isArray(saved)) setHistoryItems(saved.filter(item => Array.isArray(item?.cards) && item.cards.length));
        setDailyUsed(localStorage.getItem('tarot-daily-date:guest') === getLocalDateKey());
      } catch { /* Storage is optional in private browsing. */ }
      setProfileLoaded(true);
      return;
    }

    let cancelled = false;
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 30000);
    setTelegramAuthStatus('loading');
    setTelegramAuthError('');
    fetch(`${API_BASE}/api/session/telegram`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ initData }),
      signal: controller.signal,
    })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok || !data.ok || !data.user) {
          throw new Error(data.error || 'Telegram authentication failed');
        }
        if (!cancelled) {
          setTelegramUser(data.user);
          const historyKey = 'tarot-history:' + data.user.id;
          const dailyKey = 'tarot-daily-date:' + data.user.id;
          setHistoryItems([]);
          setActiveReading(null);
          setDailyUsed(false);
          try {
            const cached = JSON.parse(localStorage.getItem(historyKey) || '[]');
            if (Array.isArray(cached)) setHistoryItems(cached.filter(x=>Array.isArray(x?.cards)&&x.cards.length));
            setDailyUsed(localStorage.getItem(dailyKey) === getLocalDateKey());
          } catch {}
          setTelegramInitData(initData);
          setTelegramAuthStatus('authenticated');
          const localTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
          fetch(`${API_BASE}/api/readings/daily-status?${new URLSearchParams({ timezone: localTimezone })}`, { headers: { 'X-Telegram-Init-Data': initData } })
            .then((response) => response.json())
            .then((dailyStatus) => {
              if (cancelled || !dailyStatus.ok) return;
              setDailyUsed(Boolean(dailyStatus.used));
              if (dailyStatus.used) cacheValue(dailyKey, getLocalDateKey());
              else if (localStorage.getItem(dailyKey) === getLocalDateKey()) localStorage.removeItem(dailyKey);
            })
            .catch((error) => console.error('LUNORA daily card status:', error));
          fetch(`${API_BASE}/api/profile`, { headers: { 'X-Telegram-Init-Data': initData } })
            .then(async (response) => {
              const profileData = await response.json().catch(() => ({}));
              if (!response.ok || !profileData.ok) throw new Error(profileData.error || 'Profile unavailable');
              if (!cancelled) {
                setUserProfile(profileData.profile?.completed ? profileData.profile : null);
                setProfileName(profileData.profile?.name || data.user.first_name || '');
                setProfileBirthDate(profileData.profile?.birthDate || '');
                setProfileLoaded(true);
              }
            })
            .catch((error) => {
              console.error('LUNORA profile load:', error);
              if (!cancelled) { setUserProfile(null); setProfileName(data.user.first_name || ''); setProfileLoaded(true); }
            });
          fetch(API_BASE + '/api/admin/access', { headers: { 'X-Telegram-Init-Data': initData } }).then((response) => response.json()).then((result) => { if (!cancelled && result.ok) setAdminAllowed(Boolean(result.allowed)); }).catch(() => {});
          fetch(API_BASE + '/api/referrals', { headers: { 'X-Telegram-Init-Data': initData } }).then((response) => response.json()).then((data) => { if (!cancelled && data.ok) setReferralData(data.referral); }).catch((error) => console.error('LUNORA referrals:', error));
          fetch(`${API_BASE}/api/credits`, { headers: { 'X-Telegram-Init-Data': initData } }).then((response) => response.json()).then((data) => { if (data.ok) setCreditBalance(data.balance || 0); }).catch((error) => console.error('LUNORA credits:', error));
          fetch(`${API_BASE}/api/subscription`, { headers: { 'X-Telegram-Init-Data': initData } }).then((response) => response.json()).then((data) => { if (!cancelled && data.ok) setSubscription(data.subscription); }).catch((error) => console.error('LUNORA subscription:', error));
          fetch(`${API_BASE}/api/payments/catalog`).then((response) => response.json()).then((data) => { if (!cancelled && data.ok && Array.isArray(data.products)) setPaymentCatalog(data.products); }).catch((error) => console.error('LUNORA payment catalog:', error));
          fetch(`${API_BASE}/api/wheel`, { headers: { 'X-Telegram-Init-Data': initData } }).then((response) => response.json()).then((data) => { if (!cancelled && data.ok) setWheelData(data.wheel); }).catch((error) => console.error('LUNORA wheel:', error));
          fetch(`${API_BASE}/api/reminders`, { headers: { 'X-Telegram-Init-Data': initData } }).then((response) => response.json()).then((data) => { if (!cancelled && data.ok) setReminderSettings(data.reminder); }).catch((error) => console.error('LUNORA reminders:', error));
          fetch(`${API_BASE}/api/streak`, { headers: { 'X-Telegram-Init-Data': initData } }).then((response) => response.json()).then((data) => { if (!cancelled && data.ok) setStreakData(data.streak); }).catch((error) => console.error('LUNORA streak:', error));
          fetch(`${API_BASE}/api/readings/insights`, { headers: { 'X-Telegram-Init-Data': initData } }).then((response) => response.json()).then((data) => { if (!cancelled && data.ok) setJournalInsights(data.insights); }).catch((error) => console.error('LUNORA journal insights:', error));
          fetch(`${API_BASE}/api/readings?${new URLSearchParams({ limit: '50' })}`, { headers: { 'X-Telegram-Init-Data': initData } })
            .then(async (response) => {
              const history = await response.json().catch(() => ({}));
              if (response.ok && history.ok && Array.isArray(history.readings)) {
                const saved = history.readings.map((item) => ({
                  ...item,
                  id: item.id,
                  date: item.createdAt ? new Date(item.createdAt).toLocaleString(locale) : item.date,
                  isFreeDaily: item.spread === 'daily',
                }));
                if (!cancelled) {
                  setHistoryItems(items => {
                    const merged = mergeHistory(items, saved);
                    cacheValue(historyKey, JSON.stringify(merged));
                    return merged;
                  });
                }
              }
            })
            .catch((error) => console.error('LUNORA reading history:', error));
        }
      })
      .catch((error) => {
        console.error('LUNORA Telegram authentication:', error);
        if (!cancelled) {
          setTelegramAuthStatus('error');
          setTelegramAuthError(error.name === 'AbortError'
            ? 'Сервер не ответил за 30 секунд. Проверь соединение и попробуй ещё раз.'
            : 'Не удалось подключиться к Telegram. Проверь соединение и попробуй ещё раз.');
          setProfileLoaded(true);
        }
      })
      .finally(() => window.clearTimeout(timeoutId));

    return () => { cancelled = true; window.clearTimeout(timeoutId); controller.abort(); };
  }, [telegramAuthRetry]);

  useEffect(() => {
    if (telegramAuthStatus !== 'authenticated' || !profileLoaded || !userProfile?.completed || !telegramUser?.id) return;
    try { if (localStorage.getItem('lunora-luna-guide:' + telegramUser.id) === 'pending') setLunaGuidePending(true); } catch {}
  }, [telegramAuthStatus, profileLoaded, userProfile?.completed, telegramUser?.id]);

  const saveReminderSettings = async (enabled, time = reminderSettings.time) => {
    if (!telegramInitData || reminderSaving) return;
    setReminderSaving(true);
    try {
      const response = await fetch(API_BASE + '/api/reminders', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ initData: telegramInitData, enabled, time, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || reminderSettings.timezone || 'UTC' })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) throw new Error(data.error || 'Не удалось сохранить настройки.');
      setReminderSettings(data.reminder);
    } catch (error) {
      alert(error.message || 'Не удалось сохранить настройки напоминаний.');
    } finally { setReminderSaving(false); }
  };

  const sendReminderTest = async () => {
    if (!telegramInitData || reminderTestSending) return;
    setReminderTestSending(true);
    try {
      const response = await fetch(API_BASE + '/api/reminders/test', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ initData: telegramInitData }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) throw new Error(data.error || 'Не удалось отправить тестовое сообщение.');
      alert('Тест отправлен! Проверь чат с @LunoraMysticBot в Telegram.');
    } catch (error) { alert(error.message || 'Не удалось отправить тестовое сообщение.'); }
    finally { setReminderTestSending(false); }
  };
  useEffect(() => {
    if (!telegramInitData || !telegramUser?.id) return;
    const controller = new AbortController();
    fetch(API_BASE + '/api/readings/reserved', {
      headers: { 'X-Telegram-Init-Data': telegramInitData }, signal: controller.signal,
    }).then(async response => {
      const data = await response.json();
      if (!response.ok || !Array.isArray(data.reservations)) throw new Error();
      if (controller.signal.aborted) return;
      const claims = data.reservations.map(row => restoreClaim(row, telegramUser.id, spreads, deck.length)).filter(Boolean);
      setReservations(current => [...current, ...claims.filter(claim =>
        !current.some(other => other.claimToken === claim.claimToken))]);
      setReservationError(false);
    }).catch(() => { if (!controller.signal.aborted) setReservationError(true); });
    return () => controller.abort();
  }, [telegramInitData, telegramUser?.id, reservationRetry]);

  const myClaims = reservations.filter(item => item.owner === telegramUser?.id);
  const currentClaim = myClaims.find(item => item.claimToken === readingClaimToken && item.spread.id === spread?.id);
  const matchingClaim = myClaims.find(item => item.spread.id === spread?.id && item.tier === readingTier);
  const begin = (item) => { setReadingClaimToken(''); setAppliedPromo(null); setPromoCodeInput(''); setPromoError(''); setSpread(item); setQuestion(''); setReadingTier(item.id === 'daily' ? 0 : subscription?.dailyAvailable ? 99 : 50); setPage('question'); };
  const beginDaily = () => {
    const today = getLocalDateKey();
    let cachedToday = false;
    try { cachedToday = localStorage.getItem(dailyKey) === today; } catch {}
    if (dailyUsed || cachedToday) { alert('Карта дня на сегодня уже открыта. Возвращайся завтра.'); return; }
    begin(spreads[0]);
  };
  const applyPromoCode = async () => {
    const code = promoCodeInput.trim().toUpperCase();
    if (!code || !telegramInitData || promoApplying) return;
    setPromoApplying(true); setPromoError('');
    try {
      const response = await fetch(API_BASE + '/api/promos/preview', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ initData: telegramInitData, code }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) throw new Error(data.error || 'Промокод не подошёл.');
      if (data.promo.type === 'free_reading') {
        const redeemedResponse = await fetch(API_BASE + '/api/promos/redeem', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ initData: telegramInitData, code }) });
        const redeemed = await redeemedResponse.json().catch(() => ({}));
        if (!redeemedResponse.ok || !redeemed.ok) throw new Error(redeemed.error || 'Не удалось активировать промокод.');
        setCreditBalance(redeemed.balance || 0); setPromoCodeInput(''); setAppliedPromo(null);
        alert('Промокод активирован! Начислено бесплатных раскладов: ' + redeemed.creditsAdded + '.');
      } else { setAppliedPromo(data.promo); }
    } catch (error) { setPromoError(error.message || 'Не удалось применить промокод.'); setAppliedPromo(null); }
    finally { setPromoApplying(false); }
  };
  const rememberDraw = (claim, draft) => {
    storeProgress(claim, draft);
    setReservations(items => [{ ...claim, draft }, ...items.filter(item => item.claimToken !== claim.claimToken)]);
  };

  const makeDeck = (claim = null) => {
    const target = claim?.spread ?? spread;
    const draft = claim?.draft ?? { order: drawOrder(deck.length, target.count), open: [], question };
    drawVersion.current++;
    if (claim) rememberDraw(claim, draft);
    setSpread(target);
    setReadingTier(claim?.tier ?? 0);
    setReadingClaimToken(claim?.claimToken ?? '');
    setQuestion(draft.question);
    setCards(draft.order.map((index, i) => {
      const [name, en, symbol, image] = deck[index];
      return { name, en, symbol, image: CARD_ASSET_BASE + (image || cardArt[name]), position: i,
        positionLabel: target.positions?.[i]?.label || '', positionPrompt: target.positions?.[i]?.prompt || '' };
    }));
    setRevealed(draft.open);
    setPage('draw');
  };

  const activateReading = (claimToken, paymentPayload) => {
    makeDeck({ claimToken, paymentPayload, spread, tier: readingTier, owner: telegramUser.id });
  };

  const resumeReading = claim => {
    if (paymentLoading || claim.owner !== telegramUser?.id) return;
    if (claim.draft) return makeDeck(claim);
    begin(claim.spread);
    setReadingClaimToken(claim.claimToken);
    setReadingTier(claim.tier);
  };

  const reveal = (index) => {
    if (revealed.includes(index)) return;
    const next = [...revealed, index];
    setRevealed(next);
    if (currentClaim && next.length < spread.count) rememberDraw(currentClaim, { ...currentClaim.draft, open: next });
    if (next.length === spread.count) {
      const version = drawVersion.current;
      const reading = { id: Date.now(), createdAt: new Date().toISOString(), title: spread.title, question, cards, date: new Date().toLocaleString(locale), spread: spread.id, tier: readingTier, isFreeDaily: spread.id === 'daily', isFavorite: false };
      if (spread.id === 'daily') { cacheValue(dailyKey, getLocalDateKey()); setDailyUsed(true); }
      setActiveReading(reading);
      const updated = [reading, ...historyItems];
      setHistoryItems(updated);
      cacheValue(historyKey, JSON.stringify(updated));
      if (telegramInitData) {
        fetch(`${API_BASE}/api/readings`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            initData: telegramInitData,
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
            claimToken: reading.spread === 'daily' ? undefined : readingClaimToken,
            reading: {
              spreadId: reading.spread,
              title: reading.title,
              question: reading.question,
              tier: reading.tier,
              cards: reading.cards,
              interpretation: getReadingSummary(reading),
            },
          }),
        })
          .then(async (response) => {
            const saved = await response.json().catch(() => ({}));
            if (!response.ok || !saved.ok || !saved.reading) {
              if (response.status === 409 && reading.spread === 'daily') {
                setHistoryItems((items) => {
                  const confirmed = items.filter((item) => item.id !== reading.id);
                  try { cacheValue(historyKey, JSON.stringify(confirmed)); } catch {}
                  return confirmed;
                });
                setDailyUsed(true);
                cacheValue(dailyKey, getLocalDateKey());
                alert(saved.error || 'Карта дня на сегодня уже открыта.');
                return;
              }
              throw new Error(saved.error || 'Reading save failed');
            }
            setHistoryItems((items) => {
              const confirmed = items.filter(item => item.id !== saved.reading.id).map(item => item.id === reading.id ? saved.reading : item);
              try { cacheValue(historyKey, JSON.stringify(confirmed)); } catch (error) { console.warn('LUNORA history cache:', error); }
              return confirmed;
            });
            setActiveReading(current => current?.id === reading.id ? saved.reading : current);
            try {
              const pending = JSON.parse(localStorage.getItem(pendingPaymentKey) || 'null');
              if (currentClaim?.paymentPayload && pending?.payload === currentClaim.paymentPayload) localStorage.removeItem(pendingPaymentKey);
            } catch {}
            if (currentClaim) {
              storeProgress(currentClaim, null);
              setReservations(items => items.filter(item => item.claimToken !== currentClaim.claimToken));
              setReadingClaimToken(token => token === currentClaim.claimToken ? '' : token);
            }
            fetch(`${API_BASE}/api/readings/insights`, { headers: { 'X-Telegram-Init-Data': telegramInitData } }).then((response) => response.json()).then((data) => { if (data.ok) setJournalInsights(data.insights); }).catch(() => {});
            if (reading.spread === 'daily') refreshWheel();
          })
          .catch((error) => {
            console.error('LUNORA reading save:', error);
            alert('Не удалось подтвердить сохранение расклада на сервере. Результат доступен на этом устройстве.');
          });
      }
      setTimeout(() => {
        if (version === drawVersion.current) setPage(current => current === 'draw' ? 'result' : current);
      }, 850);
    }
  };
  const purchaseCatalogProduct = async (productCode, onPaid) => {
    if (!telegramInitData || telegramAuthStatus !== 'authenticated') { alert('Открой LUNORA через Telegram, чтобы оплатить услугу.'); return; }
    
    const product = paymentCatalog.find((item) => item.code === productCode);
    if (!product) { alert('Услуга пока недоступна. Обнови приложение и попробуй ещё раз.'); return; }
    if (!product.paymentMethods?.includes('telegram_stars')) { alert('Для этой услуги пока нет доступного способа оплаты.'); return; }
    const tg = window.Telegram?.WebApp;
    if (!tg?.openInvoice) { alert('Оплата доступна только внутри Telegram.'); return; }
    if (paymentLoading) return;
    setPaymentLoading(true);
    try {
      const response = await fetch(`${API_BASE}/api/payments/invoice`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ initData: telegramInitData, productCode }),
      });
      const invoice = await response.json().catch(() => ({}));
      if (!response.ok || !invoice.ok || !invoice.invoiceUrl) throw new Error(invoice.error || 'Не удалось создать счёт.');
      if(productCode.startsWith('u_') && invoice.amount!==quote(productCode) && !confirm('Актуальная цена '+invoice.amount+' Stars. Продолжить?')){
        setPaymentLoading(false);
        return;
      }
      tg.openInvoice(invoice.invoiceUrl, async (status) => {
        if (status !== 'paid') {
          setPaymentLoading(false);
          if (status === 'failed') alert('Платёж не прошёл. Попробуй ещё раз.');
          return;
        }
        try {
          let paid = false;
          for (let attempt = 0; attempt < 25; attempt += 1) {
            const check = await fetch(`${API_BASE}/api/payments/status?${new URLSearchParams({ payload: invoice.payload })}`, { headers: { 'X-Telegram-Init-Data': telegramInitData } });
            const result = await check.json().catch(() => ({}));
            if (check.ok && result.ok && result.payment?.status === 'paid') {
              paid = true;
              setCreditBalance(result.credits || 0);
              break;
            }
            await new Promise((resolve) => setTimeout(resolve, 1000));
          }
          if (!paid) throw new Error('Платёж принят, но подтверждение ещё обрабатывается. Обнови баланс через несколько секунд.');
          if (productCode.startsWith('u_')) await onPaid?.();
          else if (productCode === 'astro_report_99' || productCode === 'astro_compat_99' || productCode.startsWith('horoscope_')) onPaid?.();
          else alert(`Оплата прошла! Начислено раскладов: ${product.code.startsWith('bundle_') ? product.code.split('_')[1] : '1'}.`);
        } catch (error) {
          alert(error.message || 'Не удалось подтвердить оплату.');
        } finally {
          setPaymentLoading(false);
        }
      });
    } catch (error) {
      setPaymentLoading(false);
      alert(error.message || 'Не удалось начать оплату.');
    }
  };

  const startMysticPlusSubscription = async () => {
    if (!telegramInitData || telegramAuthStatus !== 'authenticated') { alert('Открой LUNORA через Telegram, чтобы оформить подписку.'); return; }
    const tg = window.Telegram?.WebApp;
    if (!tg?.openInvoice) { alert('Оплата доступна только внутри Telegram.'); return; }
    if (subscription?.active) { alert('Подписка MYSTIC PLUS уже активна.'); return; }
    if (paymentLoading) return;
    setPaymentLoading(true);
    try {
      const response = await fetch(`${API_BASE}/api/payments/invoice`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ initData: telegramInitData, productCode: 'mystic_plus' }),
      });
      const invoice = await response.json().catch(() => ({}));
      if (!response.ok || !invoice.ok || !invoice.invoiceUrl) throw new Error(invoice.error || 'Не удалось создать счёт подписки.');
      tg.openInvoice(invoice.invoiceUrl, async (status) => {
        if (status !== 'paid') {
          setPaymentLoading(false);
          if (status === 'failed') alert('Платёж не прошёл. Попробуй ещё раз.');
          return;
        }
        try {
          let activated = false;
          for (let attempt = 0; attempt < 25; attempt += 1) {
            const check = await fetch(`${API_BASE}/api/subscription`, { headers: { 'X-Telegram-Init-Data': telegramInitData } });
            const result = await check.json().catch(() => ({}));
            if (check.ok && result.ok && result.subscription?.active) {
              setSubscription(result.subscription);
              activated = true;
              break;
            }
            await new Promise((resolve) => setTimeout(resolve, 1000));
          }
          const credits = await fetch(`${API_BASE}/api/credits`, { headers: { 'X-Telegram-Init-Data': telegramInitData } }).then((item) => item.json());
          if (credits.ok) setCreditBalance(credits.balance || 0);
          if (!activated) throw new Error('Платёж принят, подписка активируется. Перезапусти приложение через несколько секунд.');
        } catch (error) {
          alert(error.message || 'Не удалось проверить подписку.');
        } finally {
          setPaymentLoading(false);
        }
      });
    } catch (error) {
      setPaymentLoading(false);
      alert(error.message || 'Не удалось начать оформление подписки.');
    }
  };

  const useStandardCredit = readingTier === 50 && creditBalance > 0 && !appliedPromo;
  const useSubscriptionDeep = readingTier === 99 && Boolean(subscription?.dailyAvailable) && !appliedPromo;
  const included = useStandardCredit || useSubscriptionDeep;
  const selectedPrice = paymentCatalog.find(item => item.code === `reading_${readingTier}`)?.amount;
  const baseReadingPrice = paymentCatalog.find(item => item.code === 'reading_50')?.amount;
  const finalPrice = selectedPrice == null ? null : appliedPromo?.type === 'discount'
    ? Math.max(1, Math.round(selectedPrice * (100 - appliedPromo.value) / 100)) : selectedPrice;
  const startPaidReading = async () => {
    if (!telegramInitData || telegramAuthStatus !== 'authenticated') { alert('Открой LUNORA через Telegram, чтобы оплатить расклад.'); return; }
    const selectedProduct = paymentCatalog.find((item) => item.code === `reading_${readingTier}`);
    if (!selectedProduct || !selectedProduct.paymentMethods?.includes('telegram_stars')) {
      alert('Этот уровень оплаты пока недоступен. Обнови каталог и попробуй ещё раз.');
      return;
    }
    const tg = window.Telegram?.WebApp;
    if (!tg?.openInvoice) { alert('Оплата доступна только внутри Telegram.'); return; }
    if (paymentLoading) return;
    setPaymentLoading(true);
    try {
      let pendingPayment = null;
      try { pendingPayment = JSON.parse(localStorage.getItem(pendingPaymentKey) || 'null'); } catch {}
      if (pendingPayment?.spreadId === spread.id && pendingPayment?.tier === readingTier) {
        const check = await fetch(`${API_BASE}/api/payments/status?${new URLSearchParams({ payload: pendingPayment.payload })}`, { headers: { 'X-Telegram-Init-Data': telegramInitData } });
        const status = await check.json().catch(() => ({}));
        if (!check.ok || !status.ok) throw new Error('Не удалось проверить предыдущую оплату. Повтори попытку позже.');
        if (status.payment?.status === 'paid') {
          const response = await fetch(`${API_BASE}/api/credits/use`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ initData: telegramInitData, spreadId: spread.id, tier: readingTier, preferPaidCredit: true, paymentPayload: pendingPayment.payload }) });
          const used = await response.json().catch(() => ({}));
          if (!response.ok || !used.ok || !used.claimToken) throw new Error(used.error || 'Не удалось восстановить расклад.');
          setCreditBalance(used.balance || 0);
          activateReading(used.claimToken, pendingPayment.payload);
          setPaymentLoading(false);
          return;
        }
        throw new Error('Предыдущая оплата ещё не подтверждена. Проверь её статус позже.');
      }
      if (useStandardCredit || useSubscriptionDeep) {
        const useResponse = await fetch(`${API_BASE}/api/credits/use`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ initData: telegramInitData, spreadId: spread.id, tier: readingTier, ...(useSubscriptionDeep ? { useSubscriptionDaily: true } : {}) }),
        });
        const used = await useResponse.json().catch(() => ({}));
        if (!useResponse.ok || !used.ok || !used.claimToken) throw new Error(used.error || 'Не удалось активировать расклад.');
        setCreditBalance(used.balance || 0);
        if (useSubscriptionDeep) setSubscription((current) => current ? { ...current, dailyAvailable: false } : current);
        activateReading(used.claimToken);
        setPaymentLoading(false);
        return;
      }
      const invoiceResponse = await fetch(`${API_BASE}/api/payments/invoice`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ initData: telegramInitData, productCode: `reading_${readingTier}`, ...(appliedPromo?.type === 'discount' ? { promoCode: appliedPromo.code } : {}) }) });
      const invoice = await invoiceResponse.json().catch(() => ({}));
      if (!invoiceResponse.ok || !invoice.ok || !invoice.invoiceUrl) throw new Error(invoice.error || 'Не удалось создать счёт.');
      try { localStorage.setItem(pendingPaymentKey, JSON.stringify({ payload: invoice.payload, spreadId: spread.id, tier: readingTier })); } catch {}
      tg.openInvoice(invoice.invoiceUrl, async (status) => {
        if (status === 'cancelled' || status === 'failed') { try { localStorage.removeItem(pendingPaymentKey); } catch {} }
        if (status !== 'paid') { if (appliedPromo?.type === 'discount') fetch(API_BASE + '/api/promos/release', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ initData: telegramInitData, payload: invoice.payload }) }).catch(() => {}); setPaymentLoading(false); if (status === 'failed') alert('Платёж не прошёл. Попробуй ещё раз.'); return; }
        try {
          let paid = false;
          for (let attempt = 0; attempt < 20; attempt += 1) {
            const check = await fetch(`${API_BASE}/api/payments/status?${new URLSearchParams({ payload: invoice.payload })}`, { headers: { 'X-Telegram-Init-Data': telegramInitData } });
            const result = await check.json().catch(() => ({}));
            if (check.ok && result.ok && result.payment?.status === 'paid') { paid = true; break; }
            await new Promise((resolve) => setTimeout(resolve, 1000));
          }
          if (!paid) throw new Error('Платёж принят Telegram, но подтверждение ещё обрабатывается. Открой приложение чуть позже — кредит появится автоматически.');
          const useResponse = await fetch(`${API_BASE}/api/credits/use`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ initData: telegramInitData, spreadId: spread.id, tier: readingTier, preferPaidCredit: true, paymentPayload: invoice.payload }) });
          const used = await useResponse.json().catch(() => ({}));
          if (!useResponse.ok || !used.ok || !used.claimToken) throw new Error(used.error || 'Не удалось активировать расклад.');
          setCreditBalance(used.balance || 0);
          activateReading(used.claimToken, invoice.payload);
          setAppliedPromo(null); setPromoCodeInput(''); setPromoError('');
        } catch (error) { alert(error.message || 'Не удалось подтвердить оплату.'); }
        finally { setPaymentLoading(false); }
      });
    } catch (error) { setPaymentLoading(false); alert(error.message || 'Не удалось начать оплату.'); }
  };
  const guest = telegramAuthStatus === 'unavailable';
  const saveGuestChange = (reading, changes) => {
    const patch = item => item?.id === reading.id ? { ...item, ...changes } : item;
    const updated = historyItems.map(patch);
    if (!cacheValue(historyKey, JSON.stringify(updated))) return false;
    setHistoryItems(updated);
    setActiveReading(patch);
    return true;
  };

  const savePersonalNote = async () => {
    if (guest) {
      setNoteStatus(saveGuestChange(activeReading, { personalNote: noteDraft.trim() })
        ? 'Сохранено в этом браузере' : 'Не удалось сохранить. Проверь доступ к памяти браузера.');
      return;
    }
    if (!activeReading || !telegramInitData || !/^[0-9]+$/.test(String(activeReading.id)) || typeof activeReading.id === 'number') {
      alert('Сначала дождись сохранения расклада в личный архив.');
      return;
    }
    setNoteSaving(true);
    try {
      const response = await fetch(`${API_BASE}/api/readings/${encodeURIComponent(activeReading.id)}/note`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ initData: telegramInitData, note: noteDraft }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) throw new Error(data.error || 'Не удалось сохранить заметку.');
      const patch = item => item?.id === activeReading.id ? { ...item, personalNote: data.personalNote } : item;
      setActiveReading(patch);
      setHistoryItems(items => {
        const updated = items.map(patch);
        cacheValue(historyKey, JSON.stringify(updated));
        return updated;
      });
      setNoteStatus('Заметка сохранена');
    } catch (error) {
      alert(error.message || 'Не удалось сохранить заметку.');
    } finally {
      setNoteSaving(false);
    }
  };

  const toggleReadingFavorite = async (reading) => {
    if (guest) {
      if (!saveGuestChange(reading, { isFavorite: !reading.isFavorite })) alert('Не удалось сохранить избранное на устройстве.');
      return;
    }
    if (!reading || !telegramInitData || !/^[0-9]+$/.test(String(reading.id)) || typeof reading.id === 'number') {
      alert('Сначала дождись сохранения расклада в личный архив.');
      return;
    }
    if (favoriteSavingId) return;
    const favorite = !Boolean(reading.isFavorite);
    setFavoriteSavingId(String(reading.id));
    try {
      const response = await fetch(`${API_BASE}/api/readings/${encodeURIComponent(reading.id)}/favorite`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ initData: telegramInitData, favorite }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) throw new Error(data.error || 'Не удалось обновить избранное.');
      setHistoryItems((items) => {
        const updated = items.map((item) => String(item.id) === String(reading.id) ? { ...item, isFavorite: data.isFavorite } : item);
        cacheValue(historyKey, JSON.stringify(updated));
        return updated;
      });
      setActiveReading((current) => current && String(current.id) === String(reading.id) ? { ...current, isFavorite: data.isFavorite } : current);
    } catch (error) { alert(error.message || 'Не удалось обновить избранное.'); }
    finally { setFavoriteSavingId(''); }
  };

  const refreshStreak = async () => {
    if (!telegramInitData) return;
    try {
      const response = await fetch(`${API_BASE}/api/streak`, { headers: { 'X-Telegram-Init-Data': telegramInitData } });
      const data = await response.json();
      if (response.ok && data.ok) setStreakData(data.streak);
    } catch (error) { console.error('LUNORA streak refresh:', error); }
  };
  const claimStreakReward = async () => {
    if (!telegramInitData || telegramAuthStatus !== 'authenticated' || streakLoading || streakData.claimedToday) return;
    setStreakLoading(true);
    try {
      const response = await fetch(`${API_BASE}/api/streak/claim`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ initData: telegramInitData }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) throw new Error(data.error || 'Не удалось получить награду.');
      setStreakData(data.status);
      if (data.reward?.credits) { const credits = await fetch(`${API_BASE}/api/credits`, { headers: { 'X-Telegram-Init-Data': telegramInitData } }).then((item) => item.json()); if (credits.ok) setCreditBalance(credits.balance || 0); }
      await refreshWheel();
      if (data.reward?.type === 'milestone') alert(`Серия ${data.reward.days} дней! Начислено бесплатных раскладов: ${data.reward.credits}. И ещё +1 попытка колеса удачи.`);
      else if (!data.alreadyClaimed) alert('Ежедневная награда получена: +1 попытка колеса удачи!');
    } catch (error) { alert(error.message || 'Не удалось получить награду.'); }
    finally { setStreakLoading(false); }
  };
  const refreshWheel = async () => {
    if (!telegramInitData) return;
    try {
      const response = await fetch(`${API_BASE}/api/wheel`, { headers: { 'X-Telegram-Init-Data': telegramInitData } });
      const data = await response.json();
      if (response.ok && data.ok) setWheelData(data.wheel);
    } catch (error) { console.error('LUNORA wheel refresh:', error); }
  };
  const spinFortuneWheel = async () => {
    if (!telegramInitData || telegramAuthStatus !== 'authenticated') { alert('Открой LUNORA через Telegram, чтобы крутить колесо.'); return; }
    if (wheelSpinning || (!wheelData.dailyAvailable && wheelData.bonusSpins < 1)) return;
    setWheelSpinning(true);
    setWheelResult(null);
    try {
      const response = await fetch(`${API_BASE}/api/wheel/spin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ initData: telegramInitData }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) throw new Error(data.error || 'Не удалось запустить колесо.');
      const reward = data.result.reward;
      const segments = [
        { type: 'discount', value: 10, weight: 30 },
        { type: 'discount', value: 15, weight: 20 },
        { type: 'discount', value: 20, weight: 15 },
        { type: 'discount', value: 30, weight: 10 },
        { type: 'discount', value: 50, weight: 5 },
        { type: 'free_reading', value: 50, weight: 10 },
        { type: 'free_reading', value: 99, weight: 5 },
        { type: 'free_reading', value: 149, weight: 5 },
      ];
      let cursor = 0;
      const segment = segments.find((item) => {
        const match = item.type === reward.type && item.value === reward.value;
        const center = (cursor + item.weight / 2) * 3.6;
        cursor += item.weight;
        if (match) item.center = center;
        return match;
      });
      const center = segment?.center ?? 18;
      const correction = (360 - ((wheelRotation % 360 + center) % 360)) % 360;
      setWheelRotation((value) => value + 360 * 7 + correction);
      setWheelData(data.wheel);
      setCreditBalance(data.credits ?? creditBalance);
      setWheelResult({ ...reward, expiresAt: data.result.expiresAt, spinType: data.result.spinType });
      setTimeout(() => setWheelSpinning(false), 5200);
    } catch (error) {
      setWheelSpinning(false);
      alert(error.message || 'Ошибка колеса удачи.');
    }
  };
  const saveUserProfile = async () => {
    const cleanName = profileName.trim();
    if (!cleanName || cleanName.length > 40) { setProfileError('Укажи имя длиной от 1 до 40 символов.'); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(profileBirthDate) || new Date(`${profileBirthDate}T00:00:00`).toString() === 'Invalid Date' || profileBirthDate >= new Date().toISOString().slice(0, 10)) { setProfileError('Укажи корректную дату рождения в прошлом.'); return; }
    if (!telegramInitData) { setProfileError('Открой LUNORA через Telegram, чтобы сохранить профиль.'); return; }
    setProfileSaving(true); setProfileError('');
    try {
      const response = await fetch(`${API_BASE}/api/profile`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ initData: telegramInitData, name: cleanName, birthDate: profileBirthDate }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok || !data.profile?.completed) throw new Error(data.error || 'Не удалось сохранить профиль.');
      try { localStorage.setItem('lunora-luna-guide:' + (telegramUser?.id || 'new-user'), 'pending'); } catch {}
      setUserProfile(data.profile); setPage('home'); setEnteringWorld(true); setLunaGuidePending(true);
    } catch (error) { setProfileError(error.message || 'Не удалось сохранить профиль. Попробуй ещё раз.'); }
    finally { setProfileSaving(false); }
  };
  const cancelMysticPlus = async () => {
    if (!telegramInitData || telegramAuthStatus !== 'authenticated') throw new Error('Открой LUNORA через Telegram, чтобы управлять подпиской.');
    const response = await fetch(API_BASE + '/api/subscription/cancel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ initData: telegramInitData }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok || !data.subscription) throw new Error(data.error || 'Не удалось отключить автопродление.');
    setSubscription(data.subscription);
    return data.subscription;
  };
  const saveProfileSettings = async (name, birthDate) => {
    if (!telegramInitData || telegramAuthStatus !== 'authenticated') throw new Error('Открой LUNORA через Telegram, чтобы сохранить профиль.');
    const response = await fetch(`${API_BASE}/api/profile`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ initData: telegramInitData, name, birthDate }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok || !data.profile?.completed) throw new Error(data.error || 'Не удалось сохранить профиль.');
    setUserProfile(data.profile);
    setProfileName(data.profile.name);
    setProfileBirthDate(data.profile.birthDate);
    return data.profile;
  };
  const positions = spread?.positions?.map((item) => item.label) || (spread?.id === 'past' ? ['Прошлое','Настоящее','Будущее'] : spread?.id === 'love' ? ['Ваши чувства','Что скрыто','Возможное развитие'] : spread?.id === 'money' ? ['Текущая ситуация','Возможность','Совет'] : spread?.id === 'choice' ? ['Суть выбора','Первый путь','Второй путь'] : spread?.id === 'daily' ? ['Энергия дня'] : spread?.id === 'cross' ? ['Суть ситуации','Препятствие','Глубинная основа','Недавнее прошлое','Ближайшее будущее','Вы и ваша позиция','Влияние окружения','Надежды и опасения','Внешние обстоятельства','Вероятный итог'] : Array.from({length:spread?.count || 0},(_,i)=>'Позиция '+(i+1)));

  const dailyReading = dailyUsed && todaysReading(historyItems);
  const openDaily = () => {
    if (!dailyUsed) return beginDaily();
    if (!dailyReading) return setPage('history');
    setSpread(spreads[0]);
    setActiveReading(dailyReading);
    setPage('result');
  };

  const [access,setAccess]=useState(null);
  const [updating,setUpdating]=useState(false);
  const [palette,setPalette]=useState(()=>{try{return localStorage.getItem(accountKey('lunora-palette'))||''}catch{return ''}});
  const allowed=code=>Boolean(access?.items.some(x=>x.product===code)||(access?.plus&&['u_deck','u_numbers','u_pdf','u_transits'].includes(code)));
  const loadAccess=async(key='',sync=false)=>{
    if(!telegramInitData)return false;
    setUpdating(true);
    const headers={'X-Telegram-Init-Data':telegramInitData,'Content-Type':'application/json'};
    try{
      const response=await fetch(API_BASE+'/api/universe',{headers,method:key?'POST':'GET',body:key?JSON.stringify({key}):undefined});
      const data=await response.json();
      if(!response.ok||!data.ok)throw Error(data.error||'Повтори запрос');
      setAccess(data);
      if(sync||key){
        setCreditBalance(data.credits);
        const result=await fetch(API_BASE+'/api/readings?limit=50',{headers}).then(r=>r.json());
        if(result.ok)setHistoryItems(items=>mergeHistory(items,result.readings));
        if(key)alert('Подарок активирован');
      }
      return true;
    }catch(error){if(sync||key)alert(error.message);return false}
    finally{setUpdating(false)}
  };
  useEffect(()=>{if(telegramInitData&&['universe','astro','result','draw'].includes(page))loadAccess()},[telegramInitData,page]);
  const quote=code=>['u_year','u_gift_year'].includes(code)?annualReadingPrice({subscribed:access?.plus}):paymentCatalog.find(p=>p.code===code)?.amount;
  const buy=(code,label)=><button className="secondary-btn full" disabled={!access||!quote(code)||paymentLoading||updating}
    onClick={()=>purchaseCatalogProduct(code,async()=>{
      if(await loadAccess('',true)){
        if(code==='u_year')setPage('history');
        else alert('Покупка доступна');
      }
    })}>{label} · {quote(code)??'…'} Stars</button>;

  if (!splashFinished) return <SplashScreen locale={locale} />;
  if (telegramAuthStatus === 'authenticated' && profileLoaded && !userProfile?.completed) {
    return <ProfileOnboarding locale={locale} name={profileName} setName={setProfileName} birthDate={profileBirthDate} setBirthDate={setProfileBirthDate} onSubmit={saveUserProfile} saving={profileSaving} error={profileError} />;
  }
  return <div className="app-shell" style={allowed("u_deck")&&palette?{"--back-tone":palette}:{}}>
    <div className="ambient ambient-one"></div><div className="ambient ambient-two"></div>
    <header className="topbar">
      <button className="brand" onClick={()=>setPage('home')}><span className="brand-mark" aria-hidden="true"><svg viewBox="0 0 48 48" role="img"><defs><linearGradient id="lunoraGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0c8"/><stop offset=".52" stop-color="#d8b77c"/><stop offset="1" stop-color="#9f7b49"/></linearGradient></defs><path d="M29.8 5.8a17.2 17.2 0 1 0 12.4 27.1A18.8 18.8 0 0 1 29.8 5.8Z" fill="none" stroke="url(#lunoraGold)" stroke-width="2.1" stroke-linecap="round"/><path d="m18.7 13.5 2.2 6.1 6.1 2.2-6.1 2.2-2.2 6.1-2.2-6.1-6.1-2.2 6.1-2.2 2.2-6.1Z" fill="url(#lunoraGold)"/><path d="m36.5 7.5 1.1 3.1 3.1 1.1-3.1 1.1-1.1 3.1-1.1-3.1-3.1-1.1 3.1-1.1 1.1-3.1Z" fill="#f0d7a3"/><path d="M7 39c7.5-5.8 17.4-7.4 26-4.2" fill="none" stroke="#d8b77c" stroke-opacity=".45" stroke-width="1" stroke-linecap="round"/></svg></span><span><b>LUNORA</b><small>ASTRO · TAROT · MY WORLD</small></span></button>
      {telegramAuthStatus === 'error' ? <button className="telegram-session" type="button" onClick={() => setTelegramAuthRetry((value) => value + 1)} title={telegramAuthError || 'Повторить подключение'}>Повторить подключение ↻</button> : telegramAuthStatus === 'unavailable' ?
        <a className="telegram-session telegram-open" href="https://t.me/LunoraMysticBot" target="_blank" rel="noopener noreferrer">Telegram <ArrowUpRight size={15} aria-hidden="true"/></a>
        : <span className="telegram-session" aria-live="polite">{telegramAuthStatus === 'authenticated' ? 'Привет, ' + (userProfile?.name || telegramUser?.first_name || 'друг') : nav.loading}</span>}
      {telegramAuthStatus === 'error' && <span className="sr-only" role="alert">{telegramAuthError}</span>}
      {adminAllowed && <button className="history-shortcut" onClick={()=>setPage('admin')} aria-label="Админ-панель" title="Админ-панель"><LockKeyhole size={19}/></button>}
    </header>

    <div key={page} className="page-transition">
    <React.Suspense fallback={<p role="status">{nav.loading}</p>}>
    {['home', 'tarot', 'history'].includes(page) && <ResumeReadings claims={myClaims}
      onResume={resumeReading} disabled={paymentLoading} error={reservationError}
      retry={() => setReservationRetry(value => value + 1)}/>}
    {page==='universe'&&<Universe profile={userProfile} access={access} navigate={setPage} buy={buy} allowed={allowed}
      redeem={loadAccess} busy={updating} refresh={()=>loadAccess('',true)} palette={allowed('u_deck')?palette:''}
      choose={tone=>{setPalette(tone);cacheValue(accountKey('lunora-palette'),tone)}}/>}
    {page === 'home' && <main className="home-page">
      <button className="universe-link" onClick={()=>setPage('universe')}><span><b>Твой 2027 год</b><small>13 карт · Годовой расклад и подарки</small></span><ChevronRight/></button>
      <LunoraToday dailyCard={dailyReading?.cards?.[0]} locale={locale} initData={telegramInitData} apiBase={API_BASE} showReminderTest={adminAllowed} onReminderTest={sendReminderTest} reminderTestSending={reminderTestSending} onMoonCalendar={()=>setPage('moon')} dailyUsed={dailyUsed} onDaily={openDaily} onAstro={()=>setPage('astro')} onHoroscopes={()=>setPage('horoscopes')} onJournal={()=>setPage('history')} profile={userProfile} reminder={reminderSettings} reminderSaving={reminderSaving} onReminderToggle={(enabled)=>saveReminderSettings(enabled)} onReminderTimeChange={(time)=>saveReminderSettings(reminderSettings.enabled,time)}/>
    </main>}
    {page === 'tarot' && <SpaceHub locale={locale} kind="tarot" onNavigate={setPage} onBack={()=>setPage('home')} counts={{history:historyItems.length,favorites:historyItems.filter((item)=>item.isFavorite).length}}/>}
    {page === 'world' && <SpaceHub locale={locale} kind="world" onNavigate={(target)=>{if(target==='mood'){setPage('home');window.setTimeout(()=>document.querySelector('.today-mood-card')?.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'center'}),120);return;}if(target==='streak')refreshStreak();setPage(target);}} onBack={()=>setPage('home')} profile={userProfile} counts={{streakAvailable:true}}/>}
    {page === 'more' && <SpaceHub locale={locale} kind="more" onNavigate={(target)=>{if(target==='wheel'){setWheelResult(null);refreshWheel();}if(target==='streak')refreshStreak();setPage(target);}} onBack={()=>setPage('home')} adminAllowed={adminAllowed}/>}
    {page === 'moon' && <MoonCalendar locale={locale} onBack={()=>setPage('home')}/>}
    {page === 'people' && <MyPeople locale={locale} onBack={()=>setPage('home')} initData={telegramInitData}/> }
    {page === 'quests' && <CosmicQuests locale={locale} initData={telegramInitData} apiBase={API_BASE} onBack={()=>setPage('home')} onDaily={openDaily} onMood={()=>{setPage('home');window.setTimeout(()=>{const target=document.querySelector('.today-mood-card');target?.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'center'});},120);}} onMoon={()=>setPage('moon')} dailyUsed={dailyUsed} readingCount={historyItems.length} currentStreak={streakData.currentStreak} hasProfile={Boolean(userProfile?.zodiacSign)}/> }
    {page === 'timeline' && <CosmicTimeline onBack={()=>setPage('home')} onOpenReading={(reading)=>{setActiveReading(reading);setSpread(spreads.find((item)=>item.id===reading.spread)||spreads[0]);setPage('result');}} historyItems={historyItems} profile={userProfile} locale={locale}/>}
    {page === 'collections' && <ReadingCollections onBack={()=>setPage('home')} readings={historyItems.filter((item)=>item.isFavorite)} busyId={favoriteSavingId} onToggleFavorite={toggleReadingFavorite} onOpenReading={(reading)=>{setActiveReading(reading);setSpread(spreads.find((item)=>item.id===reading.spread)||spreads[0]);setPage('result');}}/>}
    {page === 'library' && <TarotLibrary locale={locale} deck={deck} cardArt={cardArt} assetBase={CARD_ASSET_BASE} getMeaning={getMeaning} onBack={()=>setPage('tarot')}/>}
    {page === 'academy' && <TarotAcademy locale={locale} deck={deck} cardArt={cardArt} assetBase={CARD_ASSET_BASE} getMeaning={getMeaning} initData={telegramInitData} apiBase={API_BASE} onBack={()=>setPage('tarot')} onUseCustomSpread={(item)=>{begin(item);}} onSubscribe={()=>purchaseCatalogProduct('mystic_plus')}/>}
    {page === 'settings' && <ProfileSettings readings={historyItems} locale={locale} initData={telegramInitData} onLocaleChange={changeLocale} profile={userProfile} telegramUser={telegramUser} authStatus={telegramAuthStatus} creditBalance={creditBalance} subscription={subscription} reminder={reminderSettings} reminderSaving={reminderSaving} onReminderToggle={(enabled)=>saveReminderSettings(enabled)} onReminderTimeChange={(time)=>saveReminderSettings(reminderSettings.enabled,time)} onSave={saveProfileSettings} onCancelSubscription={cancelMysticPlus} onBack={()=>setPage('more')}/>}


    {page === 'astro' && <AstroExplorer premium={{allowed,buy}} locale={locale} onBack={()=>setPage('home')} onPurchase={purchaseCatalogProduct} paymentLoading={paymentLoading} adminAllowed={adminAllowed} initData={telegramInitData}/>}
    {page === 'dreams' && <DreamInterpreter locale={locale} subscription={subscription} onSubscribe={()=>purchaseCatalogProduct('mystic_plus')} onBack={()=>setPage('world')}/>}
    {page === 'horoscopes' && <HoroscopeCenter locale={locale} profile={userProfile} initData={telegramInitData} apiBase={API_BASE} onBack={()=>setPage('world')} onPurchase={purchaseCatalogProduct} paymentLoading={paymentLoading} paymentCatalog={paymentCatalog} subscription={subscription}/>}

    {page === 'spreads' && <main className="content-page">
      <button className="back-link" onClick={()=>setPage('tarot')}><ArrowLeft size={16}/> {nav.tarot}</button>
      <p className="eyebrow">ТАРО</p><h2>Выбери <span>расклад</span></h2>
      <p className="muted intro">Одна карта для короткой подсказки или несколько для подробного разбора.</p>
      <div className="spread-list">{spreads.map(s=><button className="spread-card" key={s.id} onClick={()=>s.id === 'daily' ? openDaily() : begin(s)}><span className="spread-symbol"><SpreadIcon name={s.icon}/></span><span className="spread-info"><small>{s.tag}</small><b>{s.title}</b><em>{s.subtitle}</em><i>{s.count} {s.count===1?'карта':s.count===3?'карты':'карт'} · {s.id === 'daily' ? (dailyUsed ? 'в истории' : 'бесплатно') : baseReadingPrice != null ? 'от ' + baseReadingPrice + ' Stars' : 'цена в Telegram'}</i></span><ChevronRight className="spread-arrow" size={18}/></button>)}</div>
    </main>}

    {page === 'offers' && <main className="content-page offers-page">
      <button className="back-link" onClick={()=>setPage('home')}><ArrowLeft size={16}/> На главную</button>
      <p className="eyebrow">ТВОИ ВОЗМОЖНОСТИ</p><h2>Больше глубины.<br/><span>Больше открытий.</span></h2>
      <p className="muted intro">Выбирай формат услуги. Доступные цены и варианты оплаты загружаются из единого каталога LUNORA.</p>
      <section className="offer-section"><div className="offer-heading"><BookOpen size={18}/><b>Тематические расклады</b></div>
        <p className="tiny-note">Выбери тему — затем укажи вопрос и глубину толкования. Итоговая стоимость берётся из актуального каталога оплаты.</p>
        <div className="offer-card"><div><small>ОТНОШЕНИЯ</small><b>Любовь и отношения</b><p>Три карты: чувства, динамика связи и возможное направление отношений.</p><button className="secondary-btn full" onClick={() => begin({ ...spreads.find((item) => item.id === 'love'), title: 'Расклад на пару' })}>Выбрать расклад</button></div><strong>от {paymentCatalog.find((item) => item.code === 'reading_50')?.amount ?? '—'} <Stars size={13}/></strong></div>
        <div className="offer-card"><div><small>ПУТЬ И ВРЕМЯ</small><b>Прошлое · Настоящее · Будущее</b><p>Три карты: что привело к ситуации, что происходит сейчас и куда ведёт выбранный путь.</p><button className="secondary-btn full" onClick={() => begin(spreads.find((item) => item.id === 'past'))}>Выбрать расклад</button></div><strong>от {paymentCatalog.find((item) => item.code === 'reading_50')?.amount ?? '—'} <Stars size={13}/></strong></div>
        <div className="offer-card"><div><small>ГЛУБОКИЙ АНАЛИЗ</small><b>Кельтский крест</b><p>Десять карт для подробного символического разбора ситуации, влияний и возможных решений.</p><button className="secondary-btn full" onClick={() => begin(spreads.find((item) => item.id === 'cross'))}>Выбрать расклад</button></div><strong>от {paymentCatalog.find((item) => item.code === 'reading_50')?.amount ?? '—'} <Stars size={13}/></strong></div>
      </section>
      <section className="offer-section"><div className="offer-heading"><Gem size={18}/><b>Пакеты раскладов</b></div>
        <div className="bundle-grid">{[
          { code: 'bundle_3', label: 'НАЧАЛО', count: 3, unit: 45 },
          { code: 'bundle_5', label: 'ВЫГОДНО', count: 5, unit: 40 },
          { code: 'bundle_10', label: 'МАКСИМУМ', count: 10, unit: 35, featured: true },
        ].map((bundle) => {
          const product = paymentCatalog.find((item) => item.code === bundle.code);
          return <div className={`bundle-card ${bundle.featured ? 'featured' : ''}`} key={bundle.code}>
            <small>{bundle.label}</small><b>{bundle.count} раскладов</b>
            <strong>{product ? product.amount : '—'} <Stars size={13}/></strong>
            <em>{bundle.unit} Stars за расклад</em>
            <button className="secondary-btn full" onClick={() => purchaseCatalogProduct(bundle.code)} disabled={paymentLoading || !product || telegramAuthStatus !== 'authenticated'}>{paymentLoading ? 'Обрабатываем…' : 'Купить пакет'}</button>
          </div>;
        })}</div>
        <p className="tiny-note">Способ оплаты: Telegram Stars. Покупка зачисляется на баланс после подтверждения платежа.</p>
      </section>
      <section className="plus-card"><div className="plus-top"><Crown size={22}/><span>MYSTIC PLUS</span></div><h3>Твоя личная подписка</h3><p>Для тех, кто хочет возвращаться к картам регулярно и глубже изучать свои вопросы.</p><ul><li>1 расклад каждый день</li><li>Расширенные толкования</li><li>Эксклюзивные тематические расклады</li><li>Расширенная история раскладов</li><li>Особые оформления</li></ul><div className="plus-price">299 <small>Stars / месяц</small></div>{subscription?.active ? <div className="subscription-active">
          <b>Подписка активна</b>
          <span>{subscription.dailyAvailable ? 'Сегодняшний расклад доступен' : 'Сегодняшний расклад уже использован'}</span>
          <small>Действует до {new Date(subscription.expiresAt).toLocaleDateString('ru-RU')} · подписка продлевается автоматически</small>
        </div> : <button className="primary-btn full" onClick={startMysticPlusSubscription} disabled={paymentLoading || telegramAuthStatus !== 'authenticated'}>
          <Crown size={16}/> {paymentLoading ? 'Подключаем подписку…' : 'Оформить за 299 Stars / месяц'}
        </button>}</section>
      <p className="tiny-note">MYSTIC PLUS включает один расклад в день в течение оплаченного периода. Неиспользованный дневной расклад не переносится.</p>
    </main>}

    {page === 'wheel' && <main className="content-page wheel-page">
      <button className="back-link" onClick={()=>setPage('home')}><ArrowLeft size={16}/> На главную</button>
      <p className="eyebrow">ТВОЙ МОМЕНТ УДАЧИ</p><h2>Колесо <span>фортуны</span></h2>
      <p className="muted intro">Каждый день — одна бесплатная попытка. Получай дополнительные вращения за активность в LUNORA.</p>
      <div className="wheel-counts">
        <div><strong>{wheelData.dailyAvailable ? '1' : '0'}</strong><small>Ежедневная</small></div>
        <div><strong>{wheelData.bonusSpins}</strong><small>Бонусные</small></div>
        <div><strong>{wheelData.rewards.filter((r)=>r.type==='discount').length}</strong><small>Скидки</small></div>
      </div>
      <div className="fortune-wheel-wrap">
        <div className="wheel-pointer"></div>
        <div className="fortune-wheel" style={{ transform: `rotate(${wheelRotation}deg)` }}>
          <div className="wheel-center"><Sparkles size={27}/><small>LUNORA</small></div>
          <span className="wheel-label label-1">10%</span><span className="wheel-label label-2">15%</span>
          <span className="wheel-label label-3">20%</span><span className="wheel-label label-4">30%</span>
          <span className="wheel-label label-5">50%</span><span className="wheel-label label-6">STANDARD</span>
          <span className="wheel-label label-7">DEEP</span><span className="wheel-label label-8">PREMIUM</span>
        </div>
      </div>
      <button className="primary-btn full wheel-spin-btn" onClick={spinFortuneWheel} disabled={wheelSpinning || (!wheelData.dailyAvailable && wheelData.bonusSpins < 1) || telegramAuthStatus !== 'authenticated'}>
        <RotateCcw size={17}/>{wheelSpinning ? 'Колесо вращается…' : (wheelData.dailyAvailable || wheelData.bonusSpins > 0) ? 'Крутить колесо' : 'Попытки закончились'}
      </button>
      {wheelResult && !wheelSpinning && <div className="wheel-result">
        <span className="eyebrow">ТВОЙ ВЫИГРЫШ</span>
        <b>{wheelResult.type === 'discount' ? `Скидка ${wheelResult.value}%` : `Бесплатный ${wheelResult.value===50?'Standard':wheelResult.value===99?'Deep':'Premium'} расклад!`}</b>
        <small>{wheelResult.type === 'discount' ? 'Скидка автоматически применится к следующему платному раскладу и действует 7 дней.' : 'Расклад добавлен к твоим бесплатным кредитам. Его можно использовать в любое время.'}</small>
      </div>}
      <section className="wheel-tasks">
        <div className="offer-heading"><Gift size={18}/><b>Как получить попытки</b></div>
        <div className="wheel-task-row"><div><b>Открой карту дня</b><small>Получишь +1 попытку за первый расклад дня</small></div><strong>{wheelData.dailyTaskDone ? 'Выполнено' : '+1'}</strong></div>
        <div className="wheel-task-row"><div><b>Пригласи друга</b><small>+1 попытка за каждого друга после его первой покупки</small></div><button onClick={()=>setPage('referral')}>Пригласить</button></div>
      </section>
      <section className="wheel-rewards">
        <div className="offer-heading"><Stars size={18}/><b>Мои награды</b></div>
        {wheelData.rewards.length === 0 ? <p className="muted">Здесь появятся твои скидки и выигранные расклады.</p> : wheelData.rewards.map((reward)=><div className="wheel-reward-row" key={reward.id}>
          <span>{reward.type==='discount' ? <BadgeCheck size={18}/> : <Gift size={18}/>}</span>
          <div><b>{reward.type==='discount' ? `Скидка ${reward.value}%` : `Бесплатный расклад · ${reward.value===50?'Standard':reward.value===99?'Deep':'Premium'}`}</b><small>{reward.type==='discount' ? `До ${new Date(reward.expiresAt).toLocaleDateString('ru-RU')}` : 'Добавлен в баланс раскладов'}</small></div>
        </div>)}
      </section>
      <p className="tiny-note">Вероятность скидки — 80%, бесплатного расклада — 20%. Скидки не суммируются и действуют 7 дней. Результат определяется сервером.</p>
    </main>}
    {page === 'streak' && <main className="content-page streak-page">
      <button className="back-link" onClick={()=>setPage('home')}><ArrowLeft size={16}/> На главную</button>
      <p className="eyebrow">ВОЗВРАЩАЙСЯ К СЕБЕ КАЖДЫЙ ДЕНЬ</p><h2>Твоя <span>серия</span></h2>
      <p className="muted intro">Отмечайся каждый день, собирай бонусы и открывай награды за постоянство.</p>
      <div className="streak-score"><div className="streak-flame"><Flame size={34}/></div><strong>{streakData.currentStreak}</strong><span>дней подряд</span><small><Trophy size={13}/> Лучшая серия: {streakData.longestStreak} дней</small></div>
      <button className="primary-btn full streak-claim-btn" onClick={claimStreakReward} disabled={streakLoading || streakData.claimedToday || telegramAuthStatus !== 'authenticated'}><Gift size={17}/>{streakLoading ? 'Получаем награду…' : streakData.claimedToday ? 'Сегодня уже получено' : 'Забрать награду за сегодня'}</button>
      <p className="streak-reward-hint">{streakData.claimedToday ? 'Возвращайся завтра, чтобы продолжить серию.' : 'За ежедневный вход: +1 попытка колеса удачи.'}</p>
      <section className="streak-calendar"><div className="offer-heading"><CalendarDays size={18}/><b>Календарь активности · 30 дней</b></div><div className="streak-calendar-grid">{getRecentUtcDays().map((day)=><div key={day} className={'streak-day ' + (streakData.calendar.includes(day) ? 'checked' : '')} title={day}><span>{new Date(day + 'T00:00:00Z').getUTCDate()}</span></div>)}</div><div className="streak-legend"><span><i className="checked-dot"/> День с наградой</span><span><i/> Нет отметки</span></div></section>
      <section className="streak-milestones"><div className="offer-heading"><Trophy size={18}/><b>Награды за серию</b></div>
        <div className={'streak-milestone ' + (streakData.currentStreak >= 3 ? 'reached' : '')}><b>3 дня</b><span>+1 бесплатный расклад</span><small>{streakData.currentStreak >= 3 ? 'Этап достигнут' : `Осталось ${Math.max(0, 3 - streakData.currentStreak)} дн.`}</small></div>
        <div className={'streak-milestone ' + (streakData.currentStreak >= 7 ? 'reached' : '')}><b>7 дней</b><span>+2 бесплатных расклада</span><small>{streakData.currentStreak >= 7 ? 'Этап достигнут' : `Осталось ${Math.max(0, 7 - streakData.currentStreak)} дн.`}</small></div>
        <div className={'streak-milestone ' + (streakData.currentStreak >= 14 ? 'reached' : '')}><b>14 дней</b><span>+3 бесплатных расклада</span><small>{streakData.currentStreak >= 14 ? 'Этап достигнут' : `Осталось ${Math.max(0, 14 - streakData.currentStreak)} дн.`}</small></div>
        <div className={'streak-milestone ' + (streakData.currentStreak >= 30 ? 'reached' : '')}><b>30 дней</b><span>+5 бесплатных раскладов</span><small>{streakData.currentStreak >= 30 ? 'Этап достигнут' : `Осталось ${Math.max(0, 30 - streakData.currentStreak)} дн.`}</small></div></section>
      <section className="streak-milestones"><div className="offer-heading"><Gift size={18}/><b>Последние награды</b></div>{streakData.rewards.length ? streakData.rewards.map((reward,index)=><div className="streak-reward-row" key={index}><b>{reward.days} дней</b><span>+{reward.credits} раскл.</span><small>{new Date(reward.createdAt).toLocaleDateString('ru-RU')}</small></div>) : <p className="muted">Награды за серии появятся здесь после достижения 3 дней.</p>}</section>
      <p className="tiny-note">Серия рассчитывается по UTC. Если пропустить целый день, счётчик серии начнётся заново. Награды за этап начисляются один раз за каждую серию.</p>
    </main>}
    {page === 'question' && <main className="content-page reading-page">
      <button className="back-link" onClick={()=>setPage('spreads')}><ArrowLeft size={16}/> К раскладам</button>
      <ReadingSteps step={0}/>
      <h2>{spread.title}</h2>
      <QuestionField question={question} setQuestion={setQuestion} daily={spread.id === 'daily'}/>
      {currentClaim ? <p className="claimed-info">Расклад уже активирован. Повторная оплата не нужна.</p> : <>
      {spread.id !== 'daily' && <ReadingOptions tier={readingTier} setTier={setReadingTier} catalog={paymentCatalog} disabled={paymentLoading || promoApplying}/>}
      {spread.id !== 'daily' && !adminAllowed && <details className="promo-disclosure">
        <summary>{appliedPromo?.type === 'discount' ? 'Промокод применён' : 'Есть промокод?'}</summary>
        <div style={{ display: 'flex', gap: 8, alignItems: 'stretch' }}>
          <input value={promoCodeInput} onChange={e=>setPromoCodeInput(e.target.value.toUpperCase().replace(/\s/g,''))} placeholder="Введи промокод" maxLength={32} aria-label="Промокод" style={{ minWidth: 0, flex: 1, borderRadius: 12, padding: '12px', color: 'inherit', background: 'rgba(255,255,255,.06)', border: '1px solid rgba(210,185,225,.2)' }} />
          <button className="secondary-btn" onClick={applyPromoCode} disabled={promoApplying || !promoCodeInput.trim() || telegramAuthStatus !== 'authenticated'}>{promoApplying ? 'Проверяем…' : 'Применить'}</button>
        </div>
        {promoError && <p role="alert" style={{ color: '#ffb2b2', marginBottom: 0 }}>{promoError}</p>}
        {appliedPromo?.type === 'discount' && <p style={{ color: '#b8e4c5', marginBottom: 0 }}>Промокод {appliedPromo.code} применён: скидка {appliedPromo.value}%.</p>}
      </details>}
      </>}
      {!currentClaim && matchingClaim && <ResumeReadings claims={[matchingClaim]} onResume={resumeReading} disabled={paymentLoading}/>}
      <div className="reading-total" aria-live="polite">
        <span>{spread.id === 'daily' ? 'Одна карта в день' : 'К оплате'}</span>
        <strong>{spread.id === 'daily' ? 'Бесплатно' : currentClaim ? 'Уже активирован' : useSubscriptionDeep ? 'По подписке' : useStandardCredit ? 'С баланса' : finalPrice == null ? '—' : finalPrice + ' Stars'}</strong>
      </div>
      <button className="primary-btn full" onClick={spread.id === 'daily' || currentClaim ? () => makeDeck(currentClaim) : startPaidReading} disabled={paymentLoading || promoApplying}>
        {spread.id === 'daily' || included || currentClaim ? <Sparkles size={17}/> : <LockKeyhole size={16}/>}
        {spread.id === 'daily' ? 'Перейти к карте' : currentClaim ? 'Продолжить расклад' : paymentLoading ? 'Подготовка…' : useSubscriptionDeep ? 'Использовать подписку' : useStandardCredit ? 'Использовать расклад' : matchingClaim ? 'К оплате нового расклада' : 'Перейти к оплате'}
        <ChevronRight size={17}/>
      </button>
      {spread.id !== 'daily' && !currentClaim && <p className="tiny-note">{included ? 'Новая оплата не потребуется.' : 'Итоговую сумму ты увидишь в Telegram перед подтверждением оплаты.'}</p>}
    </main>}

    {page === 'draw' && <main className="content-page draw-page">
      <ReadingSteps step={1}/>
      <h2>{cards.length === 1 ? 'Открой карту' : 'Открой карты'}</h2>
      <p className="muted intro" role="status">{revealed.length === cards.length ? 'Готовим толкование…' : cards.length === 1 ? 'Коснись карты, чтобы увидеть послание дня.' : `Открыто карт · ${revealed.length} из ${cards.length}`}</p>
      {question && <div className="question-quote">«{question}»</div>}
      {cards.length > 1 && <div className="draw-track" aria-hidden="true">{cards.map((_,i) =>
        <i key={i} className={revealed.includes(i) ? 'opened' : ''}/>)}</div>}
      <div className="draw-grid" data-count={cards.length}>{cards.map((c,i)=>{
        const open = revealed.includes(i);
        const title = localizeTarotCardName(c.name, locale);
        return <button key={i} className={'tarot-card '+(open?'flipped':'')} aria-disabled={open}
          aria-label={(positions[i] || 'Карта '+(i+1)) + (open ? ' · '+title : ' · открыть')} onClick={()=>reveal(i)}>
          <div className="card-inner">
            <div className="card-back"><CardBack/></div>
            <div className="card-front" aria-hidden={!open}><CardImage className="tarot-art" src={c.image}/><b>{title}</b><small>{c.en}</small></div>
          </div>
        </button>;
      })}</div>
    </main>}

    {page === 'result' && activeReading && <main className="content-page result-page">
      {activeReading.spread==='annual'||allowed('u_pdf')?<div className="universe-tools">
        <button onClick={async()=>{try{
          const {exportPdf}=await import('./readingPdf.js');
          exportPdf(activeReading,getMeaning,getPositionMeaning,getReadingSummary(activeReading));
        }catch{alert('Не удалось создать PDF. Используй печать.')}}}>Скачать PDF</button>
        <button onClick={()=>window.print()}>Печать</button>
        <small>Файл PDF не включает вопрос и личные заметки.</small>
      </div>:buy('u_pdf','Экспорт PDF для всех раскладов')}
      <ReadingSteps step={2}/>
      <h2>{activeReading.title}</h2>
      <p className="muted intro">{activeReading.date}</p>
      {activeReading.question && <div className="question-quote">«{activeReading.question}»</div>}
      <ReadingGallery key={activeReading.id} getMeaning={getMeaning} reading={activeReading} positions={positions} locale={locale}/>
      <div className="result-jumps">
        <button onClick={()=>document.getElementById('summary')?.focus()}>Общий итог</button>
        <button onClick={()=>document.getElementById('notes')?.focus()}>Личная заметка</button>
      </div>
      <div className="result-cards">{activeReading.cards.map((c,i)=><div className="result-card" key={i} tabIndex={-1} id={`card-meaning-${i}`}><div className="result-card-copy"><small className="position-label">{c.positionLabel || positions[i] || 'Позиция '+(i+1)}</small><b>{localizeTarotCardName(c.name, locale)}</b><p className="card-meaning">{localizeTarotCardMeaning(c.name, locale) || getMeaning(c.name)}</p><p className="position-meaning">{getPositionMeaning(c, activeReading.spread, i)}</p>{activeReading.tier >= 99 && <p className="position-meaning"><b>Дополнительный фокус:</b> {getCardFocus(c.name)}</p>}</div></div>)}</div>
      <div id="summary" tabIndex={-1} className="interpretation"><span className="eyebrow">ОБЩИЙ ИТОГ РАСКЛАДА</span><p>{getReadingSummary(activeReading).theme}</p><p>{getReadingSummary(activeReading).spreadNote}</p><div className="advice"><b><Sparkles size={15}/> Совет расклада</b><p>{getReadingSummary(activeReading).advice}</p></div>
        {activeReading.tier >= 99 && <section className="tier-insight-block"><span className="eyebrow">СВЯЗИ И ПОВТОРЯЮЩИЕСЯ ТЕМЫ</span>{getTierInsights(activeReading).patterns.map((item,index)=><p key={index}>{item}</p>)}{getTierInsights(activeReading).connections.length > 0 && <><b>Как карты взаимодействуют</b>{getTierInsights(activeReading).connections.map((item,index)=><p key={index}>{item}</p>)}</>}</section>}
        {activeReading.tier >= 149 && <section className="tier-insight-block"><span className="eyebrow">РАСШИРЕННЫЙ РАЗБОР PREMIUM</span><div className="advice"><b>Практический следующий шаг</b><p>{getTierInsights(activeReading).nextStep}</p></div><b>Два сценария для наблюдения</b>{getTierInsights(activeReading).scenarios.map((item,index)=><p key={index}>{item}</p>)}<b>Вопросы для личного дневника</b>{getTierInsights(activeReading).prompts.map((item,index)=><p key={index}>{index+1}. {item}</p>)}</section>}
        <small className="reading-disclaimer">Это символическая интерпретация для самоанализа, а не гарантированное предсказание. Расклад не предсказывает гарантированный исход и не заменяет проверку фактов.</small></div>
      <section className="lunora-share-card">
        <span className="eyebrow">LUNORA · YOUR PERSONAL COSMOS</span>
        <div className="lunora-share-orbit"><Moon size={25}/><i/></div>
        <small>МОЙ РАСКЛАД · {activeReading.title}</small>
        <h3>{activeReading.cards.slice(0,3).map(card=>card.name).join(' · ')}</h3>
        <p>{getReadingSummary(activeReading).theme}</p>
        <div className="lunora-share-footer">Символическая подсказка для самоанализа</div>
        {activeReading.question && <label className="share-consent">
          <input type="checkbox" checked={includeQuestion} onChange={event => setIncludeQuestion(event.target.checked)}/>
          Добавить мой вопрос в историю Telegram
        </label>}
        <div className="lunora-share-actions">
          <button className="lunora-share-button" type="button" onClick={()=>shareLunoraStory({
          type: 'tarot',
          eyebrow: 'МОЙ РАСКЛАД · ' + activeReading.title,
          title: 'Послание карт',
          subtitle: includeQuestion && activeReading.question ? 'Вопрос: ' + activeReading.question : 'Символическая подсказка для самоанализа',
          points: activeReading.cards.slice(0, 5).map((card, index) => ({ label: card.positionLabel || positions[index] || ('Карта ' + (index + 1)), value: card.name })),
          message: getReadingSummary(activeReading).theme + ' ' + getReadingSummary(activeReading).advice,
          footer: 'Символическая интерпретация · Не гарантированное предсказание'
        })}>
            <Share2 size={16}/> В историю Telegram
          </button>
        </div>
      </section>
      <button className="secondary-btn full" onClick={()=>toggleReadingFavorite(activeReading)} disabled={!guest && (favoriteSavingId===String(activeReading.id) || typeof activeReading.id === 'number' || !telegramInitData)}><Star size={16}/>{favoriteSavingId===String(activeReading.id) ? 'Сохраняем…' : activeReading.isFavorite ? 'Убрать из избранного' : 'Сохранить в избранное'}</button>
      <button className="primary-btn full" onClick={()=>setPage('spreads')}><Plus size={17}/> Новый расклад</button>
      <section id="notes" tabIndex={-1} className="journal-note-panel">
        <span className="eyebrow">ЛИЧНАЯ ЗАМЕТКА</span>
        <p>Какая мысль осталась после расклада? Что хочется попробовать?</p>
        {guest && <p>Заметка будет видна в этом браузере на устройстве. В Telegram она не отправляется.</p>}
        <textarea aria-label="Личная заметка" value={noteDraft} maxLength={2000}
          disabled={noteSaving || (!guest && typeof activeReading.id === 'number')}
          onChange={event => { setNoteStatus(''); setNoteDraft(event.target.value); }} placeholder="Мои наблюдения и мысли…"/>
        <small>{noteDraft.length}/2000</small>
        <button className="secondary-btn full" onClick={savePersonalNote}
          disabled={noteSaving || (!guest && typeof activeReading.id === 'number')}>
          {noteSaving ? 'Сохраняем…' : 'Сохранить заметку'}
        </button>
        <div role="status">{noteStatus}</div>
      </section>
      <button className="secondary-btn full" onClick={()=>setPage('history')}>Моя история</button>
    </main>}

    {page === 'admin' && adminAllowed && <AdminPanel initData={telegramInitData} onBack={()=>setPage('home')} />}

    {page === 'referral' && <main className="content-page referral-page">
      <button className="back-link" onClick={()=>setPage('home')}><ArrowLeft size={16}/> На главную</button>
      <div className="referral-hero-icon"><Gift size={34} strokeWidth={1.35}/></div>
      <p className="eyebrow">ПОДАРКИ ЗА ДРУЖБУ</p>
      <h2>Пригласи <span>друга</span></h2>
      <p className="muted referral-lead">Делись тайнами — получай расклады бесплатно!</p>
      <p className="referral-copy">Отправь другу свою ссылку. Когда он впервые оплатит любой расклад, тебе автоматически начислится один бесплатный расклад. Повторные покупки друга не нужны — бонус за него даётся только один раз.</p>
      <div className="referral-reward"><div className="reward-icon"><Gift size={25}/></div><div><b>1 приглашённый друг = 1 бесплатный расклад</b><small>Бонус можно потратить на любой расклад, даже на «Кельтский крест».</small></div></div>
      <div className="referral-stats">
        <div><Users size={19}/><strong>{referralData?.invitedCount ?? '—'}</strong><small>Приглашено</small></div>
        <div><BadgeCheck size={19}/><strong>{referralData?.convertedCount ?? '—'}</strong><small>Первая покупка</small></div>
        <div><Sparkles size={19}/><strong>{referralData?.rewardsCount ?? '—'}</strong><small>Бонусов получено</small></div>
      </div>
      <div className="referral-link-panel">
        <span className="eyebrow">ТВОЯ ЛИЧНАЯ ССЫЛКА</span>
        <div className="referral-link-placeholder">{referralData?.link || (telegramAuthStatus === 'authenticated' ? 'Загружаем ссылку…' : 'Открой приложение через Telegram')}</div>
        <button className="primary-btn full" disabled={!referralData?.link} onClick={async ()=>{try { await navigator.clipboard.writeText(referralData.link); alert('Ссылка скопирована!'); } catch { alert(referralData.link); }}}><Copy size={16}/> Скопировать ссылку</button>
        <button className="secondary-btn full" disabled={!referralData?.link} onClick={()=>{const shareUrl='https://t.me/share/url?'+new URLSearchParams({url:referralData.link,text:'Попробуй LUNORA — получи свой расклад Таро!'}); const tg=window.Telegram?.WebApp; if(tg?.openTelegramLink) tg.openTelegramLink(shareUrl); else window.open(shareUrl,'_blank','noopener,noreferrer');}}><Share2 size={16}/> Поделиться с другом</button>
      </div>
      <p className="referral-footnote">Бонус начисляется автоматически после первой успешной оплаты приглашённого друга. Один друг — один бонус. Самоприглашение и повторное начисление исключены.</p>
    </main>}

    {page === 'history' && <main className="content-page">
      <button className="back-link" onClick={()=>setPage('home')}><ArrowLeft size={16}/> На главную</button>
      <p className="eyebrow">ТВОЙ ЛИЧНЫЙ АРХИВ</p><h2>Дневник <span>Таро</span></h2>
      <p className="muted intro">{telegramAuthStatus === 'unavailable' ? 'Гостевые расклады хранятся в этом браузере.' : 'История раскладов и личные наблюдения.'}</p>
      <button className="secondary-btn full" onClick={()=>setPage('collections')}><Star size={15}/> Открыть избранные расклады · {historyItems.filter((item)=>item.isFavorite).length}</button>
      <div className="journal-stats">
        <div><strong>{journalInsights?.total ?? historyItems.length}</strong><small>Всего раскладов</small></div>
        <div><strong>{journalInsights?.lastSevenDays ?? '—'}</strong><small>За 7 дней</small></div>
        <div><strong>{journalInsights?.lastThirtyDays ?? '—'}</strong><small>За 30 дней</small></div>
      </div>
      {historyItems.length === 0 ? <div className="empty-state"><span><Moon size={42} strokeWidth={1.2}/></span><b>Здесь пока тихо</b><p>Твои расклады будут бережно храниться здесь.</p><button className="primary-btn" onClick={()=>setPage('spreads')}>Сделать первый расклад</button></div> :
        <ReadingArchive items={historyItems} locale={locale} onOpen={item => {
          setActiveReading(item);
          setSpread(spreads.find(s=>s.id===item.spread)||spreads[0]);
          setPage('result');
        }}/>}
      {journalInsights?.recurringCards?.length > 0 && <section className="journal-insights"><span className="eyebrow">ЧАСТО ВСТРЕЧАЮЩИЕСЯ КАРТЫ</span><div className="journal-card-tags">{journalInsights.recurringCards.map((card)=><span key={card.name}>{card.name}<b>×{card.count}</b></span>)}</div></section>}
      {journalInsights?.spreads && Object.keys(journalInsights.spreads).length > 0 && <section className="journal-insights"><span className="eyebrow">ТЕМЫ ТВОИХ ВОПРОСОВ</span>{Object.entries(journalInsights.spreads).sort((a,b)=>b[1]-a[1]).slice(0,4).map(([id,count])=><div className="journal-theme-row" key={id}><span>{spreads.find((item)=>item.id===id)?.title || id}</span><b>{count}</b></div>)}</section>}
    </main>}

    </React.Suspense>
    </div>

    {page !== 'admin' && <><nav className="bottom-nav" aria-label={nav.label}>
      {tabs.map(({ id, Icon, children }) => {
        const active = page === id || children.includes(page);
        return <button key={id} type="button" className={active ? 'active' : ''}
          aria-current={active ? 'page' : undefined}
          onClick={() => page === id ? window.scrollTo({ top: 0, behavior: 'instant' }) : setPage(id)}>
          <Icon size={21} aria-hidden="true"/><span>{nav[id]}</span>
        </button>;
      })}
    </nav>
    <footer><Sparkles size={11}/> LUNORA <span>·</span> {t(locale, 'tagline')}</footer></>}
    {enteringWorld && <WorldEntryScreen locale={locale}/>}
    {lunaGuidePending && !enteringWorld && <LunaGuide locale={locale} name={userProfile?.name || profileName} onClose={() => { try { localStorage.removeItem('lunora-luna-guide:' + (telegramUser?.id || 'new-user')); } catch {} setLunaGuidePending(false); }}/>}
  </div>;
}

const minorMeaning = {
  'Туз':'новый шанс и начало, которое стоит попробовать','Двойка':'необходимость выбрать направление или найти равновесие',
  'Тройка':'первые результаты, сотрудничество и развитие','Четвёрка':'стабильность, пауза и закрепление достигнутого',
  'Пятёрка':'напряжение, спор или опыт, который требует пересмотра','Шестёрка':'помощь, движение к более спокойному этапу и обмен',
  'Семёрка':'проверка терпения и необходимость оценить свои силы','Восьмёрка':'активные действия, практика и постепенное мастерство',
  'Девятка':'личный результат, зрелость и почти достигнутая цель','Десятка':'завершение цикла и последствия накопленных решений',
  'Паж':'любопытство, обучение и первые новости','Рыцарь':'движение, решительность и стремление добиться своего',
  'Королева':'зрелое понимание, чуткость и уверенное управление ситуацией','Король':'ответственность, опыт и способность принимать решения'
};
const suitMeaning = {
  'Кубков':'чувства, отношения, близость и эмоциональное состояние',
  'Пентаклей':'деньги, работа, привычки и материальная устойчивость',
  'Мечей':'мысли, разговоры, решения и сложные вопросы',
  'Жезлов':'энергия, идеи, амбиции и желание действовать'
};
const suitAdvice = {
  'Кубков':'Обрати внимание на чувства — свои и другого человека. Спокойный честный разговор может многое прояснить.',
  'Пентаклей':'Сделай практический шаг: проверь ресурсы, сроки и то, что действительно можно изменить.',
  'Мечей':'Отдели факты от догадок. Не торопись с выводами и проговори то, что осталось неясным.',
  'Жезлов':'Направь энергию в конкретное действие, но не распыляйся на слишком много целей сразу.'
};
function getMeaning(name) {
  const majors = {
    'Шут':'Новое начало, открытость и готовность попробовать неизвестное. Это шанс выйти из привычного сценария, сохранив здравый смысл.',
    'Маг':'У тебя уже есть часть нужных ресурсов и навыков. Важно перейти от намерений к конкретным действиям.',
    'Верховная Жрица':'Не вся информация пока открыта. Прислушайся к ощущениям, но не путай интуицию с тревожными догадками.',
    'Императрица':'Рост, забота, творчество и способность создавать комфорт. Дай отношениям или делу время развиваться.',
    'Император':'Порядок, границы и ответственность. Ситуации поможет чёткий план и спокойное решение.',
    'Иерофант':'Обучение, традиции и проверенные правила. Полезно прислушаться к опыту человека, которому доверяешь.',
    'Влюблённые':'Близость, партнёрство и важный выбор. Решение стоит принимать в согласии со своими ценностями.',
    'Колесница':'Продвижение благодаря дисциплине и выбранному направлению. Не распыляйся — определи цель и удерживай курс.',
    'Сила':'Терпение, мягкая уверенность и самообладание. Иногда бережный подход работает лучше давления.',
    'Отшельник':'Пауза, самостоятельное осмысление и поиск собственного ответа. Не обязательно решать всё под влиянием чужого мнения.',
    'Колесо Фортуны':'Поворот обстоятельств и смена этапа. Не всё можно контролировать, но можно выбрать свою реакцию.',
    'Справедливость':'Честность, баланс и последствия решений. Важно посмотреть на факты и признать свою часть ответственности.',
    'Повешенный':'Задержка или необходимость взглянуть на ситуацию иначе. Возможно, полезнее пересмотреть подход, чем усиливать давление.',
    'Смерть':'Завершение старого этапа и освобождение места для нового. Обычно это символ перемен, а не буквального события.',
    'Умеренность':'Восстановление равновесия, терпение и постепенное движение. Ищи устойчивый темп вместо крайностей.',
    'Дьявол':'Сильная привязанность, соблазн или повторяющийся шаблон. Заметь, что ограничивает свободу выбора.',
    'Башня':'Разрушение непрочной основы или внезапное осознание. Неприятная правда может стать началом более надёжного решения.',
    'Звезда':'Надежда, вдохновение и восстановление доверия. Маленькие последовательные шаги помогут вернуть ясность.',
    'Луна':'Неопределённость, страхи и неполная информация. Проверяй предположения и не принимай тревогу за доказательство.',
    'Солнце':'Ясность, радость, открытость и прилив сил. Замечай то, что получается, и не бойся проявляться.',
    'Суд':'Переоценка прошлого опыта и готовность начать следующий этап осознанно. Важно сделать выводы, а не застревать в сожалениях.',
    'Мир':'Завершение большого цикла, цельность и переход к новому уровню. Признай пройденный путь и определи следующий ориентир.'
  };
  if (majors[name]) return majors[name];
  const parts = name.split(' ');
  const suit = parts[parts.length - 1];
  const rank = parts.slice(0, -1).join(' ');
  if (minorMeaning[rank] && suitMeaning[suit]) {
    const focus = suit === 'Кубков' ? 'честно разобраться в переживаниях и не скрывать важные чувства' :
      suit === 'Пентаклей' ? 'оценить реальные возможности и укрепить практическую основу' :
      suit === 'Мечей' ? 'прояснить ситуацию, проверить факты и обдумать слова и действия' :
      'направить энтузиазм на конкретную цель и не терять инициативу';
    const base = minorMeaning[rank];
    return base.charAt(0).toUpperCase() + base.slice(1) + ' в сфере ' + suitMeaning[suit] + '. Карта предлагает ' + focus + '.';
  }
  return 'Карта предлагает спокойно изучить обстоятельства, свои мотивы и доступные варианты действий.';
}
function getPositionMeaning(card, spreadId, index) {
  const name = card.name;
  const suit = ['Кубков','Пентаклей','Мечей','Жезлов'].find(s => name.endsWith(' ' + s));
  const context = {
    daily:'Сегодня это может проявиться как главная тема дня. Заметь подходящие ситуации и используй подсказку осознанно.',
    love:['В этой позиции карта описывает твои чувства, ожидания и то, что ты приносишь в отношения.','Здесь карта указывает на то, что может оставаться невысказанным. Не делай выводов без разговора.','Это возможное направление развития отношений при нынешнем подходе, а не гарантия будущего.'],
    past:['Карта показывает опыт прошлого, который продолжает влиять на ситуацию.','Она описывает то, что происходит сейчас и требует внимания.','Это вероятная тенденция, если нынешние обстоятельства и решения сохранятся. Будущее не предопределено.'],
    money:['Карта описывает текущее положение дел и то, на что стоит посмотреть трезво.','Карта указывает на ресурс или возможность, которую можно изучить на практике.','Это рекомендация по дальнейшим действиям, а не обещание финансового результата.'],
    choice:['Карта показывает суть вопроса и то, что важно учесть перед выбором.','Этот путь может привести к описанному опыту, если ты выберешь его и будешь действовать соответствующим образом.','Альтернативный вариант показывает другой набор возможностей и сложностей.'],
    cross:['Это центральная тема ситуации — то, что лежит на поверхности.','Это препятствие или фактор, который пересекает твой путь.','Эта карта описывает основу ситуации и её глубинный фон.','Она указывает на недавний опыт, который привёл к нынешнему моменту.','Это то, к чему ситуация может двигаться в ближайшей перспективе.','Карта показывает твоё отношение, ожидания или внутреннее состояние.','Она описывает влияние окружения и обстоятельств вокруг тебя.','Здесь отражаются надежды, опасения и то, чего ты ждёшь от ситуации.','Карта показывает внешнюю динамику или то, что может проявиться дальше.','Это вероятный итог при сохранении нынешнего курса, а не неизбежное предсказание.']
  };
  if (card.positionPrompt) return card.positionPrompt;
  const line = Array.isArray(context[spreadId]) ? context[spreadId][index] : context[spreadId];
  return line || ('В этой позиции карта помогает рассмотреть ' + (suit ? suitMeaning[suit] : 'главную тему ситуации') + ' с дополнительной стороны.');
}
function getReadingSummary(reading) {
  const cards = reading.cards || [];
  const majorNames = new Set(['Шут','Маг','Верховная Жрица','Императрица','Император','Иерофант','Влюблённые','Колесница','Сила','Отшельник','Колесо Фортуны','Справедливость','Повешенный','Смерть','Умеренность','Дьявол','Башня','Звезда','Луна','Солнце','Суд','Мир']);
  const majors = cards.filter(c => majorNames.has(c.name)).length;
  const suitCounts = {};
  cards.forEach(c => {
    const suit = Object.keys(suitMeaning).find(s => c.name.endsWith(' ' + s));
    if (suit) suitCounts[suit] = (suitCounts[suit] || 0) + 1;
  });
  const leadingSuit = Object.entries(suitCounts).sort((a,b)=>b[1]-a[1])[0]?.[0];
  const theme = leadingSuit ? 'В раскладе особенно заметна тема «' + suitMeaning[leadingSuit] + '». ' + suitAdvice[leadingSuit] :
    majors >= Math.ceil(cards.length / 2) ? 'В раскладе много старших арканов. Это подчёркивает значимость периода и крупных жизненных тем, к которым стоит отнестись осознанно.' :
    'Карты затрагивают несколько сторон ситуации. Постарайся увидеть не отдельные события, а связь между чувствами, обстоятельствами и действиями.';
  const spreadNote = {
    daily:'Главная подсказка дня — не воспринимать карту как приговор, а использовать её как повод заметить важную тему.',
    love:'В отношениях особенно важны взаимность, ясность намерений и возможность спокойно говорить о том, что обычно остаётся между строк.',
    past:'Связка прошлого, настоящего и будущего показывает направление изменений. Будущее здесь — вероятное развитие, а не неизбежный исход.',
    money:'В вопросах работы и денег полезно соединить амбиции с расчётом: проверить ресурсы, условия и следующий реалистичный шаг.',
    choice:'Сравни оба пути не только по желаемому результату, но и по цене, усилиям и тому, насколько каждый вариант соответствует твоим ценностям.',
    cross:'Кельтский крест показывает ситуацию с разных сторон: от её основы и препятствий до возможного развития. Смотри на него как на карту для размышления, а не как на жёсткий прогноз.'
  }[reading.spread] || 'Общий рисунок расклада помогает взглянуть на вопрос шире и заметить связи между отдельными картами.';
  const advice = leadingSuit ? suitAdvice[leadingSuit] :
    majors > 0 ? 'Выдели один главный вывод и преврати его в небольшой, выполнимый шаг. Не нужно решать всё сразу.' :
    'Запиши, какая карта отозвалась сильнее всего, и подумай, какое конкретное действие зависит от тебя.';
  return { theme, spreadNote, advice };
}

function getCardFocus(name) {
  const suit = Object.keys(suitMeaning).find((item) => name.endsWith(' ' + item));
  if (suit) return 'Посмотри, как тема ' + suitMeaning[suit] + ' проявляется именно в этой позиции. Какой конкретный факт подтверждает такое прочтение?';
  return 'Старший аркан предлагает рассмотреть более крупную жизненную тему. Где у тебя сейчас есть возможность выбрать осознанную реакцию?';
}

function getTierInsights(reading) {
  const cards = reading.cards || [];
  const suits = cards.map((card) => Object.keys(suitMeaning).find((suit) => card.name.endsWith(' ' + suit))).filter(Boolean);
  const majorNames = new Set(['Шут','Маг','Верховная Жрица','Императрица','Император','Иерофант','Влюблённые','Колесница','Сила','Отшельник','Колесо Фортуны','Справедливость','Повешенный','Смерть','Умеренность','Дьявол','Башня','Звезда','Луна','Солнце','Суд','Мир']);
  const majorCount = cards.filter((card) => majorNames.has(card.name)).length;
  const counts = suits.reduce((result, suit) => ({ ...result, [suit]: (result[suit] || 0) + 1 }), {});
  const dominant = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  const patterns = [];
  if (majorCount >= Math.max(2, Math.ceil(cards.length / 2))) {
    patterns.push('В раскладе много старших арканов. Символически это усиливает тему важных решений, личных принципов и перехода между этапами.');
  } else if (majorCount > 0) {
    patterns.push('Старшие арканы задают общий фон, а остальные карты помогают рассмотреть повседневные детали и доступные действия.');
  }
  if (dominant && dominant[1] >= 2) {
    patterns.push('Повторяется масть ' + dominant[0] + ': тема «' + suitMeaning[dominant[0]] + '» проходит через несколько позиций и заслуживает особого внимания.');
  }
  if (!patterns.length) {
    patterns.push('В раскладе нет одной доминирующей масти: полезно рассмотреть ситуацию целиком, не сводя её к одной теме.');
  }

  const connections = [];
  for (let index = 0; index < cards.length - 1; index += 1) {
    const firstSuit = Object.keys(suitMeaning).find((suit) => cards[index].name.endsWith(' ' + suit));
    const nextSuit = Object.keys(suitMeaning).find((suit) => cards[index + 1].name.endsWith(' ' + suit));
    if (firstSuit && nextSuit && firstSuit === nextSuit) {
      connections.push(cards[index].name + ' → ' + cards[index + 1].name + ': одна масть связывает эти позиции общей темой «' + suitMeaning[firstSuit] + '». Проверь, как она меняется от первой позиции ко второй.');
    } else if (firstSuit && nextSuit) {
      connections.push(cards[index].name + ' → ' + cards[index + 1].name + ': переход от темы «' + suitMeaning[firstSuit] + '» к теме «' + suitMeaning[nextSuit] + '». Возможно, здесь важно соединить внутреннее понимание с практическим шагом.');
    } else {
      connections.push(cards[index].name + ' → ' + cards[index + 1].name + ': сочетание личной темы карты и следующей позиции показывает, что ситуацию стоит рассмотреть с двух сторон.');
    }
  }

  const prompts = {
    love: ['Что я знаю о чувствах другого человека наверняка, а что только предполагаю?', 'Какой разговор помог бы сделать ожидания яснее?', 'Где в отношениях мне важно сохранить уважение к собственным границам?'],
    money: ['Какие факты подтверждают мои ожидания по работе или деньгам?', 'Какой небольшой шаг можно проверить без лишнего риска?', 'Какие ресурсы, сроки или условия я пока не учёл?'],
    choice: ['Какую цену каждого варианта я готов принять?', 'Какой выбор ближе к моим долгосрочным ценностям?', 'Что я могу узнать до принятия окончательного решения?'],
    past: ['Какой прошлый опыт всё ещё влияет на мою реакцию?', 'Что происходит сейчас, независимо от моих ожиданий?', 'Какое действие может изменить дальнейшее направление?'],
    cross: ['Что в ситуации находится под моим контролем?', 'Какое препятствие требует не борьбы, а другого подхода?', 'Какой вывод я хочу вынести из этого опыта?'],
    daily: ['На что сегодня стоит обратить внимание?', 'Как я могу применить эту подсказку на практике?', 'Что поможет мне сохранить спокойствие и ясность?'],
  }[reading.spread] || ['Какая часть расклада откликается сильнее всего?', 'Какие факты поддерживают моё прочтение?', 'Какой следующий шаг зависит лично от меня?'];

  const nextStep = dominant
    ? suitAdvice[dominant[0]]
    : 'Выбери один вывод из расклада и преврати его в небольшой, выполнимый шаг.';
  return {
    patterns,
    connections: connections.slice(0, 5),
    nextStep,
    prompts,
    scenarios: [
      'Если ты продолжишь действовать привычным способом, понаблюдай, какие темы расклада проявятся в реальных обстоятельствах.',
      'Если попробуешь новый подход, сравни результат с тем, чего ожидал. Карты не определяют исход — решения и факты остаются важнее символов.',
    ],
  };
}

createRoot(document.getElementById('root')).render(<App />);
