const MAX_PROFILES = 30;
const RELATIONS = new Set(['Близкий человек', 'Партнёр', 'Семья', 'Друг', 'Коллега', 'Другое']);
function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + 'T00:00:00.000Z');
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value &&
    Number(value.slice(0, 4)) >= 1900 && value <= new Date().toISOString().slice(0, 10);
}
export function normalizePeopleProfiles(value) {
  if (!Array.isArray(value) || value.length > MAX_PROFILES) throw new TypeError('Можно сохранить не более 30 профилей MY PEOPLE.');
  const ids = new Set();
  return value.map((raw) => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new TypeError('Проверь данные профиля MY PEOPLE.');
    const id = typeof raw.id === 'string' ? raw.id.trim() : '';
    const name = typeof raw.name === 'string' ? raw.name.trim() : '';
    const relation = typeof raw.relation === 'string' && RELATIONS.has(raw.relation) ? raw.relation : 'Другое';
    const birthDate = raw.birthDate;
    const unknownTime = raw.unknownTime === true;
    const birthTime = typeof raw.birthTime === 'string' ? raw.birthTime : '';
    const location = raw.location;
    if (!id || id.length > 80 || ids.has(id)) throw new TypeError('У каждого профиля должен быть уникальный идентификатор.');
    if (!name || name.length > 50 || /[<>]/.test(name)) throw new TypeError('Имя должно содержать от 1 до 50 символов.');
    if (!validDate(birthDate)) throw new TypeError('Укажи корректную дату рождения в прошлом.');
    if (!unknownTime && !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(birthTime)) throw new TypeError('Укажи время рождения или отметь, что оно неизвестно.');
    if (!location || typeof location !== 'object') throw new TypeError('Для каждого профиля нужно выбрать город рождения.');
    const locationName = typeof location.name === 'string' ? location.name.trim() : '';
    const displayName = typeof location.displayName === 'string' ? location.displayName.trim() : '';
    const latitude = Number(location.latitude), longitude = Number(location.longitude);
    if (!locationName || !displayName || locationName.length > 120 || displayName.length > 160 ||
        !Number.isFinite(latitude) || latitude < -90 || latitude > 90 ||
        !Number.isFinite(longitude) || longitude < -180 || longitude > 180) throw new TypeError('Проверь выбранный город рождения.');
    ids.add(id);
    return { id, name, relation, birthDate, birthTime: unknownTime ? '' : birthTime, unknownTime,
      location: { name: locationName, displayName, latitude, longitude },
      updatedAt: typeof raw.updatedAt === 'string' && raw.updatedAt.length <= 40 ? raw.updatedAt : null };
  });
}
