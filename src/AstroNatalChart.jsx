import React, { useState } from 'react';
import { ArrowLeft, Search, Sparkles, MapPin, Clock3, RotateCcw } from 'lucide-react';
import astrologyLibrary from 'circular-natal-horoscope-js/dist/index.js';
import './astro-natal.css';
const { Origin, Horoscope } = astrologyLibrary;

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

export default function AstroNatalChart({ onBack }) {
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
        timezone: origin.timezone?.name || 'часовой пояс определён по координатам',
        birthDate, birthTime: timeUnknown ? null : birthTime,
        timeUnknown, highLatitude,
      });
    } catch (calculationError) {
      console.error('LUNORA natal chart:', calculationError);
      setError(calculationError.message || 'Не удалось рассчитать натальную карту.');
    } finally {
      setCalculating(false);
    }
  };

  return <main className="content-page astro-page astro-natal-page">
    <button className="back-link" onClick={chart ? () => setChart(null) : onBack}><ArrowLeft size={16}/> {chart ? 'К данным рождения' : 'Назад к ASTRO'}</button>
    <div className="astro-heading">
      <span className="eyebrow">LUNORA · ASTRO</span>
      <h2>Твоя <span>натальная карта</span></h2>
      <p>Планеты, знаки, дома и аспекты по месту и времени рождения.</p>
    </div>

    {!chart ? <>
      <div className="astro-mode-note"><Sparkles size={15}/><span>Западная астрология · тропический зодиак · система домов Плацидуса.</span></div>
      <section className="astro-natal-form">
        <label>Дата рождения<input type="date" value={birthDate} onChange={(event) => setBirthDate(event.target.value)} max={new Date().toISOString().slice(0, 10)}/></label>
        <label className={timeUnknown ? 'is-muted' : ''}>Время рождения<input type="time" value={birthTime} disabled={timeUnknown} onChange={(event) => setBirthTime(event.target.value)}/></label>
        <label className="astro-unknown-time"><input type="checkbox" checked={timeUnknown} onChange={(event) => { setTimeUnknown(event.target.checked); if (event.target.checked) setBirthTime(''); }}/> Точное время неизвестно</label>
        <div className="astro-place-search">
          <label>Город и страна рождения<input type="text" value={placeQuery} onChange={(event) => { setPlaceQuery(event.target.value); setLocation(null); setLocations([]); }} placeholder="Например, Amsterdam, Netherlands" maxLength={120}/></label>
          <button type="button" onClick={searchPlace} disabled={searching}><Search size={16}/>{searching ? 'Ищем…' : 'Найти город'}</button>
        </div>
        {locations.length > 0 && <div className="astro-location-results">
          {locations.map((item, index) => <button type="button" key={item.displayName + index} onClick={() => { setLocation(item); setLocations([]); setPlaceQuery(item.displayName); setError(''); }}>
            <MapPin size={15}/><span>{item.displayName}</span>
          </button>)}
        </div>}
        {location && <div className="astro-location-selected"><MapPin size={15}/><span>Выбран город: {location.displayName}</span></div>}
        {error && <p className="astro-form-error">{error}</p>}
        <button type="button" className="astro-calculate-button" onClick={calculateChart} disabled={calculating || searching || !location}>
          <Sparkles size={16}/>{calculating ? 'Рассчитываем карту…' : 'Рассчитать натальную карту'}
        </button>
        <p className="astro-privacy-note"><Clock3 size={13}/> Данные рождения не сохраняются в LUNORA. Для поиска города отправляется только его название.</p>
      </section>
      <p className="astro-source">Поиск городов: OpenStreetMap contributors. <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">Условия и атрибуция</a>.</p>
    </> : <>
      <section className="astro-chart-summary">
        <span className="eyebrow">НАТАЛЬНЫЙ ПРОФИЛЬ</span>
        <b>{chart.city}</b>
        <small>{chart.birthDate}{chart.birthTime ? ' · ' + chart.birthTime : ' · время неизвестно'} · {chart.timezone}</small>
        {chart.ascendant && <div className="astro-big-three">
          <div><small>Асцендент</small><b>{chart.ascendant.sign}</b><em>{chart.ascendant.degree}</em></div>
          <div><small>Середина неба</small><b>{chart.midheaven.sign}</b><em>{chart.midheaven.degree}</em></div>
        </div>}
      </section>
      {chart.timeUnknown && <div className="astro-result-warning">Время рождения неизвестно. Планеты рассчитаны для условного местного полудня; Луна и планеты рядом с границей знака могут иметь другое положение. Асцендент и дома не отображаются.</div>}
      {chart.highLatitude && <div className="astro-result-warning">Широта места рождения выше 60°. Система Плацидуса в таких широтах может давать нестабильные дома, поэтому дома не показываются.</div>}
      <section className="astro-result-section">
        <h3>Положения планет</h3>
        <div className="astro-planet-positions">
          {chart.planets.map((planet) => <div key={planet.key}>
            <span>{planet.name}{planet.retrograde ? ' ℞' : ''}</span><b>{planet.sign}</b><small>{planet.degree}{planet.house ? ' · дом ' + planet.house : ''}</small>
          </div>)}
        </div>
      </section>
      {chart.houses.length > 0 && <section className="astro-result-section">
        <h3>12 домов · Плацидус</h3>
        <div className="astro-house-grid">{chart.houses.map((house) => <div key={house.number}><small>{house.number} дом</small><b>{house.sign}</b><em>{house.degree}</em></div>)}</div>
      </section>}
      {chart.aspects.length > 0 && <section className="astro-result-section">
        <h3>Основные аспекты</h3>
        <div className="astro-aspect-list">{chart.aspects.slice(0, 24).map((aspect, index) => <div key={aspect.first + aspect.second + aspect.name + index}>
          <span>{aspect.first} — {aspect.second}</span><b>{aspect.name}</b><small>{aspect.orb}°</small>
        </div>)}</div>
      </section>}
      <p className="astro-source">Астрологическая интерпретация — символическая практика, не научный прогноз. Расчёт: circular-natal-horoscope-js · Moshier ephemeris.</p>
      <button type="button" className="astro-recalculate-button" onClick={() => setChart(null)}><RotateCcw size={15}/> Рассчитать другую карту</button>
    </>}
  </main>;
}
