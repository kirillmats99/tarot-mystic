const text = (value, max = 160) => typeof value === 'string' ? value.trim().slice(0, max) : '';

const validIsoDate = (value) => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
    && date.getTime() <= Date.now();
};

const finite = (value, min, max) => value !== null && value !== '' && typeof value !== 'boolean'
  && Number.isFinite(Number(value)) && Number(value) >= min && Number(value) <= max;

function normalizePlanet(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const longitude = Number(value.longitude);
  if (!text(value.key, 40) || !text(value.name, 60) || !text(value.sign, 40)
    || !text(value.degree, 30) || !finite(longitude, 0, 360)) return null;
  const house = value.house == null ? null : Number(value.house);
  if (house !== null && (!Number.isInteger(house) || house < 1 || house > 12)) return null;
  return {
    key: text(value.key, 40), name: text(value.name, 60), sign: text(value.sign, 40),
    degree: text(value.degree, 30), longitude, house, retrograde: Boolean(value.retrograde),
  };
}

function normalizeHouse(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const number = Number(value.number);
  if (!Number.isInteger(number) || number < 1 || number > 12 || !text(value.sign, 40) || !text(value.degree, 30)) return null;
  return { number, sign: text(value.sign, 40), degree: text(value.degree, 30) };
}

function normalizeAspect(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const orb = Number(value.orb);
  if (!text(value.first, 60) || !text(value.second, 60) || !text(value.name, 40) || !finite(orb, 0, 180)) return null;
  return { first: text(value.first, 60), second: text(value.second, 60), name: text(value.name, 40), orb: orb.toFixed(1) };
}

function normalizePoint(value) {
  if (value == null) return null;
  if (typeof value !== 'object' || Array.isArray(value) || !text(value.sign, 40) || !text(value.degree, 30)) return null;
  return { sign: text(value.sign, 40), degree: text(value.degree, 30) };
}

export function normalizeNatalChart(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Проверь данные натальной карты.');
  if (!validIsoDate(value.birthDate) || !text(value.city, 160) || !text(value.timezone, 100)
    || typeof value.timeUnknown !== 'boolean' || typeof value.highLatitude !== 'boolean'
    || !finite(value.latitude, -90, 90) || !finite(value.longitude, -180, 180)
    || !Array.isArray(value.planets) || value.planets.length < 1 || value.planets.length > 20
    || !Array.isArray(value.houses) || value.houses.length > 12
    || !Array.isArray(value.aspects) || value.aspects.length > 100) {
    throw new Error('Данные натальной карты заполнены некорректно.');
  }
  if ((value.timeUnknown && value.birthTime != null)
    || (!value.timeUnknown && (typeof value.birthTime !== 'string' || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value.birthTime)))) {
    throw new Error('Проверь время рождения.');
  }
  const planets = value.planets.map(normalizePlanet);
  const houses = value.houses.map(normalizeHouse);
  const aspects = value.aspects.map(normalizeAspect);
  const ascendant = normalizePoint(value.ascendant);
  const midheaven = normalizePoint(value.midheaven);
  if (planets.some(item => !item) || houses.some(item => !item) || aspects.some(item => !item)
    || (value.ascendant != null && !ascendant) || (value.midheaven != null && !midheaven)) {
    throw new Error('В карте обнаружены некорректные показатели.');
  }
  return {
    planets, houses, aspects, ascendant, midheaven,
    city: text(value.city, 160), timezone: text(value.timezone, 100),
    birthDate: value.birthDate, birthTime: value.birthTime || null,
    timeUnknown: value.timeUnknown, highLatitude: value.highLatitude,
    latitude: Number(value.latitude), longitude: Number(value.longitude),
  };
}
