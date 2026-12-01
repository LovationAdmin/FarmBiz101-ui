import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, LoaderCircle, Share2 } from 'lucide-react';
import { useI18n, type TKey } from '@/i18n';
import { catLabel, categoryOf } from '@/lib/categories';
import type { Tx } from '@/lib/db';
import { dayLabel, monthLabel, shiftMonth, thisMonth } from '@/lib/dates';
import { useOpenTxs, totals, useMonthTxs, useOnline } from '@/lib/hooks';
import { formatMoney } from '@/lib/money';
import { useSession } from '@/lib/session';
import { hasPulled, pullMonth } from '@/lib/sync';
import { Picto } from '@/components/Picto';
import { MonthFigure } from '@/components/MonthFigure';
import { SpeakButton } from '@/components/SpeakButton';
import { TxRow } from '@/components/TxRow';
import { ACTIVITIES, actLabel } from '@/lib/categories';
import { monthReport, shareText } from '@/lib/share';

export default function History() {
  const { t, locale } = useI18n();
  const { farm } = useSession();
  const online = useOnline();
  const [month, setMonth] = useState(thisMonth());
  const [loading, setLoading] = useState(false);
  const txs = useMonthTxs(farm?.id, month);
  const cur = farm?.currency ?? 'XOF';
  const { income, expense, net, pendingIn, pendingOut } = totals(txs ?? []);
  const isCurrent = month === thisMonth();
  const netText = formatMoney(net, cur, locale);
  const open = useOpenTxs(farm?.id) ?? [];

  // Older months come from the server the first time they are opened.
  useEffect(() => {
    if (!farm || !online || hasPulled(farm.id, month)) return;
    let alive = true;
    setLoading(true);
    pullMonth(farm.id, month).catch(() => {}).finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [farm, month, online]);

  const days = useMemo(() => {
    const map = new Map<string, Tx[]>();
    for (const tx of txs ?? []) map.set(tx.occurredOn, [...(map.get(tx.occurredOn) ?? []), tx]);
    return [...map.entries()];
  }, [txs]);

  const [tab, setTab] = useState<'list' | 'categories' | 'activities'>('list');
  const navBtn = 'grid h-11 w-11 place-items-center rounded-full transition-colors duration-150 active:bg-sunken disabled:opacity-30';

  return (
    <div className="pb-[96px]">
      <header className="safe-top sticky top-0 z-10 bg-bg/95 backdrop-blur">
        <div className="pagne-strip pagne-adinkra" aria-hidden="true" />
        <div className="mx-auto flex min-h-[60px] max-w-xl items-center gap-1 px-2">
          <button onClick={() => setMonth(shiftMonth(month, -1))} className={navBtn} aria-label={t('history.prev')}>
            <ChevronLeft className="h-[22px] w-[22px]" strokeWidth={1.75} />
          </button>
          <h1 className="min-w-0 flex-1 truncate text-center text-[19px] font-extrabold" aria-live="polite">{monthLabel(month, locale)}</h1>
          <button onClick={() => setMonth(shiftMonth(month, 1))} disabled={isCurrent} className={navBtn} aria-label={t('history.next')}>
            <ChevronRight className="h-[22px] w-[22px]" strokeWidth={1.75} />
          </button>
          {!!txs?.length && (
            <button type="button" className={`${navBtn} text-muted`} aria-label={`${t('history.share')} · WhatsApp`}
              onClick={() => shareText(monthReport(txs, open, farm?.name ?? '', monthLabel(month, locale), cur, locale, t))}>
              <Share2 className="h-5 w-5" strokeWidth={1.75} />
            </button>
          )}
        </div>
      </header>

      <main className="mx-auto flex max-w-xl flex-col gap-6 px-4 pt-2">
        <section className="card relative p-5">
          <div className="absolute right-2 top-2"><SpeakButton text={`${monthLabel(month, locale)}. ${net < 0 ? t('home.lost') : t('home.left')} : ${netText}`} /></div>
          <MonthFigure income={income} expense={expense} pendingIn={pendingIn} pendingOut={pendingOut} currency={cur} />
        </section>

        {loading && !txs?.length && (
          <p className="flex items-center gap-2 text-[15px] text-muted"><LoaderCircle className="h-5 w-5 animate-spin" />{t('history.loading')}</p>
        )}
        {!loading && txs?.length === 0 && <p className="pt-4 text-center text-[16px] text-muted">{t('history.empty')}</p>}

        {!!txs?.length && (
          <>
            <div role="tablist" className="grid grid-cols-3 gap-1 rounded-[26px] bg-surface p-1 shadow-card">
              {(['list', 'categories', 'activities'] as const).map((k) => (
                <button key={k} role="tab" type="button" aria-selected={tab === k} onClick={() => setTab(k)}
                  className={`flex min-h-[56px] flex-col items-center justify-center gap-0.5 rounded-[22px] px-1 text-[13px] font-bold leading-tight transition-colors duration-150 ${tab === k ? 'bg-night text-white' : 'text-muted'}`}>
                  <Picto name={({ list: 'clipboard', categories: 'bar-chart', activities: 'ear-of-corn' } as const)[k]} size={22} />
                  <span className="max-w-full truncate">{t(`history.tabs.${k}` as TKey)}</span>
                </button>
              ))}
            </div>
            {tab === 'list' && days.map(([day, list]) => (
              <section key={day}>
                <h2 className="mb-2 text-[15px] font-medium text-muted">{dayLabel(day, locale, t)}</h2>
                <div className="list">{list.map((tx) => <TxRow key={tx.id} tx={tx} currency={cur} />)}</div>
              </section>
            ))}
            {tab === 'categories' && (
              <>
                <Breakdown title={t('history.whereFrom')} txs={txs} kind="income" total={income} currency={cur} />
                <Breakdown title={t('history.byCategory')} txs={txs} kind="expense" total={expense} currency={cur} />
              </>
            )}
            {tab === 'activities' && <ByActivity txs={txs} currency={cur} />}
          </>
        )}
      </main>
    </div>
  );
}

function Breakdown({ title, txs, kind, total, currency }: { title: string; txs: Tx[]; kind: 'income' | 'expense'; total: number; currency: string }) {
  const { t, locale } = useI18n();
  const rows = useMemo(() => {
    const m = new Map<string, number>();
    for (const tx of txs) if (tx.kind === kind) m.set(tx.category, (m.get(tx.category) ?? 0) + tx.amount);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [txs, kind]);
  if (!rows.length) return null;
  const max = rows[0][1];
  return (
    <section>
      <h2 className="section-title mb-3">{title}</h2>
      <ul className="card flex flex-col gap-4 p-4">
        {rows.map(([cat, sum]) => {
          const c = categoryOf(cat, kind);
          return (
            <li key={cat} className="flex items-center gap-3">
              <span className={"grid h-11 w-11 shrink-0 place-items-center rounded-full bg-sunken"}>
                <Picto name={c.picto} size={28} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2 text-[15px]">
                  <span className="min-w-0 flex-1 truncate font-medium">{t(catLabel(c.id))}</span>
                  <span className="num text-[14px] text-faint">{Math.max(1, Math.round((sum / total) * 100))}%</span>
                </div>
                <div className="mt-1.5 flex items-center gap-2">
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-sunken">
                    <div className={`h-full rounded-full ${kind === 'income' ? 'bg-income' : 'bg-expense'}`} style={{ width: `${Math.max(4, (sum / max) * 100)}%` }} />
                  </div>
                  <span className="num shrink-0 text-[14px]">{formatMoney(sum, currency, locale)}</span>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function ByActivity({ txs, currency }: { txs: Tx[]; currency: string }) {
  const { t, locale } = useI18n();
  const rows = useMemo(() => {
    const m = new Map<string, { income: number; expense: number }>();
    for (const x of txs) {
      const r = m.get(x.activity) ?? { income: 0, expense: 0 };
      r[x.kind] += x.amount;
      m.set(x.activity, r);
    }
    return [...m.entries()].sort((a, b) => b[1].income - b[1].expense - (a[1].income - a[1].expense));
  }, [txs]);
  if (!rows.length) return null;
  return (
    <section>
      <h2 className="section-title mb-3">{t('history.byActivity')}</h2>
      <ul className="list">
        {rows.map(([a, v]) => {
          const net = v.income - v.expense;
          const picto = ACTIVITIES.find((x) => x.id === a)?.picto ?? 'house';
          return (
            <li key={a || 'farm'} className="flex min-h-[68px] items-center gap-3 px-4 py-2">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-sunken"><Picto name={picto} size={28} /></span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[16px] font-medium">{a ? t(actLabel(a)) : t('entry.wholeFarm')}</p>
                <p className="truncate text-[14px] text-muted">
                  <span className="text-income">+{formatMoney(v.income, currency, locale)}</span> · <span className="text-expense">−{formatMoney(v.expense, currency, locale)}</span>
                </p>
              </div>
              <span className={`num shrink-0 text-[17px] ${net < 0 ? 'text-expense' : 'text-income'}`}>{formatMoney(net, currency, locale, { sign: true })}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
