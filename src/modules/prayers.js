import { PRAYER_NAMES } from '../data/surahs.js';

export async function fetchPrayerTimes(city, country, method=2) {
  const url = `https://api.aladhan.com/v1/timingsByCity`
    + `?city=${encodeURIComponent(city)}`
    + `&country=${encodeURIComponent(country)}`
    + `&method=${method}`;
  const res  = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  if (json.code !== 200) throw new Error(json.data || 'API error');
  return {
    timings:  json.data.timings,
    hijriDate: json.data.date.hijri,
    // The API reports the city's own zone (e.g. Asia/Riyadh). The countdown
    // must be computed against it, not the visitor's clock.
    timezone: json.data.meta?.timezone || null,
  };
}

/** Minutes since midnight in the browser's zone — used when the API gives no zone. */
export function localMinutes() {
  const now = new Date();
  return now.getHours()*60 + now.getMinutes();
}

export function getNextPrayer(timings, nowMinutes) {
  if (!timings) return null;
  const nowM = typeof nowMinutes === 'number' ? nowMinutes : localMinutes();
  for (const p of PRAYER_NAMES) {
    if (p.key === 'Sunrise') continue;
    const t = timings[p.key]; if (!t) continue;
    const [h,m] = t.split(':').map(Number);
    if (h*60+m > nowM) return { ...p, timeStr:t };
  }
  const fajr = timings['Fajr'];
  return fajr ? { ...PRAYER_NAMES[0], timeStr:fajr } : null;
}
