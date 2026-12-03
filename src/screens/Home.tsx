import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronRight, Eye, EyeOff } from 'lucide-react';
import { useI18n, type TKey } from '@/i18n';
import { useSession } from '@/lib/session';
import { useOpenTxs, useStock, totals, useMonthTxs } from '@/lib/hooks';
import { monthLabel, thisMonth } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import { categoryOf, catLabel } from '@/lib/categories';
import type { Draft } from '@/screens/Entry';
import { setHideAmounts, useHideAmounts } from '@/lib/lock';
import { getOrders } from '@/lib/shop';
import { isOverdue, leftToPay } from '@/lib/installments';
import { useVoiceHelp } from '@/lib/speak';
import { useHomePagne } from '@/lib/pagne';
import { useSetup } from '@/lib/setup';
import { Logo } from '@/components/Logo';
import { MonthFigure } from '@/components/MonthFigure';
import { Picto } from '@/components/Picto';
import { SpeakButton } from '@/components/SpeakButton';
import { SyncBadge } from '@/components/SyncBadge';
import { TxRow } from '@/components/TxRow';
import { WeatherCard } from '@/components/WeatherCard';
import { FarmToday } from '@/components/FarmToday';

// One idea: what is left this month. One gesture: note money in or out.
// Everything else waits on its own screen; at most one thing to look at here.
export default function Home() {
  const { t, locale } = useI18n();
  const { farm } = useSession();
  const say = useVoiceHelp();
  const pagne = useHomePagne();
  const setup = useSetup(farm?.id);
  const hidden = useHideAmounts();
  const month = thisMonth();
  const txs = useMonthTxs(farm?.id, month);
  const open = useOpenTxs(farm?.id) ?? [];
  const stock = useStock(farm?.id) ?? [];
  const [newOrders, setNewOrders] = useState(0);
  const cur = farm?.currency ?? 'XOF';
  const { income, expense, net, pendingIn, pendingOut } = totals(txs ?? []);
  const m = (n: number) => formatMoney(n, cur, locale);
  const navigate = useNavigate();
  // The last entry, ready to note again: at the market the same sale comes back every day.
  const last = txs?.[0];
  function again() {
    if (!last) return;
    const draft: Draft = {
      kind: last.kind, category: last.category, amount: last.amount, activity: last.activity,
      quantity: last.quantity ?? undefined, unit: last.unit, unitPrice: last.unitPrice ?? undefined,
      paymentMethod: last.paymentMethod, party: last.party, productId: last.productId, projectId: last.projectId, provider: last.provider,
    };
    say(t('home.again', { what: t(catLabel(last.category)) }));
    navigate(`/add/${last.kind}`, { state: { draft } });
  }

  useEffect(() => {
    if (!farm || !navigator.onLine) return;
    getOrders(farm.id).then((o) => setNewOrders(o.filter((x) => x.status === 'new').length)).catch(() => {});
  }, [farm]);

  // The single thing worth a look, most urgent first.
  const late = open.filter((x) => x.kind === 'income' && isOverdue(x));
  const owed = open.filter((x) => x.kind === 'income').reduce((s, x) => s + leftToPay(x), 0);
  const owing = open.filter((x) => x.kind === 'expense').reduce((s, x) => s + leftToPay(x), 0);
  const low = stock.filter((p) => p.lowStock != null && p.onHand <= p.lowStock);
  const notice =
    late.length ? { to: '/debts', box: 'border-expense bg-expense-soft text-expense', text: t('inst.overdueAlert', { n: late.length }) }
    : newOrders ? { to: '/orders', box: 'border-brand bg-brand-soft text-brand', text: t('orders.new', { n: newOrders }) }
    : low.length ? { to: '/stock', box: 'border-marigold bg-harvest-soft text-ink', text: t('stock.lowAlert', { n: low.length }) }
    : null;

  const said = `${net < 0 ? t('home.lost') : t('home.left')} : ${m(net)}. ${t('home.earned')} ${m(income)}. ${t('home.spent')} ${m(expense)}.`
    + (pendingIn > 0 ? ` ${t('home.pendingIn')} : ${m(pendingIn)}.` : '');

  return (
    <div className="pb-[96px]">
      <header className={`pagne-${pagne} safe-top`}>
        <div className="mx-auto max-w-xl px-4 pt-3">
          <div className="flex items-center justify-between">
            <span className="rounded-2xl bg-bg px-3 py-1.5"><Logo className="h-7" /></span>
            <span className="rounded-full bg-bg px-3 py-1.5"><SyncBadge farmId={farm?.id} /></span>
          </div>
          <section aria-labelledby="month" className="mt-4 rounded-t-[28px] bg-bg px-5 pb-2 pt-5">
            <div className="mb-1 flex items-center justify-between">
              <h1 id="month" className="text-[17px] font-bold text-muted">{monthLabel(month, locale)}</h1>
              <div className="-mr-2 flex">
                <button type="button" onClick={() => setHideAmounts(!hidden)} aria-pressed={hidden}
                  aria-label={hidden ? t('privacy.show') : t('privacy.hide')}
                  className="grid h-11 w-11 place-items-center rounded-full text-muted transition-colors duration-150 active:bg-sunken">
                  {hidden ? <EyeOff className="h-5 w-5" strokeWidth={2} /> : <Eye className="h-5 w-5" strokeWidth={2} />}
                </button>
                <SpeakButton text={said} />
              </div>
            </div>
            <MonthFigure income={income} expense={expense} pendingIn={pendingIn} pendingOut={pendingOut} currency={cur} />
          </section>
        </div>
      </header>

      <main className="mx-auto flex max-w-xl flex-col gap-6 px-4 pt-4">
        <section className="flex flex-col gap-3" aria-label={t('home.addIncome')}>
          <div className="grid grid-cols-2 gap-3">
            <Link to="/add/income" onClick={() => say(t('home.addIncome'))} className="swatch min-h-[156px] bg-brand text-[18px] font-extrabold">
              <span className="disc relative h-[84px] w-[84px]">
                <Picto name="money-bag" size={60} />
                <span className="absolute -right-1 -top-1 grid h-8 w-8 place-items-center rounded-full bg-night text-[22px] font-extrabold leading-none text-white" aria-hidden="true">+</span>
              </span>
              {t('home.addIncome')}
            </Link>
            <Link to="/add/expense" onClick={() => say(t('home.addExpense'))} className="swatch min-h-[156px] bg-expense text-[18px] font-extrabold">
              <span className="disc relative h-[84px] w-[84px]">
                <Picto name="money-with-wings" size={60} />
                <span className="absolute -right-1 -top-1 grid h-8 w-8 place-items-center rounded-full bg-night text-[22px] font-extrabold leading-none text-white" aria-hidden="true">−</span>
              </span>
              {t('home.addExpense')}
            </Link>
          </div>
          {last && (
            <button type="button" onClick={again}
              className="flex min-h-[72px] items-center gap-3 rounded-3xl bg-surface p-3 text-left shadow-card transition-transform duration-150 ease-out active:scale-[0.98]">
              <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-full ${last.kind === 'income' ? 'bg-income-soft' : 'bg-expense-soft'}`}>
                <Picto name={categoryOf(last.category, last.kind).picto} size={34} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] font-bold text-muted">↻ {t('home.againShort')}</span>
                <span className="block truncate text-[16px] font-extrabold">{[t(catLabel(last.category)), last.quantity ? `${last.quantity} ${t(`unit.${last.unit}` as TKey)}` : '', last.party].filter(Boolean).join(' · ')}</span>
              </span>
              <span className={`num shrink-0 rounded-2xl px-3 py-2.5 text-[16px] text-white ${last.kind === 'income' ? 'bg-income' : 'bg-expense'}`}>
                {formatMoney(last.amount, cur, locale, { sign: true })}
              </span>
            </button>
          )}
          <Link to="/say" onClick={() => say(t('say.hint'))}
            className="flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-surface text-[16px] font-bold shadow-card transition-transform duration-150 ease-out active:scale-[0.98]">
            <Picto name="studio-microphone" size={28} />{t('home.sayLong')}
          </Link>
        </section>

        <FarmToday />

        {(owed > 0 || owing > 0) && (
          // Always in the same place, so the farmer knows where to look: who
          // owes the farm, and what the farm owes.
          <Link to="/debts" aria-label={`${t('debts.owedToMe')} ${m(owed)}. ${t('debts.iOwe')} ${m(owing)}`}
            className="grid grid-cols-2 divide-x divide-line/10 rounded-3xl bg-surface shadow-card transition-transform duration-150 ease-out active:scale-[0.98]">
            {([['inbox-tray', 'debts.owedToMe', owed, 'text-income'], ['outbox-tray', 'debts.iOwe', owing, 'text-expense']] as const).map(([pic, key, v, tone]) => (
              <span key={key} className="flex min-h-[76px] items-center gap-2 px-3 py-3">
                <Picto name={pic} size={30} />
                <span className="min-w-0">
                  <span className="block text-[14px] font-bold text-muted">{t(key)}</span>
                  <span className={`num block text-[18px] font-extrabold leading-tight ${v > 0 ? tone : 'text-faint'}`}>{m(v).replace(/[\u00a0\u202f](?=\D*$)/, ' ')}</span>
                </span>
              </span>
            ))}
          </Link>
        )}

        {!setup?.done && farm && (
          <Link to="/setup" className="flex min-h-[76px] items-center gap-3 rounded-3xl border-2 border-marigold bg-harvest-soft px-4 transition-transform duration-150 ease-out active:scale-[0.98]">
            <Picto name="clipboard" size={40} />
            <span className="min-w-0 flex-1">
              <span className="block text-[17px] font-extrabold">{t('setup.cardTitle')}</span>
              <span className="block text-[14px] text-muted">{t('setup.cardHelp')}</span>
            </span>
            <ChevronRight className="h-5 w-5 shrink-0" strokeWidth={2.25} />
          </Link>
        )}

        <WeatherCard />

        {notice && (
          <Link to={notice.to} className={`flex min-h-[56px] items-center gap-3 rounded-2xl border-2 px-4 transition-transform duration-150 ease-out active:scale-[0.98] ${notice.box}`}>
            <span className="num min-w-0 flex-1 text-[16px] font-bold">{notice.text}</span>
            <ChevronRight className="h-5 w-5 shrink-0" strokeWidth={2.25} />
          </Link>
        )}

        <Link to="/advisor" onClick={() => say(t('advisor.homeLink'))}
          className="flex min-h-[64px] items-center gap-3 rounded-2xl bg-surface px-4 shadow-card transition-transform duration-150 ease-out active:scale-[0.98]">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[18px] bg-harvest-soft"><Picto name="light-bulb" size={30} /></span>
          <span className="min-w-0 flex-1 text-[16px] font-bold">{t('advisor.homeLink')}</span>
          <ChevronRight className="h-5 w-5 shrink-0 text-muted" strokeWidth={2.25} />
        </Link>

        <section aria-labelledby="recent">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 id="recent" className="section-title">{t('home.recent')}</h2>
            {!!txs?.length && (
              <Link to="/history" className="inline-flex min-h-[44px] items-center gap-0.5 text-[15px] font-bold text-brand">
                {t('home.seeAll')}<ChevronRight className="h-4 w-4" strokeWidth={2.5} />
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
