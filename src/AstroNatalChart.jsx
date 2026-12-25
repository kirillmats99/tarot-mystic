import {solarReturn} from './universe.js';
import React, { useEffect, useState } from 'react';
import { ArrowLeft, Search, Sparkles, MapPin, Clock3, RotateCcw } from 'lucide-react';
import * as astrologyLibrary from 'circular-natal-horoscope-js/dist/index.js';
import './astro-natal.css';
import { getAstroUi } from './astroUiTranslations.js';
import { formatZonedDate, getZonedClock, normalizeTimeZone } from './astroTime.js';
const { Origin, Horoscope } = astrologyLibrary.default?.Origin ? astrologyLibrary.default : astrologyLibrary;

const API_BASE = import.meta.env.VITE_API_URL || 'https://lunora-api.onrender.com';
const SIGN_NAMES = {
  aries: 'Овен', taurus: 'Телец', gemini: 'Близнецы', cancer: 'Рак',
  leo: 'Лев', virgo: 'Дева', libra: 'Весы', scorpio: 'Скорпион',
  sagittarius: 'Стрелец', capricorn: 'Козерог', aquarius: 'Водолей', pisces: 'Рыбы',
};
const PLANET_NAMES = {
  sun: 'Солнце', moon: 'Луна', mercury: 'Меркурий', venus: 'Венера',
  mars: 'Марс', jupiter: 'Юпитер', saturn: 'Сатурн', uranus: 'Уран',
  neptune: 'Нептун', pluto: 'Плутон', chiron: 'Хирон', sirius: 'Сириус',
};
const ASPECT_NAMES = {
  conjunction: 'Соединение', sextile: 'Секстиль', square: 'Квадрат',
  trine: 'Трин', opposition: 'Оппозиция',
};
async function searchPlacesDirectly(query) {
  const providers = [
    async () => {
      const url = new URL('https://photon.komoot.io/api/');
      url.searchParams.set('q', query);
      url.searchParams.set('limit', '5');
      url.searchParams.set('lang', 'ru');
      const response = await fetch(url, { signal: AbortSignal.timeout(9000) });
      if (!response.ok) throw new Error('Photon HTTP ' + response.status);
      const data = await response.json();
      return (data.features || []).map((feature) => {
        const p = feature.properties || {};
        const coordinates = feature.geometry?.coordinates || [];
        const name = p.name || p.city || p.town || p.village || p.state || '';
        const context = [p.city, p.state, p.country]
          .filter((part, index, values) => part && values.indexOf(part) === index && part !== name);
        return {
          name,
          displayName: [name, ...context].filter(Boolean).join(', '),
          latitude: Number(coordinates[1]),
          longitude: Number(coordinates[0]),
        };
      });
    },
    async () => {
      const url = new URL('https://nominatim.openstreetmap.org/search');
      url.searchParams.set('format', 'jsonv2');
      url.searchParams.set('limit', '5');
      url.searchParams.set('q', query);
      const response = await fetch(url, {
        headers: { 'Accept-Language': 'ru,en' },
        signal: AbortSignal.timeout(9000),
      });
      if (!response.ok) throw new Error('Nominatim HTTP ' + response.status);
      const data = await response.json();
      return data.map((item) => ({
        name: String(item.name || item.display_name || ''),
        displayName: String(item.display_name || item.name || ''),
        latitude: Number(item.lat),
        longitude: Number(item.lon),
      }));
    },
  ];

  let lastError;
  for (const provider of providers) {
    try {
      const results = await provider();
      const valid = results.filter((item) => item.name
        && Number.isFinite(item.latitude) && Number.isFinite(item.longitude)
        && item.latitude >= -90 && item.latitude <= 90
        && item.longitude >= -180 && item.longitude <= 180);
      if (valid.length) return valid;
    } catch (error) {
      lastError = error;
      console.warn('Direct city search provider failed:', error.message);
    }
  }
  throw new Error(lastError
    ? 'Не удалось связаться с сервисами поиска городов. Проверь интернет и попробуй ещё раз.'
    : 'Город не найден. Попробуй добавить страну.');
}

const formatDegree = (longitude) => {
  const withinSign = ((Number(longitude) % 30) + 30) % 30;
  const degrees = Math.floor(withinSign);
  const minutes = Math.round((withinSign - degrees) * 60);
  return minutes === 60 ? (degrees + 1) + '° 00′' : degrees + '° ' + String(minutes).padStart(2, '0') + '′';
};


