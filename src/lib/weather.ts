import { useEffect, useState } from 'react';
import type { TKey } from '@/i18n';
import { api, type Farm } from './api';
import type { Task } from './db';
import type { PictoName } from './pictos';

export type Sky = 'sun' | 'partly' | 'cloud' | 'rain' | 'storm' | 'fog';
export type Day = { date: string; t_min: number; t_max: number; rain_mm: number; wind_ms: number; sky: Sky };
export type Forecast = { located: boolean; updated_at?: string; days: Day[]; source?: string; fetchedAt: number };

export const SKY_PICTO: Record<Sky, PictoName> = {
  sun: 'sun', partly: 'sun-behind-small-cloud', cloud: 'cloud', rain: 'cloud-with-rain', storm: 'cloud-with-lightning-and-rain', fog: 'fog',
};
export const skyLabel = (s: Sky) => `sky.${s}` as TKey;

const key = (fid: string) => `fb.weather.${fid}`;
const read = (fid: string): Forecast | null => {
  try { const v = localStorage.getItem(key(fid)); return v ? (JSON.parse(v) as Forecast) : null; } catch { return null; }
};

// The forecast is kept on the phone: it shows offline, and is asked again
// at most every 30 minutes (the server caches it too).
export function useForecast(farm: Farm | null) {
  const [f, setF] = useState<Forecast | null>(() => (farm ? read(farm.id) : null));
  useEffect(() => {
    if (!farm) return;
    const cached = read(farm.id);
    setF(cached);
    const stale = !cached || Date.now() - cached.fetchedAt > 30 * 60_000 || cached.located !== (farm.lat != null);
    if (!stale || !navigator.onLine) return;
    api<Omit<Forecast, 'fetchedAt'>>('GET', `/farms/${farm.id}/weather`)
      .then((r) => {
        const next = { ...r, fetchedAt: Date.now() };
        try { localStorage.setItem(key(farm.id), JSON.stringify(next)); } catch { /* full: keep it on screen */ }
        setF(next);
      })
      .catch(() => {});
  }, [farm?.id, farm?.lat, farm?.lon]); // eslint-disable-line react-hooks/exhaustive-deps
  // Days already past are dropped, so an old forecast never shows yesterday.
  const today = new Date().toISOString().slice(0, 10);
  return f ? { ...f, days: f.days.filter((d) => d.date >= today) } : null;
}

// Asks the phone where it is, once, and keeps it rounded (about 1 km).
export function locateFarm(farm: Farm): Promise<Farm> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) { reject(new Error('no_gps')); return; }
    navigator.geolocation.getCurrentPosition(
      (p) => api<Farm>('PATCH', `/farms/${farm.id}`, {
        lat: Math.round(p.coords.latitude * 100) / 100, lon: Math.round(p.coords.longitude * 100) / 100,
      }).then(resolve, reject),
      (e) => reject(new Error(e.code === 1 ? 'gps_denied' : 'gps_failed')),
      { enableHighAccuracy: false, timeout: 20_000, maximumAge: 10 * 60_000 },
    );
  });
}

export type Alert = { id: string; picto: PictoName; key: TKey; vars: Record<string, string>; tone: 'warn' | 'info' };

export const CROPS = ['cereals', 'vegetables', 'fruits', 'tubers', 'cash_crops'];
export const ANIMALS = ['poultry', 'cattle', 'goats', 'pigs', 'fish', 'bees', 'small_livestock'];
// Tasks that rain spoils: spraying, fertilizer, sowing, harvest.
const RAIN_SENSITIVE: string[] = ['lady-beetle', 'bucket', 'seedling', 'basket'];

// What the next days mean for the work: a few plain alerts, most urgent first.
export function weatherAlerts(days: Day[], activities: string[], tasks: Task[], dayName: (d: string) => string): Alert[] {
  const out: Alert[] = [];
  const soon = days.slice(0, 3);
  const wet = soon.find((d) => d.rain_mm >= 10 || d.sky === 'storm');
  if (wet) {
    const hit = tasks.find((t) => !t.doneOn && t.dueOn && RAIN_SENSITIVE.includes(t.picto) && t.dueOn >= days[0].date && t.dueOn <= wet.date);
    out.push(hit
      ? { id: 'rain-task', picto: 'cloud-with-rain', tone: 'warn', key: 'wx.rainTask', vars: { day: dayName(wet.date), task: hit.title } }
      : { id: 'rain', picto: wet.sky === 'storm' ? 'cloud-with-lightning-and-rain' : 'cloud-with-rain', tone: 'warn', key: 'wx.heavyRain', vars: { day: dayName(wet.date), mm: String(Math.round(wet.rain_mm)) } });
  }
  const windy = soon.find((d) => d.wind_ms >= 10);
  if (windy) out.push({ id: 'wind', picto: 'wind-face', tone: 'warn', key: 'wx.wind', vars: { day: dayName(windy.date) } });
  const hot = days.slice(0, 5).find((d) => d.t_max >= 38);
  if (hot && activities.some((a) => ANIMALS.includes(a))) out.push({ id: 'heat', picto: 'hot-face', tone: 'warn', key: 'wx.heat', vars: { day: dayName(hot.date), t: String(hot.t_max) } });
  const five = days.slice(0, 5);
  if (five.length === 5 && five.reduce((s, d) => s + d.rain_mm, 0) < 1 && five.some((d) => d.t_max >= 32) && activities.some((a) => CROPS.includes(a))) {
    out.push({ id: 'dry', picto: 'droplet', tone: 'info', key: 'wx.dry', vars: {} });
  }
  return out;
}

export const rainOn = (days: Day[] | undefined, date: string | null) => (date ? days?.find((d) => d.date === date) : undefined);
