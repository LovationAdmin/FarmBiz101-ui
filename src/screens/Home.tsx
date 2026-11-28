import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { useI18n } from '@/i18n';
import { useSession } from '@/lib/session';
import { useOpenTxs, useStock, totals, useMonthTxs } from '@/lib/hooks';
import { monthLabel, thisMonth } from '@/lib/dates';
import { fitSize, formatMoney } from '@/lib/money';
import { Logo } from '@/components/Logo';
import { Picto, type PictoName } from '@/components/Picto';
import { SpeakButton } from '@/components/SpeakButton';
import { SyncBadge } from '@/components/SyncBadge';
import { TxRow } from '@/components/TxRow';
import { useVoiceHelp } from '@/lib/speak';
import { setHideAmounts, useHideAmounts } from '@/lib/lock';
import { useEffect, useState } from 'react';
import { getOrders } from '@/lib/shop';
import { isOverdue, leftToPay } from '@/lib/installments';

export default function Home() {
  const { t, locale } = useI18n();
  const { farm, user } = useSession();
  const say = useVoiceHelp();
  const hidden = useHideAmounts();
  const [newOrders, setNewOrders] = useState(0);
  useEffect(() => {
    if (!farm || !navigator.onLine) return;
    getOrders(farm.id).then((o) => setNewOrders(o.filter((x) => x.status === 'new').length)).catch(() => {});
  }, [farm]);
  const low = (useStock(farm?.id) ?? []).filter((p) => p.lowStock != null && p.onHand <= p.lowStock);
  const month = thisMonth();
  const txs = useMonthTxs(farm?.id, month);
  const cur = farm?.currency ?? 'XOF';
  const { income, expense, net } = totals(txs ?? []);
  const netText = formatMoney(net, cur, locale);
  const open = useOpenTxs(farm?.id) ?? [];
  const owedToMe = open.filter((x) => x.kind === 'income').reduce((a, x) => a + leftToPay(x), 0);
  const iOwe = open.filter((x) => x.kind === 'expense').reduce((a, x) => a + leftToPay(x), 0);
  const late = open.filter(isOverdue).length;
  const said = `${net < 0 ? t('home.lost') : t('home.left')} : ${netText}. ${t('home.earned')} ${formatMoney(income, cur, locale)}. ${t('home.spent')} ${formatMoney(expense, cur, locale)}.`;

  return (
    <div className="pb-[96px]">
      <header className="safe-top">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-3 px-4 pt-3">
          <Logo className="h-10" />
          <SyncBadge farmId={farm?.id} />
        </div>
      </header>

      <main className="mx-auto flex max-w-xl flex-col gap-4 px-4 pt-3">
        {user?.name && (
          <p className="flex items-center gap-2 text-[18px] font-bold">
            <Picto name="waving-hand" size={26} />{t('home.hello', { name: user.name.split(' ')[0] })}
          </p>
        )}

        {/* What is left this month */}
        <section className="hero-gradient relative overflow-hidden rounded-3xl p-5 text-white shadow-lift" aria-labelledby="left">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[14px] font-bold uppercase tracking-wide text-white/85">{monthLabel(month, locale)}</p>
              <p id="left" className="mt-1 text-[17px] font-semibold">{net < 0 ? t('home.lost') : t('home.left')}</p>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setHideAmounts(!hidden)}
                className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-white/90 shadow-sm active:scale-95"
                aria-label={hidden ? t('privacy.show') : t('privacy.hide')} aria-pressed={hidden}>
                <Picto name={hidden ? 'see-no-evil-monkey' : 'eye'} size={28} />
              </button>
              <SpeakButton text={said} />
            </div>
          </div>
          <p className="num mt-1 whitespace-nowrap leading-tight" style={{ fontSize: fitSize(netText, 44) }}>{netText}</p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <div className="rounded-2xl bg-white/15 p-2.5">
              <p className="flex items-center gap-1.5 text-[13px] font-semibold text-white/90"><Picto name="money-bag" size={22} />{t('home.earned')}</p>
              <p className="num mt-0.5 whitespace-nowrap" style={{ fontSize: fitSize(formatMoney(income, cur, locale), 18, 92, 2, 8) }}>{formatMoney(income, cur, locale)}</p>
            </div>
            <div className="rounded-2xl bg-white/15 p-2.5">
              <p className="flex items-center gap-1.5 text-[13px] font-semibold text-white/90"><Picto name="money-with-wings" size={22} />{t('home.spent')}</p>
              <p className="num mt-0.5 whitespace-nowrap" style={{ fontSize: fitSize(formatMoney(expense, cur, locale), 18, 92, 2, 8) }}>{formatMoney(expense, cur, locale)}</p>
            </div>
          </div>
        </section>

        {/* The two everyday actions, as pictures */}
        <div className="grid grid-cols-2 gap-3">
          <Link to="/add/income" onClick={() => say(t('home.addIncome'))} className="card relative flex min-h-[132px] flex-col items-center justify-center gap-2 border-2 border-income/25 bg-income-soft p-3 active:scale-[0.97]">
            <span className="relative">
              <Picto name="money-bag" size={60} />
              <span className="absolute -right-2 -top-1 grid h-8 w-8 place-items-center rounded-full bg-income text-[24px] font-black leading-none text-white ring-4 ring-income-soft" aria-hidden="true">+</span>
            </span>
            <span className="text-[18px] font-extrabold text-income">{t('home.addIncome')}</span>
          </Link>
          <Link to="/add/expense" onClick={() => say(t('home.addExpense'))} className="card relative flex min-h-[132px] flex-col items-center justify-center gap-2 border-2 border-expense/20 bg-expense-soft p-3 active:scale-[0.97]">
            <span className="relative">
              <Picto name="money-with-wings" size={60} />
              <span className="absolute -right-2 -top-1 grid h-8 w-8 place-items-center rounded-full bg-expense text-[24px] font-black leading-none text-white ring-4 ring-expense-soft" aria-hidden="true">−</span>
            </span>
            <span className="text-[18px] font-extrabold text-expense">{t('home.addExpense')}</span>
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Link to="/say" onClick={() => say(t('say.hint'))} className="card flex min-h-[60px] items-center justify-center gap-2 px-3 text-[16px] font-extrabold active:scale-[0.97]">
            <Picto name="studio-microphone" size={30} />{t('home.say')}
          </Link>
          <Link to="/sms" onClick={() => say(t('home.sms'))} className="card flex min-h-[60px] items-center justify-center gap-2 px-3 text-center text-[14px] font-extrabold leading-tight active:scale-[0.97]">
            <Picto name="mobile-phone" size={28} />{t('home.sms')}
          </Link>
        </div>

        {open.length > 0 && (
          <Link to="/debts" className="card flex items-center gap-3 bg-harvest-soft p-3 active:scale-[0.99]">
            <Picto name="ledger" size={40} />
            <div className="grid min-w-0 flex-1 grid-cols-2 gap-2">
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-muted">{t('debts.owedToMe')}</p>
                <p className="num truncate text-[16px] text-income">{formatMoney(owedToMe, cur, locale)}</p>
              </div>
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-muted">{t('debts.iOwe')}</p>
                <p className="num truncate text-[16px] text-expense">{formatMoney(iOwe, cur, locale)}</p>
              </div>
            </div>
            {late > 0 && <span className="shrink-0 rounded-full bg-expense px-2 py-1 text-[12px] font-extrabold text-white">{t('inst.overdueAlert', { n: late })}</span>}
            <ChevronRight className="h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
          </Link>
        )}

        {newOrders > 0 && (
          <Link to="/orders" className="card flex items-center gap-3 bg-brand-soft p-3 active:scale-[0.99]">
            <Picto name="convenience-store" size={36} />
            <p className="min-w-0 flex-1 text-[16px] font-extrabold">{t('orders.new', { n: newOrders })}</p>
            <ChevronRight className="h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
          </Link>
        )}

        {low.length > 0 && (
          <Link to="/stock" className="card flex items-center gap-3 bg-harvest-soft p-3 active:scale-[0.99]">
            <Picto name="warning" size={34} />
            <div className="flex -space-x-2" aria-hidden="true">
              {low.slice(0, 3).map((p) => <span key={p.id} className="grid h-10 w-10 place-items-center rounded-full bg-surface ring-2 ring-harvest-soft"><Picto name={p.picto as PictoName} size={26} /></span>)}
            </div>
            <p className="min-w-0 flex-1 text-[15px] font-bold">{t('stock.lowAlert', { n: low.length })}</p>
            <ChevronRight className="h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
          </Link>
        )}

        {txs && txs.length === 0 ? (
          <div className="card flex items-center gap-3 p-4">
            <Picto name="sparkles" size={40} />
            <p className="text-[15px] leading-relaxed text-muted">{t('home.empty')}</p>
          </div>
        ) : (
          <section aria-labelledby="recent">
            <div className="mb-2 flex items-center justify-between px-1">
              <h2 id="recent" className="text-[18px] font-extrabold">{t('home.recent')}</h2>
              <Link to="/history" className="inline-flex min-h-[44px] items-center gap-0.5 text-[15px] font-bold text-brand">
                {t('home.seeAll')}<ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
            <ul className="flex flex-col gap-2.5">
              {(txs ?? []).slice(0, 5).map((tx) => <li key={tx.id}><TxRow tx={tx} currency={cur} /></li>)}
            </ul>
          </section>
        )}
      </main>
    </div>
  );
}
