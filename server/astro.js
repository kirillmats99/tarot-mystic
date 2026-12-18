const geocodeCache = new Map();
let geocodeQueue = Promise.resolve();
let lastGeocodeAt = 0;

export function searchBirthPlaces(query) {
  const normalized = String(query || '').trim().replace(/\\s+/g, ' ');
  if (normalized.length < 2 || normalized.length > 120) {
    return Promise.reject(new Error('Введите название города длиной от 2 до 120 символов.'));
  }

  const cacheKey = normalized.toLocaleLowerCase();
  const task = geocodeQueue.then(async () => {
    const cached = geocodeCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) return cached.locations;

    const wait = Math.max(0, 1100 - (Date.now() - lastGeocodeAt));
    if (wait) await new Promise((resolve) => setTimeout(resolve, wait));
    lastGeocodeAt = Date.now();

    const url = new URL('https://nominatim.openstreetmap.org/search');
    url.searchParams.set('format', 'jsonv2');
    url.searchParams.set('addressdetails', '1');
    url.searchParams.set('limit', '5');
    url.searchParams.set('q', normalized);

    const response = await fetch(url, {
      headers: {
        'User-Agent': 'LUNORA-Astro/1.0 (+https://lunora-xo8q.onrender.com)',
        'Referer': 'https://lunora-xo8q.onrender.com/',
        'Accept-Language': 'ru,en',
      },
      signal: AbortSignal.timeout(9000),
    });
    if (!response.ok) throw new Error('Сервис поиска городов временно недоступен.');

    const payload = await response.json();
    const locations = (Array.isArray(payload) ? payload : [])
      .map((item) => ({
        name: String(item.name || item.display_name || '').slice(0, 160),
        displayName: String(item.display_name || item.name || '').slice(0, 240),
        latitude: Number(item.lat),
        longitude: Number(item.lon),
      }))
      .filter((item) => item.name && Number.isFinite(item.latitude)
        && Number.isFinite(item.longitude)
        && item.latitude >= -90 && item.latitude <= 90
        && item.longitude >= -180 && item.longitude <= 180);

    if (geocodeCache.size > 500) {
      const oldestKey = geocodeCache.keys().next().value;
      if (oldestKey) geocodeCache.delete(oldestKey);
    }
    geocodeCache.set(cacheKey, { locations, expiresAt: Date.now() + 30 * 24 * 60 * 60 * 1000 });
    return locations;
  });

  geocodeQueue = task.catch(() => undefined);
  return task;
}
