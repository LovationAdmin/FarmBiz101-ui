import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, LoaderCircle } from 'lucide-react';
import { useI18n } from '@/i18n';
import { catLabel, categoryOf } from '@/lib/categories';
import type { Tx } from '@/lib/db';
import { dayLabel, monthLabel, shiftMonth, thisMonth } from '@/lib/dates';
import { useOpenTxs, totals, useMonthTxs, useOnline } from '@/lib/hooks';
import { fitSize, formatMoney } from '@/lib/money';
import { useSession } from '@/lib/session';
import { hasPulled, pullMonth } from '@/lib/sync';
import { Picto } from '@/components/Picto';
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
  const { income, expense, net } = totals(txs ?? []);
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

  return (
    <div className="pb-[96px]">
      <header className="safe-top sticky top-0 z-10 bg-bg/95 backdrop-blur">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-2 px-3 py-2">
          <button onClick={() => setMonth(shiftMonth(month, -1))} className="grid h-12 w-12 place-items-center rounded-full bg-surface shadow-card active:scale-95" aria-label={t('history.prev')}>
            <ChevronLeft className="h-6 w-6" />
          </button>
          <h1 className="flex items-center gap-2 text-[18px] font-extrabold" aria-live="polite">
            <Picto name="spiral-calendar" size={26} />{monthLabel(month, locale)}
          </h1>
          <button onClick={() => setMonth(shiftMonth(month, 1))} disabled={isCurrent} className="grid h-12 w-12 place-items-center rounded-full bg-surface shadow-card active:scale-95 disabled:opacity-30" aria-label={t('history.next')}>
            <ChevronRight className="h-6 w-6" />
          </button>
        </div>
      </header>

      <main className="mx-auto flex max-w-xl flex-col gap-4 px-4 pt-2">
        <section className={`card flex items-center gap-3 p-4 ${net < 0 ? 'bg-expense-soft' : 'bg-income-soft'}`}>
          <Picto name={net < 0 ? 'chart-decreasing' : 'chart-increasing'} size={44} />
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-semibold text-muted">{net < 0 ? t('home.lost') : t('home.left')}</p>
            <p className={`num whitespace-nowrap ${net < 0 ? 'text-expense' : 'text-income'}`} style={{ fontSize: fitSize(netText, 32, 160) }}>{netText}</p>
          </div>
          <SpeakButton text={`${monthLabel(month, locale)}. ${net < 0 ? t('home.lost') : t('home.left')} : ${netText}`} />
        </section>
        <div className="grid grid-cols-2 gap-3">
          <div className="card p-3">
            <p className="flex items-center gap-1.5 text-[13px] font-semibold text-muted"><Picto name="money-bag" size={24} />{t('home.earned')}</p>
            <p className="num mt-0.5 whitespace-nowrap text-income" style={{ fontSize: fitSize(formatMoney(income, cur, locale), 18, 56, 2, 12) }}>{formatMoney(income, cur, locale)}</p>
          </div>
          <div className="card p-3">
            <p className="flex items-center gap-1.5 text-[13px] font-semibold text-muted"><Picto name="money-with-wings" size={24} />{t('home.spent')}</p>
            <p className="num mt-0.5 whitespace-nowrap text-expense" style={{ fontSize: fitSize(formatMoney(expense, cur, locale), 18, 56, 2, 12) }}>{formatMoney(expense, cur, locale)}</p>
          </div>
        </div>

        {!!txs?.length && (
          <button type="button" className="btn w-full bg-[#25D366] text-white shadow-card active:bg-[#1fb857]"
            onClick={() => shareText(monthReport(txs, open, farm?.name ?? '', monthLabel(month, locale), cur, locale, t))}>
            <Picto name="speech-balloon" size={26} />{t('history.share')} · WhatsApp
          </button>
        )}

        {loading && !txs?.length && (
          <p className="flex items-center gap-2 text-[15px] text-muted"><LoaderCircle className="h-5 w-5 animate-spin" />{t('history.loading')}</p>
        )}
        {!loading && txs?.length === 0 && (
          <div className="card flex items-center gap-3 p-4"><Picto name="inbox-tray" size={40} /><p className="text-[16px] text-muted">{t('history.empty')}</p></div>
        )}

        {!!txs?.length && (
          <>
            <ByActivity txs={txs} currency={cur} />
            <Breakdown title={t('history.whereFrom')} txs={txs} kind="income" total={income} currency={cur} />
            <Breakdown title={t('history.byCategory')} txs={txs} kind="expense" total={expense} currency={cur} />
            {days.map(([day, list]) => (
              <section key={day}>
                <h2 className="mb-2 px-1 text-[15px] font-extrabold text-muted">{dayLabel(day, locale, t)}</h2>
                <ul className="flex flex-col gap-2.5">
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
    <section className="card p-4">
      <h2 className="mb-3 flex items-center gap-2 text-[17px] font-extrabold">
        <Picto name={kind === 'income' ? 'inbox-tray' : 'outbox-tray'} size={26} />{title}
      </h2>
      <ul className="flex flex-col gap-3.5">
        {rows.map(([cat, sum]) => {
          const c = categoryOf(cat, kind);
          return (
            <li key={cat} className="flex items-center gap-3">
              <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl ${kind === 'income' ? 'bg-income-soft' : 'bg-expense-soft'}`}>
                <Picto name={c.picto} size={28} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2 text-[15px]">
                  <span className="min-w-0 flex-1 truncate font-semibold">{t(catLabel(c.id))}</span>
                  <span className="text-[13px] font-bold text-muted">{Math.max(1, Math.round((sum / total) * 100))}%</span>
                </div>
                <div className="mt-1.5 flex items-center gap-2">
                  <div className="h-3 flex-1 overflow-hidden rounded-full bg-sunken">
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
  if (!rows.some(([a]) => a)) return null;
  return (
    <section className="card p-4">
      <h2 className="mb-3 flex items-center gap-2 text-[17px] font-extrabold"><Picto name="bar-chart" size={26} />{t('history.byActivity')}</h2>
      <ul className="flex flex-col gap-2.5">
        {rows.map(([a, v]) => {
          const net = v.income - v.expense;
          const picto = ACTIVITIES.find((x) => x.id === a)?.picto ?? 'house';
          return (
            <li key={a || 'farm'} className="flex items-center gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-brand-soft"><Picto name={picto} size={28} /></span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-bold">{a ? t(actLabel(a)) : t('entry.wholeFarm')}</p>
                <p className="truncate text-[13px] text-muted">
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
