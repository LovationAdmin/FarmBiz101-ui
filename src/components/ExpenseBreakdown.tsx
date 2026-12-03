import { useState } from 'react';
import { useI18n } from '@/i18n';
import { catLabel, categoryOf } from '@/lib/categories';
import type { Tx } from '@/lib/db';
import { formatMoney } from '@/lib/money';
import { useSession } from '@/lib/session';
import { Picto } from './Picto';
import { SpeakButton } from './SpeakButton';

// Written out whole so Tailwind keeps them.
const TONES = [
  { stroke: 'stroke-expense', bg: 'bg-expense' }, { stroke: 'stroke-marigold', bg: 'bg-marigold' }, { stroke: 'stroke-indigo', bg: 'bg-indigo' },
  { stroke: 'stroke-sky', bg: 'bg-sky' }, { stroke: 'stroke-earth', bg: 'bg-earth' },
];
const OTHER = { stroke: 'stroke-faint', bg: 'bg-faint' };
const TOP = 5;

export function byCategory(txs: Tx[]) {
  const m = new Map<string, number>();
  for (const x of txs) if (!x.deleted && x.kind === 'expense') m.set(x.category, (m.get(x.category) ?? 0) + x.amount);
  return m;
}

// Where the money goes: each kind of expense as a share of the whole, and how
// it moved since the period before.
export function ExpenseBreakdown({ txs, prev, hasPrev }: { txs: Tx[]; prev: Tx[]; hasPrev: boolean }) {
  const { t, locale } = useI18n();
  const { farm } = useSession();
  const cur = farm?.currency ?? 'XOF';
  const [all, setAll] = useState(false);
  const now = byCategory(txs), before = byCategory(prev);
  const total = [...now.values()].reduce((a, b) => a + b, 0);
  const totalBefore = [...before.values()].reduce((a, b) => a + b, 0);
  if (!total) return null;
  const rows = [...now.entries()].sort((a, b) => b[1] - a[1]).map(([cat, amount], i) => ({ cat, amount, share: amount / total, tone: i < TOP ? TONES[i] : OTHER }));
  const rest = rows.slice(TOP).reduce((a, r) => a + r.amount, 0);
  const slices = [...rows.slice(0, TOP).map((r) => ({ v: r.amount, tone: r.tone })), ...(rest ? [{ v: rest, tone: OTHER }] : [])];
  const pct = (n: number) => `${Math.round(n * 100)} %`;
  const delta = (cat: string, amount: number) => {
    const b = before.get(cat);
    if (!hasPrev || !totalBefore) return null;
    if (!b) return { label: t('exp.new'), up: true };
    const d = (amount - b) / b;
    if (Math.abs(d) < 0.05) return { label: t('exp.same'), up: null };
    return { label: `${d > 0 ? '+' : '−'}${Math.min(999, Math.round(Math.abs(d) * 100))} %`, up: d > 0 };
  };
  const totalDelta = hasPrev && totalBefore ? (total - totalBefore) / totalBefore : null;

  // Donut: circumference 100 so each dash is a percentage.
  const R = 15.915;
  let at = 0;
  const top = rows[0];

  return (
    <section aria-labelledby="exp" className="card relative mx-4 p-5">
      <div className="absolute right-2 top-2">
        <SpeakButton text={`${t('exp.title')}. ${rows.slice(0, 3).map((r) => `${t(catLabel(r.cat))} ${pct(r.share)}`).join(', ')}.`} />
      </div>
      <h2 id="exp" className="section-title pr-10">{t('exp.title')}</h2>
      <p className="mt-1 pr-10 text-[14px] text-muted">{t('exp.lead', { cat: t(catLabel(top.cat)), pct: pct(top.share) })}</p>

      <div className="mt-4 flex items-center gap-4">
        <div className="relative h-36 w-36 shrink-0">
          <svg viewBox="0 0 42 42" className="h-full w-full -rotate-90" aria-hidden="true">
            <circle cx="21" cy="21" r={R} fill="none" strokeWidth="7" className="stroke-sunken" />
            {slices.map((s, i) => {
              const len = (s.v / total) * 100;
              const el = <circle key={i} cx="21" cy="21" r={R} fill="none" strokeWidth="7" className={s.tone.stroke}
                strokeDasharray={`${Math.max(0, len - 0.6)} ${100 - Math.max(0, len - 0.6)}`} strokeDashoffset={-at} />;
              at += len;
              return el;
            })}
          </svg>
          <div className="absolute inset-0 grid place-items-center text-center">
            <div>
              <p className="text-[11px] font-bold uppercase text-muted">{cur}</p>
              <p className="num text-[15px] leading-tight">{new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(total)}</p>
            </div>
          </div>
        </div>
        <ul className="flex min-w-0 flex-1 flex-col gap-1.5" aria-hidden="true">
          {rows.slice(0, TOP).map((r) => (
            <li key={r.cat} className="flex items-center gap-2 text-[13px] font-bold">
              <span className={`h-3 w-3 shrink-0 rounded-full ${r.tone.bg}`} />
              <span className="min-w-0 flex-1 truncate">{t(catLabel(r.cat))}</span>
              <span className="num shrink-0">{pct(r.share)}</span>
            </li>
          ))}
          {rest > 0 && <li className="flex items-center gap-2 text-[13px] font-bold text-muted"><span className="h-3 w-3 shrink-0 rounded-full bg-faint" /><span className="flex-1">{t('exp.others')}</span><span className="num">{pct(rest / total)}</span></li>}
        </ul>
      </div>

      {totalDelta != null && (
        <p className={`mt-4 rounded-2xl p-3 text-[14px] font-bold ${totalDelta > 0.05 ? 'bg-expense-soft text-expense' : totalDelta < -0.05 ? 'bg-income-soft text-income' : 'bg-sunken text-muted'}`}>
          {Math.abs(totalDelta) < 0.05 ? t('exp.totalSame') : t(totalDelta > 0 ? 'exp.totalUp' : 'exp.totalDown', { pct: pct(Math.abs(totalDelta)) })}
        </p>
      )}

      <ul className="mt-4 divide-y divide-line/[0.06]">
        {(all ? rows : rows.slice(0, TOP)).map((r) => {
          const d = delta(r.cat, r.amount);
          return (
            <li key={r.cat} className="flex min-h-[60px] items-center gap-3 py-2">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] bg-sunken"><Picto name={categoryOf(r.cat, 'expense').picto} size={28} /></span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-[15px] font-bold">{t(catLabel(r.cat))}</span>
                  <span className="num shrink-0 text-[15px]">{formatMoney(r.amount, cur, locale)}</span>
                </div>
                <div className="mt-1 flex items-center gap-2">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-sunken"><div className={`h-full rounded-full ${r.tone.bg}`} style={{ width: `${r.share * 100}%` }} /></div>
                  <span className="num w-10 shrink-0 text-right text-[12px] text-muted">{pct(r.share)}</span>
                  {d && <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-extrabold ${d.up === true ? 'bg-expense-soft text-expense' : d.up === false ? 'bg-income-soft text-income' : 'bg-sunken text-muted'}`}>{d.label}</span>}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      {rows.length > TOP && (
        <button type="button" className="btn-quiet mt-2 w-full min-h-[48px] text-[15px]" onClick={() => setAll(!all)} aria-expanded={all}>
          {all ? t('exp.less') : t('exp.all', { n: rows.length })}
        </button>
      )}
      {hasPrev && totalBefore > 0 && <p className="mt-2 text-[12px] text-faint">{t('exp.compare')}</p>}
    </section>
  );
}
