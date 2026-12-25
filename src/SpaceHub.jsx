import CelestialArt from './CelestialArt.jsx';
import React from 'react';
import { ArrowLeft, Sparkles, Heart, BookOpen, Brain, Star, Orbit, Moon, Users, Clock3, Compass, Gift, Crown, History, RotateCcw, Flame, Settings, UserRound, Library, CalendarDays } from 'lucide-react';
import './space-hub.css';
import { translate as t } from './i18n.js';

const spaces = {
  tarot: {
    eyebrow: 'TAROT · ПРОСТРАНСТВО СИМВОЛОВ',
    title: 'Таро',
    intro: 'Выбери формат, который поможет спокойно исследовать свой вопрос.',
    groups: [
      { title: 'РАСКЛАДЫ', items: [
        ['spreads', Sparkles, 'Новый расклад', 'Любовь, выбор, работа и карта дня'],
        ['library', Library, 'Библиотека 78 карт', 'Изучай символы, значения и масти Таро'],
        ['academy', Brain, 'Академия Таро', 'Обучение, тренировка и авторские расклады'],
        ['offers', Crown, 'Тематические расклады', 'Особые темы и расширенные форматы'],
      ]},
      { title: 'ТВОЯ ИСТОРИЯ', items: [
        ['history', History, 'История раскладов', 'Вернись к прошлым открытиям'],
        ['collections', Star, 'Избранное', 'Сохранённые расклады'],
        ['journal', BookOpen, 'Дневник Таро', 'Заметки, темы и повторяющиеся карты'],
      ]},
    ],
  },
  world: {
    eyebrow: 'MY WORLD · ЛИЧНОЕ ПРОСТРАНСТВО',
    title: 'Мой мир',
    intro: 'Личные заметки, близкие люди и маленькие шаги на твоём пути.',
    groups: [
      { title: 'МОИ ЛЮДИ И ИСТОРИЯ', items: [
        ['universe', Sparkles, 'Личная вселенная', 'Нумерология, обзор недели, подарки и колода'],
        ['people', Users, 'MY PEOPLE', 'Профили близких и совместимость'],
        ['timeline', Clock3, 'Космическая история', 'Важные моменты в одной ленте'],
      ]},
      { title: 'МОИ ЗНАКИ И СНЫ', items: [
        ['horoscopes', CalendarDays, 'Гороскопы', 'Персональные прогнозы на день, неделю и месяц'],
        ['dreams', Moon, 'Сонник', 'Исследуй символы, эмоции и повторяющиеся сны'],
      ]},
      { title: 'МОЙ РИТМ', items: [
        ['quests', Compass, 'Космические миссии', 'Ежедневные ритуалы и достижения'],
        ['mood', Heart, 'Дневник настроения', 'Наблюдай за своим состоянием'],
        ['streak', Flame, 'Серия посещений', 'Твой путь и ежедневные награды'],
      ]},
    ],
  },
  more: {
    eyebrow: 'LUNORA · ДОПОЛНИТЕЛЬНО',
    title: 'Ещё',
    intro: 'Покупки, бонусы и настройки твоего пространства собраны здесь.',
    groups: [
      { title: 'ВОЗМОЖНОСТИ', items: [
        ['offers', Crown, 'MYSTIC PLUS и покупки', 'Пакеты раскладов и расширенный доступ'],
        ['referral', Gift, 'Пригласи друга', 'Поделись LUNORA и получай бонусы'],
        ['wheel', RotateCcw, 'Колесо удачи', 'Ежедневные призы и бонусные попытки'],
      ]},
      { title: 'НАВИГАЦИЯ', items: [
        ['moon', Moon, 'Лунный календарь', 'Фазы Луны и ориентиры месяца'],
        ['history', History, 'История', 'Все сохранённые расклады'],
        ['settings', Settings, 'Профиль и настройки', 'Личные данные, напоминания и приватность'],
      ]},
    ],
  },
};

