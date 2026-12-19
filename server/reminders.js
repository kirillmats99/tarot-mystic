const REMINDER_ZODIAC_MESSAGES = {
  'Овен': 'Сегодня направь энергию в один смелый, но выполнимый шаг.',
  'Телец': 'Укрепляй то, что уже приносит опору. Спокойный темп — тоже движение.',
  'Близнецы': 'Задавай вопросы и проверяй детали: разговор может прояснить важное.',
  'Рак': 'Прислушайся к чувствам и не забывай о собственных границах.',
  'Лев': 'Прояви себя через щедрость, творчество и конкретное действие.',
  'Дева': 'Раздели большую задачу на небольшие шаги и не требуй идеальности.',
  'Весы': 'Ищи баланс, в котором учитываются и другие, и твои потребности.',
  'Скорпион': 'Смотри глубже привычной реакции, но сверяй интуицию с фактами.',
  'Стрелец': 'Откройся новому знанию и преврати вдохновение в реальный план.',
  'Козерог': 'Выбери главный приоритет и двигайся последовательно, без перегрузки.',
  'Водолей': 'Попробуй нестандартный подход небольшим безопасным экспериментом.',
  'Рыбы': 'Дай место воображению, сохраняя ясность и бережные личные границы.'
};

const REMINDER_MAJOR_ARCANA = [
  ['Шут', 'Начни с любопытства и не требуй от себя знать весь путь заранее.'],
  ['Маг', 'Используй то, что уже есть под рукой, чтобы сделать первый шаг.'],
  ['Верховная Жрица', 'Прислушайся к себе и дай ответу время проявиться.'],
  ['Императрица', 'Поддержи то, что хочешь развивать: внимание помогает росту.'],
  ['Император', 'Наведи порядок и обозначь ясные границы.'],
  ['Иерофант', 'Обратись к опыту и знаниям, которые проверены временем.'],
  ['Влюблённые', 'Сделай выбор в согласии со своими ценностями.'],
  ['Колесница', 'Сохраняй направление и не распыляй силы.'],
  ['Сила', 'Мягкая настойчивость сегодня сильнее давления.'],
  ['Отшельник', 'Найди немного тишины, чтобы услышать собственные мысли.'],
  ['Колесо Фортуны', 'Будь гибким: обстоятельства могут потребовать нового подхода.'],
  ['Справедливость', 'Сопоставь факты и последствия, прежде чем решать.'],
  ['Повешенный', 'Попробуй посмотреть на ситуацию с другой стороны.'],
  ['Смерть', 'Заверши то, что исчерпало себя, освобождая место новому.'],
  ['Умеренность', 'Ищи меру и соединяй разные подходы постепенно.'],
  ['Дьявол', 'Заметь привычку, которая ограничивает свободу выбора.'],
  ['Башня', 'Если старый план не работает, пересмотри его основу.'],
  ['Звезда', 'Поддержи надежду небольшим действием в сторону цели.'],
  ['Луна', 'Не спеши с выводами, пока не прояснились детали.'],
  ['Солнце', 'Заметь то, что получается, и раздели радость с близкими.'],
  ['Суд', 'Подведи итоги и реши, какой опыт возьмёшь с собой.'],
  ['Мир', 'Признай завершённый этап и спокойно наметь следующий.']
];

export function getBirthDateKey(value) {
  if (!value) return '';
  if (typeof value === 'string' && /^\\d{4}-\\d{2}-\\d{2}$/.test(value)) return value.slice(5, 10);
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return String(date.getUTCMonth() + 1).padStart(2, '0') + '-' + String(date.getUTCDate()).padStart(2, '0');
}

function getZodiacSignFromBirthDate(value) {
  const key = getBirthDateKey(value);
  if (!key) return '';
  const [month, day] = key.split('-').map(Number);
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
}

