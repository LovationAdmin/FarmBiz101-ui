import { Link } from 'react-router-dom';
import { ChevronRight, Minus, Plus } from 'lucide-react';
import { useI18n } from '@/i18n';
import { useSession } from '@/lib/session';
import { totals, useMonthTxs } from '@/lib/hooks';
import { monthLabel, thisMonth } from '@/lib/dates';
import { fitSize, formatMoney } from '@/lib/money';
import { Board } from '@/components/Board';
import { SyncBadge } from '@/components/SyncBadge';
import { Tally } from '@/components/Tally';
import { TxRow } from '@/components/TxRow';

export default function Home() {
  const { t, locale } = useI18n();
  const { farm, user } = useSession();
  const month = thisMonth();
  const txs = useMonthTxs(farm?.id, month);
  const cur = farm?.currency ?? 'XOF';
  const { income, expense, net } = totals(txs ?? []);
  const newest = txs?.length ? [...txs].sort((a, b) => b.createdAt - a.createdAt)[0] : undefined;
  const fresh = newest && Date.now() - newest.createdAt < 4000 ? newest.id : undefined;

  return (
    <div className="pb-[176px]">
      <Board>
        <div className="flex items-center justify-between gap-3">
          <p className="min-w-0 truncate text-[15px] font-semibold text-chalk-dim">
            {user?.name ? t('home.hello', { name: user.name.split(' ')[0] }) : farm?.name}
          </p>
          <SyncBadge farmId={farm?.id} />
        </div>

        <p className="mt-4 text-[15px] font-bold uppercase tracking-wide text-harvest">{monthLabel(month, locale)}</p>
        <p className="mt-1 text-[17px] text-chalk">{net < 0 ? t('home.lost') : t('home.left')}</p>
        <p className={`num mt-0.5 whitespace-nowrap leading-[1.05] ${net < 0 ? 'text-chalk-expense' : 'text-chalk'}`}
          style={{ fontSize: fitSize(formatMoney(net, cur, locale), 56) }}>
          {formatMoney(net, cur, locale)}
        </p>

        <dl className="mt-3 grid grid-cols-2 gap-3 border-t border-board-line pt-3">
          <div>
            <dt className="text-[14px] text-chalk-dim">{t('home.earned')}</dt>
            <dd className="num whitespace-nowrap text-chalk-income" style={{ fontSize: fitSize(formatMoney(income, cur, locale), 24, 2) }}>{formatMoney(income, cur, locale)}</dd>
          </div>
          <div>
            <dt className="text-[14px] text-chalk-dim">{t('home.spent')}</dt>
            <dd className="num whitespace-nowrap text-chalk-expense" style={{ fontSize: fitSize(formatMoney(expense, cur, locale), 24, 2) }}>{formatMoney(expense, cur, locale)}</dd>
          </div>
        </dl>
        {txs && txs.length > 0 && <div className="mt-4"><Tally txs={txs} newestId={fresh} /></div>}
      </Board>

      <main className="mx-auto max-w-xl px-4 pt-5">
        {txs && txs.length === 0 ? (
          <p className="rounded-xl border-2 border-dashed border-line p-5 text-[16px] leading-relaxed text-muted">{t('home.empty')}</p>
        ) : (
          <section aria-labelledby="recent">
            <div className="mb-2 flex items-center justify-between px-1">
              <h2 id="recent" className="text-[18px] font-bold">{t('home.recent')}</h2>
              <Link to="/history" className="inline-flex min-h-[44px] items-center gap-0.5 text-[15px] font-semibold text-brand">
                {t('home.seeAll')}<ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
            <ul className="flex flex-col gap-2">
              {(txs ?? []).slice(0, 6).map((tx) => <li key={tx.id}><TxRow tx={tx} currency={cur} /></li>)}
            </ul>
          </section>
        )}
      </main>

      <div className="fixed inset-x-0 z-10 bg-gradient-to-t from-bg via-bg to-bg/0 pt-4" style={{ bottom: 'calc(61px + env(safe-area-inset-bottom, 0px))' }}>
        <div className="mx-auto grid max-w-xl grid-cols-2 gap-3 px-4 pb-3">
          <Link to="/add/income" className="btn min-h-[60px] gap-1.5 whitespace-nowrap bg-income px-3 text-[17px] text-white active:bg-income/90 dark:text-bg">
            <Plus className="h-5 w-5 shrink-0" strokeWidth={2.8} aria-hidden="true" />{t('home.addIncome')}
          </Link>
          <Link to="/add/expense" className="btn min-h-[60px] gap-1.5 whitespace-nowrap bg-expense px-3 text-[17px] text-white active:bg-expense/90 dark:text-bg">
            <Minus className="h-5 w-5 shrink-0" strokeWidth={2.8} aria-hidden="true" />{t('home.addExpense')}
          </Link>
        </div>
      </div>
    </div>
  );
}