export default function SpaceHub({ locale = 'en', kind, onNavigate, counts = {}, profile, onBack, adminAllowed = false }) {
  const textKeys = {"TAROT · ПРОСТРАНСТВО СИМВОЛОВ":"tarotSpace","Таро":"","Выбери формат, который поможет спокойно исследовать свой вопрос.":"tarotIntro","РАСКЛАДЫ":"spreads","Новый расклад":"newSpread","Любовь, выбор, работа и карта дня":"spreadDesc","Библиотека 78 карт":"library","Изучай символы, значения и масти Таро":"libraryDesc","Академия Таро":"academy","Обучение, тренировка и авторские расклады":"academyDesc","Тематические расклады":"offers","Особые темы и расширенные форматы":"offersDesc","ТВОЯ ИСТОРИЯ":"yourHistory","История раскладов":"history","Вернись к прошлым открытиям":"historyDesc","Избранное":"favorites","Сохранённые расклады":"favoritesDesc","Дневник Таро":"journal","Заметки, темы и повторяющиеся карты":"journalDesc","MY WORLD · ЛИЧНОЕ ПРОСТРАНСТВО":"worldEyebrow2","Мой мир":"myWorld","Личные заметки, близкие люди и маленькие шаги на твоём пути.":"worldIntro2","МОИ ЛЮДИ И ИСТОРИЯ":"myPeople","MY PEOPLE":"people","Профили близких и совместимость":"peopleDesc","Космическая история":"timeline","Важные моменты в одной ленте":"timelineDesc","МОЙ РИТМ":"myRhythm","Космические миссии":"quests","Ежедневные ритуалы и достижения":"questsDesc","Дневник настроения":"moodJournal","Наблюдай за своим состоянием":"moodJournalDesc","Серия посещений":"streak","Твой путь и ежедневные награды":"streakDesc","LUNORA · ДОПОЛНИТЕЛЬНО":"moreEyebrow","Ещё":"more","Покупки, бонусы и настройки твоего пространства собраны здесь.":"moreIntro","ВОЗМОЖНОСТИ":"features","MYSTIC PLUS и покупки":"plusPurchases","Пакеты раскладов и расширенный доступ":"plusDesc","Пригласи друга":"invite","Поделись LUNORA и получай бонусы":"inviteDesc","Колесо удачи":"wheel","Ежедневные призы и бонусные попытки":"wheelDesc","НАВИГАЦИЯ":"navigation","Лунный календарь":"moonCalendar","Фазы Луны и ориентиры месяца":"moonDesc","История":"historyShort","Все сохранённые расклады":"historyShortDesc","Профиль и настройки":"profileSettings","Личные данные, напоминания и приватность":"profileDesc","Админ-панель":"adminPanel","Управление и статистика":"adminDesc","На сегодня":"spaceBack","ТВОЙ ЛИЧНЫЙ КОСМОС":"brandFoot"};
  const tr = (value) => textKeys[value] ? t(locale, textKeys[value]) : value;
  const space = spaces[kind];
  if (!space) return null;
  const groups = space.groups.map((group) => ({
    ...group,
    items: group.items.filter(([id]) => id !== 'streak' || counts.streakAvailable !== false),
  }));
  if (adminAllowed && kind === 'more') groups[1].items.push(['admin', Settings, 'Админ-панель', 'Управление и статистика']);
  return <main className="space-hub">
    <button className="space-hub-back" type="button" onClick={onBack}><ArrowLeft size={16}/> {tr('На сегодня')}</button>
    <header className="space-hub-heading">
      <CelestialArt kind={kind} />
      <span className="space-hub-eyebrow">{tr(space.eyebrow)}</span>
      <h1>{tr(space.title)}</h1>
      <p>{tr(space.intro)}</p>
      {kind === 'world' && profile?.name && <div className="space-hub-profile"><UserRound size={15}/><span>{t(locale, 'yourSpace')}, {profile.name}</span></div>}
    </header>
    {groups.map((group) => <section className="space-hub-group" key={group.title}>
      <h2>{tr(group.title)}</h2>
      <div className="space-hub-list">
        {group.items.map(([id, Icon, title, description]) => <button className="space-hub-item" type="button" key={id} onClick={() => onNavigate(id === 'journal' ? 'history' : id)}>
          <span className="space-hub-icon"><Icon size={19}/></span>
          <span className="space-hub-copy"><b>{id === 'horoscopes' ? (locale === 'ru' ? 'Гороскопы' : 'Horoscopes') : id === 'dreams' ? (locale === 'ru' ? 'Сонник' : 'Dream journal') : id === 'horoscopes' ? (locale === 'ru' ? 'Гороскопы' : 'Horoscopes') : tr(title)}</b><small>{id === 'horoscopes' ? (locale === 'ru' ? 'Прогнозы на день, неделю и месяц' : 'Daily, weekly and monthly forecasts') : id === 'dreams' ? (locale === 'ru' ? 'Исследуй символы, эмоции и повторяющиеся сны' : 'Explore symbols, emotions, and recurring dreams') : id === 'horoscopes' ? (locale === 'ru' ? 'Персональные прогнозы на день, неделю и месяц' : 'Personal daily, weekly, and monthly forecasts') : tr(description)}</small></span>
          {id === 'history' && counts.history > 0 && <span className="space-hub-count">{counts.history}</span>}
          {id === 'collections' && counts.favorites > 0 && <span className="space-hub-count">{counts.favorites}</span>}
          <span className="space-hub-arrow">›</span>
        </button>)}
      </div>
    </section>)}
    <p className="space-hub-foot"><Sparkles size={13}/> {t(locale, 'brandFoot')}</p>
  </main>;
}

