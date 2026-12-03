import { useState } from 'react';
import { toast } from 'sonner';
import { useI18n, type TKey } from '@/i18n';
import { api, type ReportEvery, type User } from '@/lib/api';
import { pushGranted, pushSupported, reminderHour, subscribePush } from '@/lib/reminder';
import { useSession } from '@/lib/session';
import { Picto, type PictoName } from './Picto';

const CHOICES: { v: ReportEvery; picto: PictoName }[] = [
  { v: 'month', picto: 'spiral-calendar' },
  { v: 'quarter', picto: 'calendar' },
  { v: 'half', picto: 'bar-chart' },
  { v: 'year', picto: 'chart-increasing' },
  { v: 'off', picto: 'muted-speaker' },
];

// One question for the summary ("how often?") and one for the budget warning.
export function ReportCard() {
  const { t } = useI18n();
  const { user, setUser } = useSession();
  const every = user?.report_every ?? 'month';
  const alert = user?.budget_alert ?? true;
  const [busy, setBusy] = useState(false);
  const [granted, setGranted] = useState(pushGranted);

  async function save(change: { report_every?: ReportEvery; budget_alert?: boolean }) {
    setBusy(true);
    try {
      setUser(await api<User>('PATCH', '/auth/me', change));
      const wants = (change.report_every ?? every) !== 'off' || (change.budget_alert ?? alert);
      // The phone must be registered for notifications to come at all.
      if (wants && pushSupported()) {
        const r = await subscribePush(reminderHour() ?? 0);
        setGranted(r === 'ok');
        if (r === 'denied') toast.error(t('remind.denied'));
      }
      toast.success(t('rep.saved'));
    } catch {
      toast.error(t('err.network'));
    } finally { setBusy(false); }
  }

  return (
    <section className="flex flex-col gap-4">
      <div>
        <p className="mb-3 text-[15px] text-muted">{t('rep.help')}</p>
        <div role="radiogroup" aria-label={t('rep.every')} className="grid grid-cols-2 gap-2">
          {CHOICES.map((c) => (
            <button key={c.v} type="button" role="radio" aria-checked={every === c.v} aria-pressed={every === c.v} disabled={busy}
              className={`tile min-h-[72px] flex-row justify-start gap-3 px-3 text-left ${c.v === 'off' ? 'col-span-2' : ''}`} onClick={() => save({ report_every: c.v })}>
              <Picto name={c.picto} size={30} /><span className="text-[15px]">{t(`rep.${c.v}` as TKey)}</span>
            </button>
          ))}
        </div>
      </div>
      <button type="button" role="switch" aria-checked={alert} disabled={busy} onClick={() => save({ budget_alert: !alert })}
        className={`flex min-h-[72px] items-center gap-3 rounded-2xl px-3 text-left transition-colors ${alert ? 'bg-brand-soft ring-2 ring-inset ring-brand' : 'bg-sunken'}`}>
        <Picto name="warning" size={32} />
        <span className="min-w-0 flex-1">
          <span className="block text-[16px] font-bold">{t('rep.budget')}</span>
          <span className="block text-[14px] text-muted">{t('rep.budgetHelp')}</span>
        </span>
        <span className={`relative h-8 w-14 shrink-0 rounded-full transition-colors ${alert ? 'bg-brand' : 'bg-faint'}`} aria-hidden="true">
          <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-transform ${alert ? 'translate-x-7' : 'translate-x-1'}`} />
        </span>
      </button>
      {!granted && (every !== 'off' || alert) && (
        <div className="alert-warn flex flex-col gap-2 text-[14px]">
          <span>{t(pushSupported() ? 'rep.notOn' : 'rep.noPush')}</span>
          {pushSupported() && (
            <button type="button" className="btn-quiet min-h-[48px] text-[15px]" disabled={busy}
              onClick={async () => { const r = await subscribePush(reminderHour() ?? 0).catch(() => 'unavailable' as const); setGranted(r === 'ok'); if (r !== 'ok') toast.error(t(r === 'denied' ? 'remind.denied' : 'remind.unavailable')); }}>
              <Picto name="bell" size={24} />{t('rep.turnOn')}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