const SIGN_PLAIN = {
  'Овен':'инициатива, смелость и прямота','Телец':'устойчивость, чувственность и практичность','Близнецы':'любознательность, гибкость и общение','Рак':'эмпатия, память и потребность в эмоциональной безопасности','Лев':'творчество, щедрость и желание проявляться','Дева':'наблюдательность, точность и стремление приносить пользу','Весы':'партнёрство, дипломатичность и чувство гармонии','Скорпион':'глубина, проницательность и способность к переменам','Стрелец':'свобода, поиск смысла и расширение горизонтов','Козерог':'ответственность, выдержка и долгосрочные цели','Водолей':'независимость, оригинальность и интерес к будущему','Рыбы':'воображение, сострадание и тонкая восприимчивость'
};
const PLANET_PLAIN = {'Солнце':'самовыражение, воля и ощущение своего пути','Луна':'эмоциональные потребности, привычки и чувство безопасности','Меркурий':'мышление, обучение и стиль общения','Венера':'симпатии, близость, ценности и отношение к удовольствию','Марс':'энергия, инициатива, желания и способ отстаивать себя','Юпитер':'рост, вера, обучение и расширение возможностей','Сатурн':'ответственность, границы, дисциплина и зрелость','Уран':'свобода, перемены и нестандартные решения','Нептун':'воображение, идеалы, вдохновение и чувствительность','Плутон':'глубинные перемены, интенсивность и личная сила','Хирон':'уязвимые темы, принятие опыта и способность поддерживать других'};
const HOUSE_PLAIN = {1:'личность, первое впечатление и способ начинать новое',2:'личные ресурсы, деньги, ценности и чувство опоры',3:'общение, обучение, близкое окружение и повседневные поездки',4:'дом, семья, корни и внутреннее чувство безопасности',5:'творчество, романтика, игра и самовыражение',6:'работа, привычки, повседневные обязанности и забота о себе',7:'партнёрство, близкие союзы и умение договариваться',8:'общие ресурсы, доверие, близость и глубокие перемены',9:'путешествия, образование, мировоззрение и поиск смысла',10:'карьера, общественная роль и долгосрочные достижения',11:'друзья, сообщества, планы и коллективные проекты',12:'уединение, восстановление, внутренний мир и завершение циклов'};
const ASPECT_PLAIN = {'Соединение':'две функции действуют вместе и усиливают общую тему','Секстиль':'возможность, которая раскрывается через инициативу и практику','Квадрат':'напряжение, требующее осознанного баланса и навыка','Трин':'естественная согласованность, талант или привычный ресурс','Оппозиция':'полярность, которую важно научиться соединять, а не выбирать одну сторону'};

