import { useLiveQuery } from 'dexie-react-hooks';
import { useI18n } from '@/i18n';
import { db } from '@/lib/db';
import { useSession } from '@/lib/session';
import { SKY_PICTO, skyLabel, useForecast, weatherAlerts } from '@/lib/weather';
import { Picto } from '@/components/Picto';
import { ScreenHeader } from '@/components/ScreenHeader';
import { SpeakButton } from '@/components/SpeakButton';

// The coming days where the farm is, and what they mean for the work.
export default function Weather() {
  const { t, locale } = useI18n();
  const { farm } = useSession();
  const f = useForecast(farm);
  const tasks = useLiveQuery(() => (farm ? db.tasks.where('farmId').equals(farm.id).filter((x) => !x.deleted).toArray() : []), [farm?.id]) ?? [];
  const dayName = (d: string) => new Date(d + 'T12:00').toLocaleDateString(locale, { weekday: 'long' });
  const days = f?.days ?? [];
  const alerts = weatherAlerts(days, farm?.activities ?? [], tasks, dayName);
  const updated = f?.updated_at ? new Date(f.updated_at).toLocaleString(locale, { weekday: 'short', hour: '2-digit', minute: '2-digit' }) : '';
  return (
    <div className="min-h-[100dvh] pb-10">
      <ScreenHeader motif="serere" title={t('wx.title')} />
      <main className="mx-auto flex max-w-xl flex-col gap-5 px-4 pt-2">
        {alerts.length > 0 && (
          <ul className="flex flex-col gap-2">
            {alerts.map((a) => (
              <li key={a.id} className={`flex items-center gap-3 rounded-2xl p-3 ${a.tone === 'warn' ? 'border-2 border-marigold bg-harvest-soft' : 'bg-sky/10'}`}>
                <Picto name={a.picto} size={34} />
                <span className="min-w-0 flex-1 text-[16px] font-bold">{t(a.key, a.vars)}</span>
                <SpeakButton text={t(a.key, a.vars)} />
              </li>
            ))}
          </ul>
        )}
        {days.length === 0 && <p className="pt-6 text-center text-[16px] text-muted">{t('wx.none')}</p>}
        <ul className="list">
          {days.map((d, i) => {
            const said = `${i === 0 ? t('wx.today') : dayName(d.date)}. ${t(skyLabel(d.sky))}. ${d.t_max}°. ${d.rain_mm >= 1 ? t('wx.rainMm', { mm: String(Math.round(d.rain_mm)) }) : ''}`;
            return (
              <li key={d.date} className="flex min-h-[72px] items-center gap-3 py-2 pl-4 pr-1">
                <Picto name={SKY_PICTO[d.sky]} size={40} label={t(skyLabel(d.sky))} />
                <span className="min-w-0 flex-1">
                  <span className="block text-[16px] font-bold capitalize">{i === 0 ? t('wx.today') : dayName(d.date)}</span>
                  <span className="block text-[14px] text-muted">{t(skyLabel(d.sky))}{d.wind_ms >= 8 ? ` · ${t('wx.windy')}` : ''}</span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="num block text-[18px]">{d.t_max}° <span className="text-[14px] text-muted">{d.t_min}°</span></span>
                  <span className={`num block text-[14px] ${d.rain_mm >= 1 ? 'text-sky' : 'text-faint'}`}>{d.rain_mm >= 1 ? `${Math.round(d.rain_mm)} mm` : t('wx.noRain')}</span>
                </span>
                <SpeakButton text={said} />
              </li>
            );
          })}
        </ul>
        {f?.source && <p className="text-[14px] text-faint">{t('wx.source', { source: f.source, time: updated })}</p>}
      </main>
    </div>
  );
}