const ZODIAC_SYMBOLS = {
  'Овен': '♈', 'Телец': '♉', 'Близнецы': '♊', 'Рак': '♋', 'Лев': '♌', 'Дева': '♍',
  'Весы': '♎', 'Скорпион': '♏', 'Стрелец': '♐', 'Козерог': '♑', 'Водолей': '♒', 'Рыбы': '♓'
};

export function getReminderLocalDate(timezone, now = new Date()) {
  let parts;
  try {
    parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone || 'UTC', year: 'numeric', month: '2-digit', day: '2-digit'
    }).formatToParts(now);
  } catch {
    parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'UTC', year: 'numeric', month: '2-digit', day: '2-digit'
    }).formatToParts(now);
  }
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return values.year + '-' + values.month + '-' + values.day;
}

export function buildPersonalReminder(row, now = new Date()) {
  const localDate = getReminderLocalDate(row.reminder_timezone || 'UTC', now);
  const birthday = getBirthDateKey(row.birth_date);
  if (birthday && birthday === localDate.slice(5, 10)) {
    const name = row.display_name ? ', ' + row.display_name : '';
    return '🎂 С днём рождения' + name + '!\n\n' +
      'Сегодня твой особенный день. Пусть в новом личном году будет больше ясности, тёплых встреч, смелых решений и поводов гордиться собой. ✨\n\n' +
      '🌙 Пусть этот год станет временем бережного роста и новых открытий.\n\n' +
      '🃏 Твой символический подарок от LUNORA — напоминание: ты можешь выбирать собственный путь каждый день.\n\n' +
      'Открой LUNORA и посвяти несколько минут себе.';
  }
  const dayNumber = Math.floor(Date.parse(localDate + 'T00:00:00Z') / 86400000);
  const sign = REMINDER_ZODIAC_MESSAGES[row.zodiac_sign] ? row.zodiac_sign : getZodiacSignFromBirthDate(row.birth_date);
  const signNames = Object.keys(REMINDER_ZODIAC_MESSAGES);
  const signIndex = Math.max(0, signNames.indexOf(sign));
  const cardIndex = ((dayNumber + signIndex * 7) % REMINDER_MAJOR_ARCANA.length + REMINDER_MAJOR_ARCANA.length) % REMINDER_MAJOR_ARCANA.length;
  const card = REMINDER_MAJOR_ARCANA[cardIndex];

  const moonAnchor = Date.UTC(2000, 0, 6, 18, 14);
  const localDayStart = Date.parse(localDate + 'T00:00:00Z');
  const moonAge = ((localDayStart - moonAnchor) / 86400000 % 29.530588853 + 29.530588853) % 29.530588853;
  const phase = moonAge / 29.530588853;
  const moonPhases = [
    [0.03, 0.22, 'растущий серп'], [0.22, 0.28, 'первая четверть'],
    [0.28, 0.47, 'растущая Луна'], [0.47, 0.53, 'полнолуние'],
    [0.53, 0.72, 'убывающая Луна'], [0.72, 0.78, 'последняя четверть'],
    [0.78, 0.97, 'убывающий серп']
  ];
  const moonName = moonPhases.find(([from, to]) => phase >= from && phase < to)?.[2] || 'новолуние';
  const greeting = row.display_name ? row.display_name + ', ' : '';
  const horoscope = REMINDER_ZODIAC_MESSAGES[sign]
    ? (ZODIAC_SYMBOLS[sign] || '✨') + ' Гороскоп · ' + sign + '\n' + REMINDER_ZODIAC_MESSAGES[sign]
    : '✨ Гороскоп · Добавь дату рождения в LUNORA, чтобы получать прогноз по своему знаку.';

  return greeting + 'твой новый день в LUNORA ✨\n\n' +
    horoscope + '\n\n' +
    '🌙 Лунный ритм · ' + moonName + '\n' +
    'Наблюдай за своим темпом и оставляй место для восстановления.\n\n' +
    '🃏 Карта дня · ' + card[0] + '\n' + card[1] + '\n\n' +
    'Открой LUNORA и продолжи свой ежедневный ритуал.';
}
