import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, LoaderCircle } from 'lucide-react';
import { useI18n } from '@/i18n';
import { catLabel, categoryOf } from '@/lib/categories';
import type { Tx } from '@/lib/db';
import { dayLabel, monthLabel, shiftMonth, thisMonth } from '@/lib/dates';
import { totals, useMonthTxs, useOnline } from '@/lib/hooks';
import { fitSize, formatMoney } from '@/lib/money';
import { useSession } from '@/lib/session';
import { hasPulled, pullMonth } from '@/lib/sync';
import { Board } from '@/components/Board';
import { TxRow } from '@/components/TxRow';

export default function History() {
  const { t, locale } = useI18n();
  const { farm } = useSession();
  const online = useOnline();
  const [month, setMonth] = useState(thisMonth());
  const [loading, setLoading] = useState(false);
  const txs = useMonthTxs(farm?.id, month);
  const cur = farm?.currency ?? 'XOF';
  const { income, expense, net } = totals(txs ?? []);
  const isCurrent = month === thisMonth();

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

  return (
    <div className="pb-[84px]">
      <Board>
        <div className="flex items-center justify-between">
          <button onClick={() => setMonth(shiftMonth(month, -1))} className="grid h-12 w-12 place-items-center rounded-full text-chalk active:bg-white/10" aria-label={t('history.prev')}>
            <ChevronLeft className="h-6 w-6" />
          </button>
          <h1 className="text-[18px] font-bold uppercase tracking-wide text-harvest" aria-live="polite">{monthLabel(month, locale)}</h1>
          <button onClick={() => setMonth(shiftMonth(month, 1))} disabled={isCurrent} className="grid h-12 w-12 place-items-center rounded-full text-chalk active:bg-white/10 disabled:opacity-30" aria-label={t('history.next')}>
            <ChevronRight className="h-6 w-6" />
          </button>
        </div>
        <p className="mt-1 text-center text-[15px] text-chalk-dim">{net < 0 ? t('home.lost') : t('home.left')}</p>
        <p className={`num whitespace-nowrap text-center leading-tight ${net < 0 ? 'text-chalk-expense' : 'text-chalk'}`} style={{ fontSize: fitSize(formatMoney(net, cur, locale), 40) }}>{formatMoney(net, cur, locale)}</p>
        <dl className="mt-3 grid grid-cols-2 gap-3 border-t border-board-line pt-3 text-center">
          <div>
            <dt className="text-[14px] text-chalk-dim">{t('home.earned')}</dt>
            <dd className="num whitespace-nowrap text-chalk-income" style={{ fontSize: fitSize(formatMoney(income, cur, locale), 22, 2) }}>{formatMoney(income, cur, locale)}</dd>
          </div>
          <div>
            <dt className="text-[14px] text-chalk-dim">{t('home.spent')}</dt>
            <dd className="num whitespace-nowrap text-chalk-expense" style={{ fontSize: fitSize(formatMoney(expense, cur, locale), 22, 2) }}>{formatMoney(expense, cur, locale)}</dd>
          </div>
        </dl>
      </Board>

      <main className="mx-auto flex max-w-xl flex-col gap-6 px-4 pt-5">
        {loading && !txs?.length && (
          <p className="flex items-center gap-2 text-[15px] text-muted"><LoaderCircle className="h-5 w-5 animate-spin" />{t('history.loading')}</p>
        )}
        {!loading && txs?.length === 0 && <p className="rounded-xl border-2 border-dashed border-line p-5 text-[16px] text-muted">{t('history.empty')}</p>}

        {!!txs?.length && (
          <>
            <Breakdown title={t('history.whereFrom')} txs={txs} kind="income" total={income} currency={cur} />
            <Breakdown title={t('history.byCategory')} txs={txs} kind="expense" total={expense} currency={cur} />
            {days.map(([day, list]) => (
              <section key={day}>
                <h2 className="mb-2 px-1 text-[15px] font-bold text-muted">{dayLabel(day, locale, t)}</h2>
                <ul className="flex flex-col gap-2">
                  {list.map((tx) => <li key={tx.id}><TxRow tx={tx} currency={cur} /></li>)}
                </ul>
              </section>
            ))}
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
    <section className="rounded-2xl bg-surface p-4">
      <h2 className="mb-3 text-[17px] font-bold">{title}</h2>
      <ul className="flex flex-col gap-3">
        {rows.map(([cat, sum]) => {
          const c = categoryOf(cat, kind);
          const Icon = c.icon;
          return (
            <li key={cat}>
              <div className="flex items-center gap-2 text-[15px]">
                <Icon className={`h-[18px] w-[18px] shrink-0 ${kind === 'income' ? 'text-income' : 'text-expense'}`} aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate font-medium">{t(catLabel(c.id))}</span>
                <span className="num shrink-0 text-[17px]">{formatMoney(sum, currency, locale)}</span>
              </div>
              <div className="mt-1.5 flex items-center gap-2">
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-sunken">
                  <div className={`h-full rounded-full ${kind === 'income' ? 'bg-income' : 'bg-expense'}`} style={{ width: `${Math.max(3, (sum / max) * 100)}%` }} />
                </div>
                <span className="w-10 text-right text-[13px] font-semibold text-muted">{Math.max(1, Math.round((sum / total) * 100))}%</span>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
