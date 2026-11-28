import { Link } from 'react-router-dom';
import { useI18n, type TKey } from '@/i18n';
import { catLabel, categoryOf } from '@/lib/categories';
import type { Tx } from '@/lib/db';
import { formatMoney } from '@/lib/money';
import { providerName } from '@/lib/payments';
import { Picto } from './Picto';

export function TxRow({ tx, currency }: { tx: Tx; currency: string }) {
  const { t, locale } = useI18n();
  const cat = categoryOf(tx.category, tx.kind);
  const income = tx.kind === 'income';
  return (
    <Link to={`/edit/${tx.id}`} className="card flex min-h-[72px] items-center gap-3 px-3 py-2.5 active:scale-[0.99]">
      <span className={`relative grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${income ? 'bg-income-soft' : 'bg-expense-soft'}`}>
        <Picto name={cat.picto} size={30} />
        <span className={`absolute -bottom-1 -right-1 grid h-5 w-5 place-items-center rounded-full text-[14px] font-black leading-none text-white ring-2 ring-white ${income ? 'bg-income' : 'bg-expense'}`} aria-hidden="true">
          {income ? '+' : '−'}
        </span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[16px] font-bold">{t(catLabel(cat.id))}</span>
        {(tx.party || tx.note || tx.quantity || tx.provider) && (
          <span className="block truncate text-[14px] text-muted">
            {[tx.quantity ? `${tx.quantity} ${t(`unit.${tx.unit}` as TKey)}` : '', tx.party, providerName(tx.provider), tx.note].filter(Boolean).join(' · ')}
          </span>
        )}
        {tx.open === 1 && (
          <span className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-harvest-soft px-2 py-0.5 text-[12px] font-bold">
            <Picto name="hourglass-not-done" size={14} />{t('pay.unpaid')}
          </span>
        )}
      </span>
      {tx.dirty === 1 && <Picto name="cloud" size={18} label={t('sync.pending', { n: 1 })} />}
      <span className={`num shrink-0 text-[17px] ${income ? 'text-income' : 'text-expense'}`}>
        {formatMoney(income ? tx.amount : -tx.amount, currency, locale, { sign: true })}
      </span>
    </Link>
  );
}