const TRANSIT_ASPECTS = [
  { name: 'Соединение', angle: 0, orb: 3.5 },
  { name: 'Секстиль', angle: 60, orb: 3 },
  { name: 'Квадрат', angle: 90, orb: 3.5 },
  { name: 'Трин', angle: 120, orb: 3.5 },
  { name: 'Оппозиция', angle: 180, orb: 3.5 },
];
function getTransitInterpretation(transit, natal, aspect) {
  const transitTheme = PLANET_PLAIN[transit.name] || 'текущие процессы и изменения';
  const natalTheme = PLANET_PLAIN[natal.name] || 'личные особенности';
  const aspectMeaning = ASPECT_PLAIN[aspect.name] || 'взаимодействие двух жизненных тем';
  const tone = ['Квадрат', 'Оппозиция'].includes(aspect.name)
    ? 'Это может ощущаться как необходимость пересмотреть привычный подход и найти более устойчивый баланс.'
    : ['Трин', 'Секстиль'].includes(aspect.name)
      ? 'Это можно использовать как возможность осознанно поддержать уже знакомый ресурс или начать небольшой полезный шаг.'
      : 'Попробуй заметить, как эти две темы проявляются одновременно, и не торопись с окончательными выводами.';
  return 'Текущая планета ' + transit.name + ' затрагивает ' + transitTheme + ' и образует аспект «' + aspect.name + '» с твоей натальной планетой ' + natal.name + ', связанной с темой «' + natalTheme + '». В астрологической символике ' + aspectMeaning + '. ' + tone;
}
function buildNatalReport(chart) {
 const byName=Object.fromEntries(chart.planets.map(p=>[p.name,p])), sun=byName['Солнце'], moon=byName['Луна'];
 const bigThree=[
  sun&&{title:'Солнце — ядро личности',text:'Солнце в '+sun.sign+' связывают с '+SIGN_PLAIN[sun.sign]+'. Это символический ориентир для понимания того, как тебе важно проявлять себя, выбирать цели и чувствовать собственную значимость.'},
  moon&&{title:'Луна — эмоциональный мир',text:'Луна в '+moon.sign+' описывает эмоциональные потребности через '+SIGN_PLAIN[moon.sign]+'. Обрати внимание, какие условия помогают тебе восстанавливаться, чувствовать поддержку и спокойно проживать чувства.'},
  chart.ascendant&&{title:'Асцендент — первое впечатление',text:'Асцендент в '+chart.ascendant.sign+' символически описывает стиль, с которым ты входишь в новые ситуации: '+SIGN_PLAIN[chart.ascendant.sign]+'. Это один из способов посмотреть на свою внешнюю манеру действовать.'}
 ].filter(Boolean);
 const planetReadings=chart.planets.filter(p=>PLANET_PLAIN[p.name]).map(p=>({title:p.name+' в знаке '+p.sign,text:'В астрологической символике '+p.name.toLowerCase()+' отвечает за '+PLANET_PLAIN[p.name]+'. Положение в '+p.sign+' окрашивает эту сферу качествами: '+(SIGN_PLAIN[p.sign]||'индивидуальным способом проявления')+'. Это может быть заметно в твоих решениях и привычках; используй описание как повод проверить, что действительно откликается.',house:p.house}));
 const houseReadings=chart.houses.map(h=>({title:h.number+' дом в знаке '+h.sign,text:'Эта область связана с темой «'+HOUSE_PLAIN[h.number]+'». Знак '+h.sign+' добавляет к ней качества: '+SIGN_PLAIN[h.sign]+'. Посмотри, как это проявляется в реальных обстоятельствах.'}));
 const aspects=chart.aspects.slice(0,12).map(a=>({title:a.first+' — '+a.second+': '+a.name,text:'Связь между этими планетами описывается как '+(ASPECT_PLAIN[a.name]||'взаимодействие двух жизненных функций')+'. Орбис '+a.orb+'°. В повседневности это может ощущаться как сочетание двух мотивов; важно не воспринимать аспект как неизбежное событие.'}));
 const planet=(name)=>byName[name]||null;
 const house=(number)=>chart.houses.find(item=>item.number===number)||null;
 const aspect=(first,second)=>chart.aspects.find(item=>(item.first===first&&item.second===second)||(item.first===second&&item.second===first));
 const aspectLine=(first,second)=>{
  const found=aspect(first,second);
  return found ? first+' и '+second+' образуют аспект '+found.name.toLowerCase()+'. В символическом прочтении это '+(ASPECT_PLAIN[found.name]||'связь двух жизненных тем')+'.' : '';
 };
 const placement=(name,area)=>{const p=planet(name);return p?name+' в '+p.sign+' связывает тему «'+area+'» с качествами '+(SIGN_PLAIN[p.sign]||'этого знака')+'.': ''};
 const loveParts=[
  placement('Венера','симпатии, близость и ценности'),
  placement('Марс','инициатива, желание и способ проявлять интерес'),
  placement('Луна','эмоциональная безопасность и потребность в заботе'),
  house(5)?'5 дом в '+house(5).sign+' описывает романтику и самовыражение через '+SIGN_PLAIN[house(5).sign]+'.':'',
  house(7)?'7 дом в '+house(7).sign+' показывает символический стиль партнёрства: '+SIGN_PLAIN[house(7).sign]+'.':'',
  aspectLine('Венера','Марс'),aspectLine('Венера','Луна')
 ].filter(Boolean);
 const moneyParts=[
  placement('Юпитер','рост, возможности и расширение'),
  placement('Сатурн','структура, дисциплина и долгосрочная устойчивость'),
  house(2)?'2 дом в '+house(2).sign+' связывает личные ресурсы и ценности с качествами '+SIGN_PLAIN[house(2).sign]+'.':'',
  house(6)?'6 дом в '+house(6).sign+' описывает повседневную работу и навыки через '+SIGN_PLAIN[house(6).sign]+'.':'',
  house(10)?'10 дом в '+house(10).sign+' добавляет к теме карьеры качества '+SIGN_PLAIN[house(10).sign]+'.':'',
  chart.midheaven?'Средина неба в '+chart.midheaven.sign+' — символический акцент на том, как ты хочешь проявляться в профессии: '+SIGN_PLAIN[chart.midheaven.sign]+'.':'',
  aspectLine('Юпитер','Сатурн')
 ].filter(Boolean);
 const purposeParts=[
  sun?'Солнце в '+sun.sign+' связывает ощущение своего пути с темами '+SIGN_PLAIN[sun.sign]+'.':'',
  chart.midheaven?'Средина неба в '+chart.midheaven.sign+' добавляет профессиональному направлению оттенок '+SIGN_PLAIN[chart.midheaven.sign]+'.':'',
  placement('Юпитер','обучение, мировоззрение и рост'),
  placement('Сатурн','ответственность и то, что строится постепенно'),
  house(9)?'9 дом в '+house(9).sign+' описывает поиск смысла и обучение через '+SIGN_PLAIN[house(9).sign]+'.':'',
  house(10)?'10 дом в '+house(10).sign+' добавляет к общественной роли качества '+SIGN_PLAIN[house(10).sign]+'.':''
 ].filter(Boolean);
 const strengthParts=[
  sun?'Солнце в '+sun.sign+' может подсвечивать ресурс '+SIGN_PLAIN[sun.sign]+'.':'',
  moon?'Луна в '+moon.sign+' может быть эмоциональным ресурсом через '+SIGN_PLAIN[moon.sign]+'.':'',
  planet('Меркурий')?'Меркурий в '+planet('Меркурий').sign+' поддерживает стиль мышления и общения, связанный с '+SIGN_PLAIN[planet('Меркурий').sign]+'.':'',
  planet('Марс')?'Марс в '+planet('Марс').sign+' описывает способ мобилизовать энергию: '+SIGN_PLAIN[planet('Марс').sign]+'.':'',
  chart.aspects.filter(x=>['Трин','Секстиль'].includes(x.name)).slice(0,3).map(x=>x.first+' и '+x.second+': '+ASPECT_PLAIN[x.name]+'.'),
  planet('Юпитер')?'Юпитер в '+planet('Юпитер').sign+' может указывать на способы расширять возможности через '+SIGN_PLAIN[planet('Юпитер').sign]+'.':''
 ].flat().filter(Boolean);
 const deepSections=[
  {id:'love',title:'Любовь и отношения',intro:'Этот раздел описывает символические предпочтения в близости и партнёрстве. Он не определяет совместимость с конкретным человеком и не предсказывает поведение партнёра.',items:loveParts,questions:['Какие проявления заботы помогают тебе чувствовать взаимность?','Где важно прямо говорить о желаниях и личных границах?']},
  {id:'career',title:'Деньги и карьера',intro:'Астрологические показатели здесь — темы для самоанализа, а не финансовый прогноз или обещание дохода. Решения о работе и деньгах лучше проверять фактами.',items:moneyParts,questions:['Какие навыки можно превратить в измеримый результат?','Какой небольшой профессиональный шаг можно проверить на практике?']},
  {id:'purpose',title:'Предназначение и направление',intro:'Вместо одной заранее заданной миссии карта помогает рассмотреть темы, в которых может быть больше смысла, интереса и желания развиваться.',items:purposeParts,questions:['Какая деятельность одновременно даёт интерес и ощущение пользы?','Что ты хотел(а) бы постепенно построить своими решениями?']},
  {id:'strengths',title:'Сильные стороны и таланты',intro:'Это возможные ресурсы, которые можно развивать опытом и практикой. Ни один показатель не гарантирует талант без обучения и действий.',items:strengthParts,questions:['Какой из этих ресурсов уже проявляется в реальной жизни?','В какой ситуации ты можешь применить его на этой неделе?']}
 ];
 return {bigThree,planetReadings,houseReadings,aspects,deepSections,practical:['Выбери одно качество из описания Солнца, которое хочешь осознанно развивать в ближайший месяц.','Когда эмоции становятся сильными, спроси себя, какая потребность стоит за реакцией и как можно позаботиться о ней безопасным способом.','В отношениях проверяй ожидания открытым разговором: карта символов не может знать мысли другого человека.','В работе опирайся на реальные навыки, опыт и обстоятельства; астрологические темы используй для саморефлексии, а не как гарантию успеха.']};
}

