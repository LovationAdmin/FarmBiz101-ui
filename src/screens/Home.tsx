import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Eye, EyeOff, Mic } from 'lucide-react';
import { useI18n } from '@/i18n';
import { useSession } from '@/lib/session';
import { useOpenTxs, useStock, totals, useMonthTxs } from '@/lib/hooks';
import { monthLabel, thisMonth } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import { setHideAmounts, useHideAmounts } from '@/lib/lock';
import { getOrders } from '@/lib/shop';
import { isOverdue, leftToPay } from '@/lib/installments';
import { useVoiceHelp } from '@/lib/speak';
import { Logo } from '@/components/Logo';
import { MonthFigure } from '@/components/MonthFigure';
import { Picto } from '@/components/Picto';
import { SpeakButton } from '@/components/SpeakButton';
import { SyncBadge } from '@/components/SyncBadge';
import { TxRow } from '@/components/TxRow';

// One idea: what is left this month. One gesture: note money in or out.
// Everything else waits on its own screen; at most one thing to look at here.
export default function Home() {
  const { t, locale } = useI18n();
  const { farm } = useSession();
  const say = useVoiceHelp();
  const hidden = useHideAmounts();
  const month = thisMonth();
  const txs = useMonthTxs(farm?.id, month);
  const open = useOpenTxs(farm?.id) ?? [];
  const stock = useStock(farm?.id) ?? [];
  const [newOrders, setNewOrders] = useState(0);
  const cur = farm?.currency ?? 'XOF';
  const { income, expense, net } = totals(txs ?? []);
  const m = (n: number) => formatMoney(n, cur, locale);

  useEffect(() => {
    if (!farm || !navigator.onLine) return;
    getOrders(farm.id).then((o) => setNewOrders(o.filter((x) => x.status === 'new').length)).catch(() => {});
  }, [farm]);

  // The single thing worth a look, most urgent first.
  const late = open.filter((x) => x.kind === 'income' && isOverdue(x));
  const owed = open.filter((x) => x.kind === 'income').reduce((s, x) => s + leftToPay(x), 0);
  const low = stock.filter((p) => p.lowStock != null && p.onHand <= p.lowStock);
  const notice =
    late.length ? { to: '/debts', tone: 'bg-expense', text: t('inst.overdueAlert', { n: late.length }) }
    : newOrders ? { to: '/orders', tone: 'bg-brand', text: t('orders.new', { n: newOrders }) }
    : owed > 0 ? { to: '/debts', tone: 'bg-harvest', text: `${t('debts.owedToMe')} ${m(owed)}` }
    : low.length ? { to: '/stock', tone: 'bg-harvest', text: t('stock.lowAlert', { n: low.length }) }
    : null;

  const said = `${net < 0 ? t('home.lost') : t('home.left')} : ${m(net)}. ${t('home.earned')} ${m(income)}. ${t('home.spent')} ${m(expense)}.`;

  return (
    <div className="pb-[96px]">
      <header className="safe-top">
        <div className="mx-auto flex max-w-xl items-center justify-between px-4 pt-3">
          <Logo className="h-8" />
          <SyncBadge farmId={farm?.id} />
        </div>
      </header>

      <main className="mx-auto flex max-w-xl flex-col gap-8 px-4 pt-6">
        <section aria-labelledby="month">
          <div className="mb-4 flex items-center justify-between">
            <h1 id="month" className="text-[20px] font-semibold">{monthLabel(month, locale)}</h1>
            <div className="flex">
              <button type="button" onClick={() => setHideAmounts(!hidden)} aria-pressed={hidden}
                aria-label={hidden ? t('privacy.show') : t('privacy.hide')}
                className="grid h-11 w-11 place-items-center rounded-full text-muted transition-colors duration-150 active:bg-sunken">
                {hidden ? <EyeOff className="h-5 w-5" strokeWidth={1.75} /> : <Eye className="h-5 w-5" strokeWidth={1.75} />}
              </button>
              <SpeakButton text={said} />
            </div>
          </div>
          <MonthFigure income={income} expense={expense} currency={cur} />
        </section>

        <section className="flex flex-col gap-3" aria-label={t('home.addIncome')}>
          <div className="grid grid-cols-2 gap-3">
            <Link to="/add/income" onClick={() => say(t('home.addIncome'))}
              className="flex min-h-[132px] flex-col items-center justify-center gap-3 rounded-2xl bg-income-soft transition-transform duration-150 ease-out active:scale-[0.97]">
              <span className="relative">
                <Picto name="money-bag" size={56} />
                <span className="absolute -right-2 -top-1 grid h-7 w-7 place-items-center rounded-full bg-income text-[20px] font-bold leading-none text-white ring-4 ring-income-soft" aria-hidden="true">+</span>
              </span>
              <span className="text-[17px] font-semibold text-income">{t('home.addIncome')}</span>
            </Link>
            <Link to="/add/expense" onClick={() => say(t('home.addExpense'))}
              className="flex min-h-[132px] flex-col items-center justify-center gap-3 rounded-2xl bg-expense-soft transition-transform duration-150 ease-out active:scale-[0.97]">
              <span className="relative">
                <Picto name="money-with-wings" size={56} />
                <span className="absolute -right-2 -top-1 grid h-7 w-7 place-items-center rounded-full bg-expense text-[20px] font-bold leading-none text-white ring-4 ring-expense-soft" aria-hidden="true">−</span>
              </span>
              <span className="text-[17px] font-semibold text-expense">{t('home.addExpense')}</span>
            </Link>
          </div>
          <Link to="/say" onClick={() => say(t('say.hint'))}
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl text-[15px] font-medium text-muted transition-colors duration-150 active:bg-sunken">
            <Mic className="h-[18px] w-[18px]" strokeWidth={1.75} />{t('home.sayLong')}
          </Link>
        </section>

        {notice && (
          <Link to={notice.to} className="card flex min-h-[56px] items-center gap-3 px-4 transition-colors duration-150 active:bg-sunken">
            <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${notice.tone}`} aria-hidden="true" />
            <span className="num min-w-0 flex-1 text-[15px] font-medium">{notice.text}</span>
            <ChevronRight className="icon" />
          </Link>
        )}

        <section aria-labelledby="recent">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 id="recent" className="section-title">{t('home.recent')}</h2>
            {!!txs?.length && (
              <Link to="/history" className="inline-flex min-h-[44px] items-center gap-0.5 text-[15px] font-medium text-brand">
                {t('home.seeAll')}<ChevronRight className="h-4 w-4" />
              </Link>
            )}
          </div>
          {txs && txs.length === 0 ? (
            <p className="text-[15px] leading-relaxed text-muted">{t('home.empty')}</p>
          ) : (
            <div className="list">{(txs ?? []).slice(0, 3).map((tx) => <TxRow key={tx.id} tx={tx} currency={cur} />)}</div>
          )}
        </section>
      </main>
    </div>
  );
}
