import * as astrologyLibrary from 'circular-natal-horoscope-js/dist/index.js';

const { Origin, Horoscope } = astrologyLibrary.default?.Origin ? astrologyLibrary.default : astrologyLibrary;

const PLANETS = {
  sun: { ru: 'Солнце', en: 'Sun' },
  moon: { ru: 'Луна', en: 'Moon' },
  mercury: { ru: 'Меркурий', en: 'Mercury' },
  venus: { ru: 'Венера', en: 'Venus' },
  mars: { ru: 'Марс', en: 'Mars' },
  jupiter: { ru: 'Юпитер', en: 'Jupiter' },
  saturn: { ru: 'Сатурн', en: 'Saturn' },
  uranus: { ru: 'Уран', en: 'Uranus' },
  neptune: { ru: 'Нептун', en: 'Neptune' },
  pluto: { ru: 'Плутон', en: 'Pluto' },
};
const ASPECTS = [
  { key: 'conjunction', angle: 0, orb: 3.5, ru: 'Соединение', en: 'Conjunction' },
  { key: 'sextile', angle: 60, orb: 3, ru: 'Секстиль', en: 'Sextile' },
  { key: 'square', angle: 90, orb: 3.5, ru: 'Квадрат', en: 'Square' },
  { key: 'trine', angle: 120, orb: 3.5, ru: 'Трин', en: 'Trine' },
  { key: 'opposition', angle: 180, orb: 3.5, ru: 'Оппозиция', en: 'Opposition' },
];

export function angularDistance(first, second) {
  const a = Number(first);
  const b = Number(second);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  const raw = Math.abs((((a % 360) + 360) % 360) - (((b % 360) + 360) % 360));
  return Math.min(raw, 360 - raw);
}

export function matchMajorAspect(distance) {
  if (!Number.isFinite(distance)) return null;
  let best = null;
  for (const aspect of ASPECTS) {
    const orb = Math.abs(distance - aspect.angle);
    if (orb <= aspect.orb && (!best || orb < best.orb)) best = { ...aspect, orb };
  }
  return best;
}

function readTransitBodies(horoscope) {
  return (horoscope.CelestialBodies?.all || []).map((body) => ({
    key: body.key,
    longitude: Number(body.ChartPosition?.Ecliptic?.DecimalDegrees),
  })).filter((body) => PLANETS[body.key] && Number.isFinite(body.longitude));
}

function makeLocalNoon(date, chart) {
  return new Origin({
    year: date.getFullYear(),
    month: date.getMonth(),
    date: date.getDate(),
    hour: 12,
    minute: 0,
    latitude: Number(chart.latitude),
    longitude: Number(chart.longitude),
  });
}

export function buildNatalTransitForecast(chart, period = 'week', startDate = new Date()) {
  if (!chart || !Array.isArray(chart.planets) || !chart.planets.length
    || !Number.isFinite(Number(chart.latitude)) || !Number.isFinite(Number(chart.longitude))) {
    throw new Error('A saved natal chart with birth-place coordinates is required.');
  }
  if (!(startDate instanceof Date) || Number.isNaN(startDate.getTime())) {
    throw new Error('A valid forecast start date is required.');
  }
  const sampleCount = period === 'week'
    ? 7
    : period === 'month'
      ? Math.max(1, new Date(startDate.getFullYear(), startDate.getMonth() + 1, 0).getDate() - startDate.getDate() + 1)
      : 0;
  if (!sampleCount) throw new Error('Forecast period must be week or month.');

  const natalBodies = chart.planets.filter((body) =>
    PLANETS[body.key] && Number.isFinite(Number(body.longitude))
    && !(chart.timeUnknown && body.key === 'moon')
  );
  if (!natalBodies.length) throw new Error('The saved natal chart has no usable planetary positions.');

  const aggregate = new Map();
  for (let offset = 0; offset < sampleCount; offset += 1) {
    const date = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + offset, 12, 0, 0);
    const origin = makeLocalNoon(date, chart);
    const horoscope = new Horoscope({
      origin,
      houseSystem: 'whole-sign',
      zodiac: 'tropical',
      aspectTypes: ['major'],
      aspectPoints: ['bodies'],
      aspectWithPoints: ['bodies'],
      language: 'en',
    });
    const transitBodies = readTransitBodies(horoscope).filter((body) => body.key !== 'moon');
    const dateKey = [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');

    for (const transit of transitBodies) {
      for (const natal of natalBodies) {
        const distance = angularDistance(transit.longitude, natal.longitude);
        const aspect = matchMajorAspect(distance);
        if (!aspect) continue;
        const id = [transit.key, natal.key, aspect.key].join(':');
        const current = aggregate.get(id) || {
          id,
          transitKey: transit.key,
          natalKey: natal.key,
          aspectKey: aspect.key,
          count: 0,
          bestOrb: Infinity,
          sampleDates: [],
        };
        current.count += 1;
        current.bestOrb = Math.min(current.bestOrb, aspect.orb);
        current.sampleDates.push(dateKey);
        aggregate.set(id, current);
      }
    }
  }

  const aspects = [...aggregate.values()]
    .sort((a, b) => b.count - a.count || a.bestOrb - b.bestOrb)
    .slice(0, 8)
    .map((item) => ({
      ...item,
      bestOrb: Number(item.bestOrb.toFixed(2)),
      transit: PLANETS[item.transitKey],
      natal: PLANETS[item.natalKey],
      aspect: ASPECTS.find((aspect) => aspect.key === item.aspectKey),
    }));

  return {
    period,
    sampleCount,
    sampledAt: 'local-noon',
    aspects,
  };
}
