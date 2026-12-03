import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { useI18n, type TKey } from '@/i18n';
import type { Tx } from '@/lib/db';
import { actLabel } from '@/lib/categories';
import { activityPicto } from '@/lib/projects';
import { aging, AGES, cashFlow, margins } from '@/lib/accounts';
import { today } from '@/lib/dates';
import { useOpenTxs, useStock } from '@/lib/hooks';
import { formatMoney } from '@/lib/money';
import { useSession } from '@/lib/session';
import { Picto, type PictoName } from '@/components/Picto';

// The farm's accounts in four plain questions.
export function Balance({ txs, months }: { txs: Tx[]; months: string[] }) {
  const { t, locale } = useI18n();
  const { farm } = useSession();
  const cur = farm?.currency ?? 'XOF';
  const money = (n: number, sign = false) => formatMoney(n, cur, locale, { sign });
  const open = useOpenTxs(farm?.id) ?? [];
  const stock = useStock(farm?.id) ?? [];
  const cash = cashFlow(txs, months);
  const ages = aging(open, today());
  const prod = margins(txs);
  const owned = (['produce', 'animal', 'input'] as const).map((k) => ({
    k, value: stock.filter((p) => p.kind === k && p.price != null && p.onHand > 0).reduce((s, p) => s + p.onHand * (p.price ?? 0), 0),
  }));
  const ownedTotal = owned.reduce((s, o) => s + o.value, 0);
  const worth = ownedTotal + ages.income.total - ages.expense.total;

  const lo = Math.min(0, ...cash.curve), hi = Math.max(1, ...cash.curve);
  const pts = cash.curve.map((v, i) => `${cash.curve.length > 1 ? (i / (cash.curve.length - 1)) * 100 : 50},${100 - ((v - lo) / (hi - lo || 1)) * 100}`).join(' ');
  const zero = 100 - ((0 - lo) / (hi - lo || 1)) * 100;
  const maxAbs = Math.max(1, ...prod.map((p) => Math.max(p.income, p.expense)));

  const Title = ({ picto, k }: { picto: PictoName; k: TKey }) => (
    <h2 className="flex items-center gap-2 text-[18px] font-extrabold"><Picto name={picto} size={30} />{t(k)}</h2>
  );

  return (
    <>
      <section className="card mx-4 p-5">
        <Title picto="money-bag" k="bal.cash" />
        <p className="mt-1 text-[14px] text-muted">{t('bal.cashHint')}</p>
        <p className={`num mt-3 text-[30px] leading-none ${cash.net < 0 ? 'text-expense' : ''}`}>{money(cash.net, true)}</p>
        {months.length > 1 && (
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="mt-4 h-24 w-full overflow-visible" aria-hidden="true">
            <line x1="0" x2="100" y1={zero} y2={zero} stroke="currentColor" className="text-line/20" strokeWidth="0.6" strokeDasharray="2 2" vectorEffect="non-scaling-stroke" />
            <polyline points={pts} fill="none" stroke="rgb(var(--indigo))" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </svg>
        )}
        <ul className="mt-4 grid grid-cols-3 gap-2">
          {([['cash', 'dollar-banknote'], ['mobile_money', 'mobile-phone'], ['bank', 'bank']] as const).map(([m, pic]) => (
            <li key={m} className="flex flex-col items-center gap-1 rounded-2xl bg-sunken p-2.5 text-center">
              <Picto name={pic} size={26} />
              <span className="text-[12px] font-bold text-muted">{t(`bal.m.${m}` as TKey)}</span>
              <span className={`num text-[14px] ${cash.by[m] < 0 ? 'text-expense' : ''}`}>{money(cash.by[m])}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="card mx-4 p-5">
        <Title picto="handshake" k="bal.debts" />
        <div className="mt-4 grid grid-cols-1 gap-3">
          {(['income', 'expense'] as const).map((k) => (
            <div key={k} className={`rounded-2xl p-3 ${k === 'income' ? 'bg-income-soft' : 'bg-expense-soft'}`}>
              <p className={`text-[13px] font-extrabold ${k === 'income' ? 'text-income' : 'text-expense'}`}>{t(k === 'income' ? 'bal.owedToMe' : 'bal.iOwe')}</p>
              <p className="num mt-0.5 text-[18px]">{money(ages[k].total)}</p>
              <ul className="mt-2 grid grid-cols-3 gap-2 text-[12px]">
                {AGES.map((a) => (
                  <li key={a} className={`flex flex-col rounded-xl bg-surface/70 px-2 py-1.5 ${a === 'aOld' && ages[k][a] ? 'font-extrabold text-expense' : 'text-muted'}`}>
                    <span className="leading-tight">{t(`bal.${a}` as TKey)}</span><span className="num text-[13px] text-ink">{ages[k][a] ? money(ages[k][a]) : '–'}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <Link to="/debts" className="mt-3 flex min-h-[48px] items-center justify-between rounded-2xl px-1 text-[15px] font-bold text-indigo">
          {t('bal.seeDebts')}<ChevronRight className="h-5 w-5" />
        </Link>
      </section>

      <section className="card mx-4 p-5">
        <Title picto="house" k="bal.owned" />
        <ul className="mt-3 flex flex-col divide-y divide-line/[0.06]">
          {owned.map((o) => (
            <li key={o.k} className="flex items-center justify-between py-2.5 text-[15px]">
              <span className="font-semibold">{t(`stock.kind.${o.k}` as TKey)}</span><span className="num">{money(o.value)}</span>
            </li>
          ))}
          <li className="flex items-center justify-between py-2.5 text-[15px]"><span className="font-semibold">+ {t('bal.owedToMe')}</span><span className="num text-income">{money(ages.income.total)}</span></li>
          <li className="flex items-center justify-between py-2.5 text-[15px]"><span className="font-semibold">− {t('bal.iOwe')}</span><span className="num text-expense">{money(ages.expense.total)}</span></li>
        </ul>
        <div className="mt-2 flex items-baseline justify-between rounded-2xl bg-harvest-soft p-3">
          <span className="text-[15px] font-extrabold">{t('bal.worth')}</span>
          <span className={`num text-[20px] ${worth < 0 ? 'text-expense' : ''}`}>{money(worth)}</span>
        </div>
        <p className="mt-2 text-[13px] text-muted">{t('bal.worthHint')}</p>
      </section>

      <section className="card mx-4 p-5">
        <Title picto="ear-of-corn" k="bal.margins" />
        <p className="mt-1 text-[14px] text-muted">{t('bal.marginsHint')}</p>
        {prod.length === 0 ? <p className="mt-3 text-[15px] text-muted">{t('acc.empty')}</p> : (
          <ul className="mt-3 flex flex-col gap-4">
            {prod.map((p) => (
              <li key={p.activity || 'farm'}>
                <div className="flex items-center gap-3">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] bg-harvest-soft"><Picto name={p.activity ? activityPicto(p.activity) : 'house'} size={30} /></span>
                  <span className="min-w-0 flex-1 truncate text-[16px] font-bold">{p.activity ? t(actLabel(p.activity)) : t('bal.wholeFarm')}</span>
                  <span className={`num shrink-0 text-[16px] ${p.margin < 0 ? 'text-expense' : 'text-income'}`}>{money(p.margin, true)}</span>
                </div>
                <div className="mt-2 flex flex-col gap-1 pl-14" aria-hidden="true">
                  <span className="h-2 rounded-full bg-income" style={{ width: `${(p.income / maxAbs) * 100}%`, minWidth: p.income ? 4 : 0 }} />
                  <span className="h-2 rounded-full bg-expense" style={{ width: `${(p.expense / maxAbs) * 100}%`, minWidth: p.expense ? 4 : 0 }} />
                </div>
                <p className="mt-1 pl-14 text-[12px] text-muted">{money(p.income)} − {money(p.expense)}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
