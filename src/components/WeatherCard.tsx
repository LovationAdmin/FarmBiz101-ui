import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, LoaderCircle } from 'lucide-react';
import { toast } from 'sonner';
import { useLiveQuery } from 'dexie-react-hooks';
import { useI18n } from '@/i18n';
import { db } from '@/lib/db';
import { useOnline } from '@/lib/hooks';
import { useSession } from '@/lib/session';
import { locateFarm, SKY_PICTO, skyLabel, useForecast, weatherAlerts } from '@/lib/weather';
import { Picto } from './Picto';

// Today's sky and the next days, with the one thing the weather changes for the work.
export function WeatherCard() {
  const { t, locale } = useI18n();
  const { farm, setFarm } = useSession();
  const online = useOnline();
  const f = useForecast(farm);
  const tasks = useLiveQuery(() => (farm ? db.tasks.where('farmId').equals(farm.id).filter((x) => !x.deleted).toArray() : []), [farm?.id]) ?? [];
  const [busy, setBusy] = useState(false);
  const dayName = (d: string) => new Date(d + 'T12:00').toLocaleDateString(locale, { weekday: 'long' });
  const short = (d: string) => new Date(d + 'T12:00').toLocaleDateString(locale, { weekday: 'short' }).replace('.', '');

  if (!farm) return null;
  if (farm.lat == null) {
    if (!online) return null;
    return (
      <button type="button" disabled={busy}
        onClick={async () => {
          setBusy(true);
          try { setFarm(await locateFarm(farm)); toast.success(t('wx.located')); }
          catch (e) { toast.error(t((e as Error).message === 'gps_denied' ? 'wx.gpsDenied' : 'wx.gpsFailed')); }
          finally { setBusy(false); }
        }}
        className="card flex min-h-[72px] items-center gap-3 px-4 text-left transition-transform duration-150 ease-out active:scale-[0.98]">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[18px] bg-sky/15"><Picto name="sun-behind-small-cloud" size={34} /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-[16px] font-bold">{t('wx.title')}</span>
          <span className="block text-[14px] text-muted">{t('wx.locate')}</span>
        </span>
        {busy ? <LoaderCircle className="h-5 w-5 animate-spin text-muted" /> : <Picto name="round-pushpin" size={26} />}
      </button>
    );
  }
  const days = f?.days ?? [];
  if (!days.length) return null;
  const [today, ...next] = days;
  const alert = weatherAlerts(days, farm.activities, tasks, dayName)[0];
  return (
    <Link to="/weather" className="card flex flex-col gap-3 p-4 transition-transform duration-150 ease-out active:scale-[0.99]">
      <div className="flex items-center gap-3">
        <Picto name={SKY_PICTO[today.sky]} size={52} label={t(skyLabel(today.sky))} />
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-bold text-muted">{t('wx.today')} · {t(skyLabel(today.sky))}</p>
          <p className="num text-[24px] leading-tight">{today.t_max}° <span className="text-[16px] text-muted">/ {today.t_min}°</span></p>
        </div>
        {today.rain_mm >= 1 && <p className="num shrink-0 text-[15px] text-sky">{Math.round(today.rain_mm)} mm</p>}
        <ChevronRight className="icon" />
      </div>
      <div className="grid grid-cols-4 gap-1 text-center">
        {next.slice(0, 4).map((d) => (
          <div key={d.date} className="flex flex-col items-center gap-0.5 rounded-2xl bg-sunken/70 py-2">
            <span className="text-[14px] font-bold capitalize text-muted">{short(d.date)}</span>
            <Picto name={SKY_PICTO[d.sky]} size={28} label={t(skyLabel(d.sky))} />
            <span className="num text-[14px]">{d.t_max}°</span>
            <span className={`num text-[14px] ${d.rain_mm >= 1 ? 'text-sky' : 'text-faint'}`}>{d.rain_mm >= 1 ? `${Math.round(d.rain_mm)} mm` : '—'}</span>
          </div>
        ))}
      </div>
      {alert && (
        <p className="flex items-center gap-2 rounded-2xl border-2 border-marigold bg-harvest-soft px-3 py-2 text-[14px] font-bold">
          <Picto name={alert.picto} size={24} /><span className="min-w-0 flex-1">{t(alert.key, alert.vars)}</span>
        </p>
      )}
    </Link>
  );
}
