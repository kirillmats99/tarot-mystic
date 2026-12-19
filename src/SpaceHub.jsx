import React from 'react';
import { ArrowLeft, Sparkles, Heart, BookOpen, Brain, Star, Orbit, Moon, Users, Clock3, Compass, Gift, Crown, History, RotateCcw, Flame, Settings, UserRound, Library } from 'lucide-react';
import './space-hub.css';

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
        ['people', Users, 'MY PEOPLE', 'Профили близких и совместимость'],
        ['timeline', Clock3, 'Космическая история', 'Важные моменты в одной ленте'],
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

export default function SpaceHub({ kind, onNavigate, counts = {}, profile, onBack, adminAllowed = false }) {
  const space = spaces[kind];
  if (!space) return null;
  const groups = space.groups.map((group) => ({
    ...group,
    items: group.items.filter(([id]) => id !== 'streak' || counts.streakAvailable !== false),
  }));
  if (adminAllowed && kind === 'more') groups[1].items.push(['admin', Settings, 'Админ-панель', 'Управление и статистика']);
  return <main className="space-hub">
    <button className="space-hub-back" type="button" onClick={onBack}><ArrowLeft size={16}/> На сегодня</button>
    <header className="space-hub-heading">
      <span className="space-hub-eyebrow">{space.eyebrow}</span>
      <h1>{space.title}</h1>
      <p>{space.intro}</p>
      {kind === 'world' && profile?.name && <div className="space-hub-profile"><UserRound size={15}/><span>Твоё пространство, {profile.name}</span></div>}
    </header>
    {groups.map((group) => <section className="space-hub-group" key={group.title}>
      <h2>{group.title}</h2>
      <div className="space-hub-list">
        {group.items.map(([id, Icon, title, description]) => <button className="space-hub-item" type="button" key={id} onClick={() => onNavigate(id)}>
          <span className="space-hub-icon"><Icon size={19}/></span>
          <span className="space-hub-copy"><b>{title}</b><small>{description}</small></span>
          {id === 'history' && counts.history > 0 && <span className="space-hub-count">{counts.history}</span>}
          {id === 'collections' && counts.favorites > 0 && <span className="space-hub-count">{counts.favorites}</span>}
          <span className="space-hub-arrow">›</span>
        </button>)}
      </div>
    </section>)}
    <p className="space-hub-foot"><Sparkles size={13}/> LUNORA · ТВОЙ ЛИЧНЫЙ КОСМОС</p>
  </main>;
}
