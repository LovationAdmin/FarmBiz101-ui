const pad = (n: number) => String(n).padStart(2, '0');
export const isoDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const isoMonth = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
export const today = () => isoDay(new Date());
export const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return isoDay(d); };
export const thisMonth = () => isoMonth(new Date());
export function shiftMonth(month: string, delta: number) {
  const [y, m] = month.split('-').map(Number);
  return isoMonth(new Date(y, m - 1 + delta, 1));
}
export function monthLabel(month: string, locale: string) {
  const [y, m] = month.split('-').map(Number);
  const s = new Date(y, m - 1, 1).toLocaleDateString(locale, { month: 'long', year: 'numeric' });
  return s.charAt(0).toUpperCase() + s.slice(1);
}
export function dayLabel(day: string, locale: string, t: (k: 'entry.today' | 'entry.yesterday') => string) {
  if (day === today()) return t('entry.today');
  if (day === yesterday()) return t('entry.yesterday');
  const [y, m, d] = day.split('-').map(Number);
  const s = new Date(y, m - 1, d).toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' });
  return s.charAt(0).toUpperCase() + s.slice(1);
}
