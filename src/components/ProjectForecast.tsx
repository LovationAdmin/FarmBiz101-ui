import { Link } from 'react-router-dom';
import { useI18n } from '@/i18n';
import type { CropProject } from '@/lib/db';
import { formatMoney } from '@/lib/money';
import { seasonForecast } from '@/lib/projects';
import { useSession } from '@/lib/session';
import { Picto } from './Picto';
import { SpeakButton } from './SpeakButton';

// The end of the season, if it goes on like this: costs, sales, margin.
export function ProjectForecast({ p, income, expense }: { p: CropProject; income: number; expense: number }) {
  const { t, locale } = useI18n();
  const { farm } = useSession();
  const cur = farm?.currency ?? 'XOF';
  const m = (n: number, sign = false) => formatMoney(n, cur, locale, { sign });
  if (p.stage === 'done') return null;
  const f = seasonForecast(p, income, expense);
  const missing = !p.harvestOn ? 'fc.needHarvest' : f.cost == null ? 'fc.needBudget' : f.sales == null ? 'fc.needSales' : null;

  return (
    <section aria-labelledby="pfc" className="card flex flex-col gap-4 p-4">
      <div className="flex items-center gap-3">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[18px] bg-indigo/10"><Picto name="crystal-ball" size={32} /></span>
        <div className="min-w-0 flex-1">
          <h2 id="pfc" className="section-title">{t('fc.title')}</h2>
          <p className="text-[14px] text-muted">{t('fc.lead')}</p>
        </div>
        {f.margin != null && <SpeakButton text={`${t('fc.title')}. ${t('fc.cost')} ${m(f.cost!)}. ${t('fc.sales')} ${m(f.sales!)}. ${t('fc.margin')} ${m(f.margin)}.`} />}
      </div>

      {f.frac != null && (
        <div>
          <div className="mb-1.5 flex items-baseline justify-between text-[14px] font-bold">
            <span>{t('fc.season', { n: Math.round(f.frac * 100) })}</span>
            {f.daysLeft != null && f.daysLeft > 0 && <span className="text-muted">{t('proj.harvestIn', { n: f.daysLeft })}</span>}
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-sunken" aria-hidden="true">
            <div className="h-full rounded-full bg-indigo" style={{ width: `${f.frac * 100}%` }} />
          </div>
        </div>
      )}

      {(f.cost != null || f.sales != null) && (
        <dl className="grid grid-cols-2 gap-2">
          <div className="rounded-2xl bg-expense-soft p-3">
            <dt className="text-[13px] font-bold text-expense">{t('fc.cost')}</dt>
            <dd className="num text-[18px]">{f.cost != null ? m(f.cost) : '–'}</dd>
            <dd className="text-[12px] text-muted">{t('fc.already', { amount: m(expense) })}</dd>
          </div>
          <div className="rounded-2xl bg-income-soft p-3">
            <dt className="text-[13px] font-bold text-income">{t('fc.sales')}</dt>
            <dd className="num text-[18px]">{f.sales != null ? m(f.sales) : '–'}</dd>
            <dd className="text-[12px] text-muted">{t('fc.already', { amount: m(income) })}</dd>
          </div>
        </dl>
      )}

      {f.over != null && f.budget != null && (
        <p className="alert-warn text-[14px]">{t('fc.pace', { amount: m(f.over), over: m(f.over - f.budget) })}</p>
      )}

      {f.margin != null && (
        <div className={`rounded-2xl p-4 ${f.margin < 0 ? 'bg-expense-soft' : 'bg-brand-soft'}`}>
          <p className="text-[15px] font-extrabold">{t('fc.margin')}</p>
          <p className={`num mt-0.5 text-[30px] leading-tight ${f.margin < 0 ? 'text-expense' : 'text-income'}`}>{m(f.margin, true)}</p>
          {f.perHa != null && <p className="mt-1 text-[14px] font-bold text-muted">{t('fc.perHa', { amount: m(f.perHa, true) })}</p>}
          {f.margin < 0 && <p className="mt-2 text-[14px] font-semibold">{t('fc.lossHint')}</p>}
        </div>
      )}

      {missing && (
        <Link to={`/projects/${p.id}/edit`} className="flex items-center gap-2 rounded-2xl bg-sunken p-3 text-[14px] font-semibold active:scale-[0.99]">
          <Picto name="light-bulb" size={24} /><span className="min-w-0 flex-1">{t(missing)}</span>
        </Link>
      )}
      {f.margin != null && <p className="text-[13px] text-faint">{t(f.fromHarvest ? 'fc.noteHarvest' : 'fc.noteSold')}</p>}
    </section>
  );
}