export default function AstroNatalChart({ premium, onBack, onPurchase, paymentLoading = false, adminAllowed = false, initData = '', locale = 'ru' }) {
  const copy = getAstroUi(locale);
  const [birthDate, setBirthDate] = useState('');
  const [birthTime, setBirthTime] = useState('');
  const [timeUnknown, setTimeUnknown] = useState(false);
  const [placeQuery, setPlaceQuery] = useState('');
  const [locations, setLocations] = useState([]);
  const [location, setLocation] = useState(null);
  const [searching, setSearching] = useState(false);
  const [calculating, setCalculating] = useState(false);
  const [error, setError] = useState('');
  const [chart, setChart] = useState(null);
  const [chartSaved, setChartSaved] = useState(false);
  const [hasSavedChart, setHasSavedChart] = useState(false);
  const [chartStorageLoading, setChartStorageLoading] = useState(true);
  const [chartSaving, setChartSaving] = useState(false);
  const [chartDeleting, setChartDeleting] = useState(false);
  const [chartStorageError, setChartStorageError] = useState('');
  const [confirmDeleteChart, setConfirmDeleteChart] = useState(false);
  const [reportUnlocked, setReportUnlocked] = useState(Boolean(adminAllowed));
  const [reportAccessLoading, setReportAccessLoading] = useState(true);
  const [transits, setTransits] = useState(null);
  const [transitsLoading, setTransitsLoading] = useState(false);
  const [transitsError, setTransitsError] = useState('');

  useEffect(() => {
    let active = true;
    if (!initData) {
      setChartStorageLoading(false);
      return () => { active = false; };
    }
    setChartStorageLoading(true);
    fetch(API_BASE + '/api/astro/natal-chart', { headers: { 'X-Telegram-Init-Data': initData } })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok || !data.ok) throw new Error(data.error || 'Не удалось загрузить сохранённую карту.');
        if (!active || !data.chart) return;
        setChart(data.chart);
        setBirthDate(data.chart.birthDate || '');
        setBirthTime(data.chart.birthTime || '');
        setTimeUnknown(Boolean(data.chart.timeUnknown));
        setPlaceQuery(data.chart.city || '');
        setLocation({
          name: data.chart.city || '',
          displayName: data.chart.city || '',
          latitude: data.chart.latitude,
          longitude: data.chart.longitude,
        });
        setChartSaved(true);
        setHasSavedChart(true);
      })
      .catch((loadError) => {
        console.warn('LUNORA natal chart load:', loadError.message);
        if (active) setChartStorageError(loadError.message || 'Не удалось загрузить сохранённую карту.');
      })
      .finally(() => { if (active) setChartStorageLoading(false); });
    return () => { active = false; };
  }, [initData]);

  useEffect(() => {
    let active = true;
    if (adminAllowed) {
      setReportUnlocked(true);
      setReportAccessLoading(false);
      return () => { active = false; };
    }
    if (!initData) {
      setReportAccessLoading(false);
      return () => { active = false; };
    }
    setReportAccessLoading(true);
    fetch(API_BASE + '/api/astro/report/access', { headers: { 'X-Telegram-Init-Data': initData } })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok || !data.ok) throw new Error(data.error || 'Report access check failed');
        if (active) setReportUnlocked(Boolean(data.unlocked));
      })
      .catch((accessError) => {
        console.warn('LUNORA natal report access check:', accessError.message);
        if (active) setReportUnlocked(false);
      })
      .finally(() => { if (active) setReportAccessLoading(false); });
    return () => { active = false; };
  }, [initData, adminAllowed]);

  const searchPlace = async () => {
    if (placeQuery.trim().length < 2) {
      setError('Введи название города и нажми «Найти город».');
      return;
    }
    const initData = window.Telegram?.WebApp?.initData || '';
    if (!initData) {
      setError('Открой LUNORA внутри Telegram, чтобы найти город.');
      return;
    }
    setSearching(true);
    setError('');
    setLocations([]);
    setLocation(null);
    try {
      const response = await fetch(API_BASE + '/api/astro/geocode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ initData, query: placeQuery.trim() }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) throw new Error(data.error || 'Не удалось найти город.');
      setLocations(data.locations || []);
      if (!data.locations?.length) setError('Город не найден. Попробуй добавить страну.');
    } catch (requestError) {
      console.warn('LUNORA API city search failed; trying browser providers:', requestError.message);
      try {
        const directLocations = await searchPlacesDirectly(placeQuery.trim());
        setLocations(directLocations);
        if (!directLocations.length) setError('Город не найден. Попробуй добавить страну.');
      } catch (directError) {
        setError(directError.message || requestError.message || 'Ошибка поиска города.');
      }
    } finally {
      setSearching(false);
    }
  };

  const calculateChart = () => {
    setError('');
    if (!birthDate || !location) {
      setError('Укажи дату рождения и выбери город из результатов поиска.');
      return;
    }
    if (!timeUnknown && !birthTime) {
      setError('Укажи время рождения или отметь, что оно неизвестно.');
      return;
    }

    const [year, month, day] = birthDate.split('-').map(Number);
    const dateCheck = new Date(Date.UTC(year, month - 1, day));
    if (dateCheck.getUTCFullYear() !== year || dateCheck.getUTCMonth() !== month - 1 || dateCheck.getUTCDate() !== day || year < 1 || dateCheck.getTime() > Date.now()) {
      setError('Проверь дату рождения.');
      return;
    }
    const [hour, minute] = timeUnknown ? [12, 0] : birthTime.split(':').map(Number);
    if (!Number.isInteger(hour) || hour < 0 || hour > 23 || !Number.isInteger(minute) || minute < 0 || minute > 59) {
      setError('Проверь время рождения.');
      return;
    }

    setCalculating(true);
    try {
      const origin = new Origin({
        year, month: month - 1, date: day, hour, minute,
        latitude: location.latitude, longitude: location.longitude,
      });
      if (!origin.localTime?.isValid?.()) throw new Error('Не удалось определить местное время для этого города.');
      const normalizedTime = origin.localTime.format('YYYY-MM-DD HH:mm');
      const requestedTime = birthDate + ' ' + String(hour).padStart(2, '0') + ':' + String(minute).padStart(2, '0');
      if (!timeUnknown && normalizedTime !== requestedTime) {
        throw new Error('Это местное время попадает на переход часов. Проверь время рождения в документах.');
      }

      const highLatitude = Math.abs(location.latitude) > 60;
      const horoscope = new Horoscope({
        origin,
        houseSystem: highLatitude || timeUnknown ? 'whole-sign' : 'placidus',
        zodiac: 'tropical',
        aspectTypes: ['major'],
        aspectPoints: ['bodies'],
        aspectWithPoints: ['bodies'],
        language: 'en',
      });

      const planets = (horoscope.CelestialBodies?.all || []).map((planet) => ({
        key: planet.key,
        name: PLANET_NAMES[planet.key] || planet.label || planet.key,
        sign: SIGN_NAMES[planet.Sign?.key] || planet.Sign?.label || '—',
        degree: formatDegree(planet.ChartPosition?.Ecliptic?.DecimalDegrees || 0),
        longitude: Number(planet.ChartPosition?.Ecliptic?.DecimalDegrees || 0),
        house: !timeUnknown && !highLatitude ? (planet.House?.id || null) : null,
        retrograde: Boolean(planet.isRetrograde),
      }));
      const houses = !timeUnknown && !highLatitude ? (horoscope.Houses || []).map((house) => ({
        number: house.id,
        sign: SIGN_NAMES[house.Sign?.key] || house.Sign?.label || '—',
        degree: formatDegree(house.ChartPosition?.StartPosition?.Ecliptic?.DecimalDegrees || 0),
      })) : [];
      const aspects = (horoscope.Aspects?.all || []).map((aspect) => ({
        first: PLANET_NAMES[aspect.point1Key] || aspect.point1Label || aspect.point1Key,
        second: PLANET_NAMES[aspect.point2Key] || aspect.point2Label || aspect.point2Key,
        name: ASPECT_NAMES[aspect.aspectKey] || aspect.label || aspect.aspectKey,
        orb: Number(aspect.orb).toFixed(1),
      })).filter((aspect) => aspect.first && aspect.second);
      const ascendant = !timeUnknown ? {
        sign: SIGN_NAMES[horoscope.Ascendant?.Sign?.key] || horoscope.Ascendant?.Sign?.label || '—',
        degree: formatDegree(horoscope.Ascendant?.ChartPosition?.Ecliptic?.DecimalDegrees || 0),
      } : null;
      const midheaven = !timeUnknown ? {
        sign: SIGN_NAMES[horoscope.Midheaven?.Sign?.key] || horoscope.Midheaven?.Sign?.label || '—',
        degree: formatDegree(horoscope.Midheaven?.ChartPosition?.Ecliptic?.DecimalDegrees || 0),
      } : null;

      if (!planets.length) throw new Error('Не удалось получить положения планет. Попробуй ещё раз.');
      setChart({
        planets, houses, aspects, ascendant, midheaven,
        city: location.displayName || location.name,
        timezone: normalizeTimeZone(origin.timezone?.name),
        birthDate, birthTime: timeUnknown ? null : birthTime,
        timeUnknown, highLatitude, latitude: location.latitude, longitude: location.longitude,
      });
      setChartSaved(false);
      setChartStorageError('');
      setReportUnlocked(false);
      setTransits(null);
      setTransitsError('');
    } catch (calculationError) {
      console.error('LUNORA natal chart:', calculationError);
      setError(calculationError.message || 'Не удалось рассчитать натальную карту.');
    } finally {
      setCalculating(false);
    }
  };

  const saveNatalChart = async () => {
    if (!chart || !initData || chartSaving) return;
    setChartSaving(true);
    setChartStorageError('');
    try {
      const response = await fetch(API_BASE + '/api/astro/natal-chart', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ initData, chart }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) throw new Error(data.error || 'Не удалось сохранить натальную карту.');
      setChart(data.chart);
      setChartSaved(true);
      setHasSavedChart(true);
      setConfirmDeleteChart(false);
    } catch (saveError) {
      setChartStorageError(saveError.message || 'Не удалось сохранить натальную карту.');
    } finally {
      setChartSaving(false);
    }
  };

  const deleteNatalChart = async () => {
    if (!initData || chartDeleting) return;
    setChartDeleting(true);
    setChartStorageError('');
    try {
      const response = await fetch(API_BASE + '/api/astro/natal-chart', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ initData }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) throw new Error(data.error || 'Не удалось удалить сохранённую карту.');
      setChart(null);
      setChartSaved(false);
      setHasSavedChart(false);
      setConfirmDeleteChart(false);
      setTransits(null);
      setTransitsError('');
    } catch (deleteError) {
      setChartStorageError(deleteError.message || 'Не удалось удалить сохранённую карту.');
    } finally {
      setChartDeleting(false);
    }
  };

  const [targetDate,setTargetDate]=useState('');
  const [solar,setSolar]=useState('');
  useEffect(()=>{setSolar('');setTargetDate('')},[chart]);
  function computeSolar(){
    try{
      const sun=chart.planets.find(p=>p.key==='sun'||p.name==='Солнце');
      function sky(date){
        const c=getZonedClock(date,chart.timezone);
        const origin=new Origin({...c,month:c.month-1,latitude:chart.latitude,longitude:chart.longitude});
        return new Horoscope({origin,houseSystem:'whole-sign',zodiac:'tropical',aspectTypes:['major'],aspectPoints:['bodies'],aspectWithPoints:['bodies'],language:'en'}).CelestialBodies.all;
      }
      const moment=solarReturn(chart.birthDate,2027,sun.longitude,d=>sky(d).find(p=>p.key==='sun').ChartPosition.Ecliptic.DecimalDegrees);
      const moon=sky(moment).find(p=>p.key==='moon');
      const sign=SIGN_NAMES[moon.Sign.key];
      setSolar('Возвращение Солнца примерно '+moment.toLocaleString('ru-RU',{timeZone:'UTC'})+' UTC. Луна · '+sign+'. Символическая тема года — '+SIGN_PLAIN[sign]+'. Как это может проявиться в твоих привычках?');
    }catch{setSolar('Не удалось рассчитать соляр. Пересчитай натальную карту.')}
  }
  const calculateCurrentTransits = (when=new Date()) => {
    if (!Number.isFinite(chart?.latitude) || !Number.isFinite(chart.longitude)) {
      setTransitsError('Не хватает координат места рождения. Пересчитай натальную карту.');
      return;
    }
    setTransitsLoading(true);
    setTransitsError('');
    try {
      const clock = getZonedClock(when, chart.timezone);
      const origin = new Origin({ year: clock.year, month: clock.month - 1, date: clock.date, hour: clock.hour, minute: clock.minute, latitude: chart.latitude, longitude: chart.longitude });
      const horoscope = new Horoscope({ origin, houseSystem: 'whole-sign', zodiac: 'tropical', aspectTypes: ['major'], aspectPoints: ['bodies'], aspectWithPoints: ['bodies'], language: 'en' });
      const currentPlanets = (horoscope.CelestialBodies?.all || []).map((planet) => ({
        key: planet.key, name: PLANET_NAMES[planet.key] || planet.label || planet.key,
        sign: SIGN_NAMES[planet.Sign?.key] || planet.Sign?.label || '—',
        longitude: Number(planet.ChartPosition?.Ecliptic?.DecimalDegrees), retrograde: Boolean(planet.isRetrograde),
      })).filter((planet) => Number.isFinite(planet.longitude) && PLANET_PLAIN[planet.name]);
      if (!currentPlanets.length) throw new Error('Не удалось получить текущие положения планет. Попробуй ещё раз.');
      const natalPlanets = chart.planets.filter((planet) => Number.isFinite(planet.longitude) && PLANET_PLAIN[planet.name] && !(chart.timeUnknown && planet.name === 'Луна'));
      const found = [];
      currentPlanets.forEach((transit) => natalPlanets.forEach((natal) => {
        let distance = Math.abs(transit.longitude - natal.longitude) % 360;
        if (distance > 180) distance = 360 - distance;
        TRANSIT_ASPECTS.forEach((aspect) => {
          const orb = Math.abs(distance - aspect.angle);
          if (orb <= aspect.orb) found.push({ id: transit.key + '-' + natal.key + '-' + aspect.name, transit, natal, name: aspect.name, orb: Number(orb.toFixed(2)) });
        });
      }));
      found.sort((first, second) => first.orb - second.orb);
      const localDate = formatZonedDate(when, chart.timezone, 'ru-RU');
      setTransits({ date: localDate, currentPlanets, aspects: found.slice(0, 12), total: found.length });
    } catch (calculationError) {
      console.error('LUNORA transits:', calculationError);
      setTransitsError(calculationError.message || 'Не удалось рассчитать транзиты.');
    } finally { setTransitsLoading(false); }
  };

  return <main className="content-page astro-page astro-natal-page">
    <button className="back-link" onClick={chart ? () => setChart(null) : onBack}><ArrowLeft size={16}/> {chart ? copy.backBirth : copy.backAstro}</button>
    <div className="astro-heading">
      <span className="eyebrow">LUNORA · ASTRO</span>
      <h2>{copy.natalTitle} <span>{copy.natalTitleAccent}</span></h2>
      <p>{copy.natalIntro}</p>
    </div>

    {!chart ? <>
      <div className="astro-mode-note"><Sparkles size={15}/><span>{copy.westernNatal}</span></div>
      <section className="astro-natal-form">
        <label>{copy.birthDate}<input type="date" value={birthDate} onChange={(event) => setBirthDate(event.target.value)} max={new Date().toISOString().slice(0, 10)}/></label>
        <label className={timeUnknown ? 'is-muted' : ''}>{copy.birthTime}<input type="time" value={birthTime} disabled={timeUnknown} onChange={(event) => setBirthTime(event.target.value)}/></label>
        <label className="astro-unknown-time"><input type="checkbox" checked={timeUnknown} onChange={(event) => { setTimeUnknown(event.target.checked); if (event.target.checked) setBirthTime(''); }}/> {copy.unknownTime}</label>
        <div className="astro-place-search">
          <label>{copy.cityCountry}<input type="text" value={placeQuery} onChange={(event) => { setPlaceQuery(event.target.value); setLocation(null); setLocations([]); }} placeholder="Например, Amsterdam, Netherlands" maxLength={120}/></label>
          <button type="button" onClick={searchPlace} disabled={searching}><Search size={16}/>{searching ? copy.searching : copy.findCity}</button>
        </div>
        {locations.length > 0 && <div className="astro-location-results">
          {locations.map((item, index) => <button type="button" key={item.displayName + index} onClick={() => { setLocation(item); setLocations([]); setPlaceQuery(item.displayName); setError(''); }}>
            <MapPin size={15}/><span>{item.displayName}</span>
          </button>)}
        </div>}
        {location && <div className="astro-location-selected"><MapPin size={15}/><span>{copy.selectedCity} {location.displayName}</span></div>}
        {error && <p className="astro-form-error">{error}</p>}
        {chartStorageLoading && <p className="astro-privacy-note">Проверяем, есть ли сохранённая карта…</p>}
        {chartStorageError && <p className="astro-form-error" role="alert">{chartStorageError}</p>}
        <button type="button" className="astro-calculate-button" onClick={calculateChart} disabled={chartStorageLoading || calculating || searching || !location}>
          <Sparkles size={16}/>{calculating ? copy.calculatingNatal : copy.calculateNatal}
        </button>
        <p className="astro-privacy-note"><Clock3 size={13}/> {copy.privacyNatal}</p>
      </section>
      <p className="astro-source">Поиск городов: OpenStreetMap contributors. <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">Условия и атрибуция</a>.</p>
    </> : <>
      <section className="astro-chart-summary">
        <span className="eyebrow">{copy.natalProfile}</span>
        <b>{chart.city}</b>
        <small>{chart.birthDate}{chart.birthTime ? ' · ' + chart.birthTime : ' · ' + copy.unknown} · {chart.timezone}</small>
        {chart.ascendant && <div className="astro-big-three">
          <div><small>Асцендент</small><b>{chart.ascendant.sign}</b><em>{chart.ascendant.degree}</em></div>
          <div><small>Середина неба</small><b>{chart.midheaven.sign}</b><em>{chart.midheaven.degree}</em></div>
        </div>}
      </section>
      <section className="astro-chart-storage" aria-live="polite">
        <div>
          <b>{chartSaved ? copy.saved : copy.saveQuestion}</b>
          <p>{chartSaved
            ? copy.savedDescription
            : copy.saveDescription}</p>
        </div>
        <div className="astro-chart-storage-actions">
          {!chartSaved && <button type="button" onClick={saveNatalChart} disabled={chartSaving || !initData}>
            {chartSaving ? copy.saving : copy.save}
          </button>}
          {hasSavedChart && !confirmDeleteChart && <button type="button" className="secondary" onClick={() => setConfirmDeleteChart(true)}>{copy.deleteSaved}</button>}
          {hasSavedChart && confirmDeleteChart && <div className="astro-chart-delete-confirm">
            <span>{copy.deleteQuestion}</span>
            <button type="button" className="secondary" disabled={chartDeleting} onClick={() => setConfirmDeleteChart(false)}>{copy.cancel}</button>
            <button type="button" className="danger" disabled={chartDeleting} onClick={deleteNatalChart}>{chartDeleting ? copy.deleting : copy.yesDelete}</button>
          </div>}
        </div>
        {chartStorageLoading && <small>{copy.checking}</small>}
        {chartStorageError && <p className="astro-form-error" role="alert">{chartStorageError}</p>}
        {!initData && <small>{copy.telegramSave}</small>}
      </section>
      {chart.timeUnknown && <div className="astro-result-warning">Время рождения неизвестно. Планеты рассчитаны для условного местного полудня; Луна и планеты рядом с границей знака могут иметь другое положение. Асцендент и дома не отображаются.</div>}
      {chart.highLatitude && <div className="astro-result-warning">Широта места рождения выше 60°. Система Плацидуса в таких широтах может давать нестабильные дома, поэтому дома не показываются.</div>}
      <section className="universe-tools"><h3>Соляр 2027</h3>
        <p>Время возвращения Солнца к натальной долготе и лунная тема года.</p>
        {chart.timeUnknown?<p>Для расчёта укажи время рождения.</p>:premium?.allowed('u_solar')?<button onClick={computeSolar}>Рассчитать соляр</button>:premium?.buy('u_solar','Открыть соляр')}
        <p role="status">{solar}</p>
        <h3>Транзиты на дату</h3>
        {premium?.allowed('u_transits')?<><input aria-label="Дата транзитов" type="date" value={targetDate} onChange={e=>setTargetDate(e.target.value)}/>
          <button disabled={!targetDate} onClick={()=>calculateCurrentTransits(new Date(targetDate+'T12:00Z'))}>Рассчитать на 12:00 UTC</button></>:premium?.buy('u_transits','Выбор даты')}
      </section>
      <section className="astro-transits-card">
        <div className="astro-transits-heading"><span className="eyebrow">LUNORA · ASTRO TRANSITS</span><h3>{copy.transitsTitle}</h3><p>{copy.transitsIntro}</p></div>
        <button type="button" className="astro-transits-button" onClick={()=>calculateCurrentTransits()} disabled={transitsLoading}><Sparkles size={16}/>{transitsLoading ? copy.calculatingTransits : transits ? copy.refreshTransits : copy.calculateTransits}</button>
        {transitsError && <p className="astro-form-error" role="alert">{transitsError}</p>}
        {transits && <div className="astro-transits-results">
          <div className="astro-transits-date">РАСЧЁТ НА {transits.date.toLocaleUpperCase()} · {transits.currentPlanets.length} ПЛАНЕТ</div>
          {transits.aspects.length ? <><p className="astro-transits-summary">Найдено активных аспектов: {transits.total}. Показаны самые точные.</p>
            {transits.aspects.map((item) => <article className="astro-transit-item" key={item.id}><div className="astro-transit-meta"><b>{item.transit.name}</b><span>{item.transit.sign}{item.transit.retrograde ? ' · ℞' : ''}</span><i>{item.name}</i><b>{item.natal.name}</b><small>орбис {item.orb.toFixed(2)}°</small></div><p>{getTransitInterpretation(item.transit, item.natal, item)}</p></article>)}
          </> : <p className="astro-transits-empty">На момент расчёта не найдено точных мажорных аспектов в выбранных орбисах. Обнови транзиты позже — положения планет меняются.</p>}
          {chart.timeUnknown && <p className="astro-report-caveat">Время рождения неизвестно: аспектов к натальной Луне нет в расчёте, поскольку её положение может быть неточным.</p>}
          <small className="astro-transits-disclaimer">Транзиты — символический астрологический инструмент для саморефлексии, а не научный прогноз или основание для финансовых, медицинских и других важных решений.</small>
        </div>}
      </section>
      <section className="astro-result-section">
        <h3>{copy.planetPositions}</h3>
        <div className="astro-planet-positions">
          {chart.planets.map((planet) => <div key={planet.key}>
            <span>{planet.name}{planet.retrograde ? ' ℞' : ''}</span><b>{planet.sign}</b><small>{planet.degree}{planet.house ? ' · дом ' + planet.house : ''}</small>
          </div>)}
        </div>
      </section>
      {chart.houses.length > 0 && <section className="astro-result-section">
        <h3>{copy.houses}</h3>
        <div className="astro-house-grid">{chart.houses.map((house) => <div key={house.number}><small>{house.number} дом</small><b>{house.sign}</b><em>{house.degree}</em></div>)}</div>
      </section>}
      {chart.aspects.length > 0 && <section className="astro-result-section">
        <h3>{copy.aspects}</h3>
        <div className="astro-aspect-list">{chart.aspects.slice(0, 24).map((aspect, index) => <div key={aspect.first + aspect.second + aspect.name + index}>
          <span>{aspect.first} — {aspect.second}</span><b>{aspect.name}</b><small>{aspect.orb}°</small>
        </div>)}</div>
      </section>}
      {!reportUnlocked ? <section className="astro-report-offer">
        <span className="eyebrow">LUNORA · ПЕРСОНАЛЬНЫЙ РАЗБОР</span><h3>{copy.reportQuestion}</h3>
        <p>{copy.reportIntro}</p>
        <div className="astro-report-price"><b>{adminAllowed ? copy.test : copy.stars}</b><span>{adminAllowed ? copy.adminFree : copy.oneTime}</span></div>
        <button type="button" className="astro-report-buy" disabled={paymentLoading || reportAccessLoading} onClick={() => onPurchase?.('astro_report_99', () => setReportUnlocked(true))}><Sparkles size={16}/>{reportAccessLoading ? copy.checkingAccess : paymentLoading ? copy.processing : adminAllowed ? copy.openFree : copy.buyReport}</button>
        <small>{copy.restoreAccess}</small>
      </section> : <section className="astro-full-report">
        <span className="eyebrow">{copy.fullReport}</span><h3>{copy.reportTitle}</h3>
        {(() => { const report=buildNatalReport(chart); return <>
          <p className="astro-report-intro">{copy.reportCaveat}</p>
          <h4>{copy.yourCore}</h4>{report.bigThree.map(x=><article key={x.title}><b>{x.title}</b><p>{x.text}</p></article>)}
          <h4>{copy.deepSections}</h4>
          <div className="astro-deep-sections">{report.deepSections.map(section=><article className="astro-deep-card" key={section.id}>
            <h5>{section.title}</h5><p className="astro-deep-intro">{section.intro}</p>
            {section.items.length ? section.items.map((item,index)=><p className="astro-deep-item" key={index}>{item}</p>) : <p className="astro-deep-item">Для этого раздела в карте недостаточно рассчитанных показателей.</p>}
            <div className="astro-deep-questions"><b>{copy.questions}</b><ul>{section.questions.map(q=><li key={q}>{q}</li>)}</ul></div>
          </article>)}</div>
          <h4>{copy.planetsThemes}</h4>{report.planetReadings.map(x=><article key={x.title}><b>{x.title}</b><p>{x.text}</p>{x.house&&<small>Планета находится в {x.house} доме — тема: {HOUSE_PLAIN[x.house]}.</small>}</article>)}
          {report.houseReadings.length>0&&<><h4>{copy.natalHouses}</h4>{report.houseReadings.map(x=><article key={x.title}><b>{x.title}</b><p>{x.text}</p></article>)}</>}
          {report.aspects.length>0&&<><h4>{copy.planetLinks}</h4>{report.aspects.map(x=><article key={x.title}><b>{x.title}</b><p>{x.text}</p></article>)}</>}
          <h4>{copy.applyLife}</h4><ul>{report.practical.map(x=><li key={x}>{x}</li>)}</ul>
          {chart.timeUnknown&&<p className="astro-report-caveat">Поскольку время рождения неизвестно, Асцендент и дома не включены. Положение Луны и планет рядом с границей знака может быть приблизительным.</p>}
          {chart.highLatitude&&<p className="astro-report-caveat">Для этой широты дома не показываются, поскольку система Плацидуса может быть нестабильной.</p>}
        </>; })()}
      </section>}
      <p className="astro-source">Астрологическая интерпретация — символическая практика, не научный прогноз. Расчёт: circular-natal-horoscope-js · Moshier ephemeris.</p>
      <button type="button" className="astro-recalculate-button" onClick={() => setChart(null)}><RotateCcw size={15}/> Рассчитать другую карту</button>
    </>}
  </main>;
}

