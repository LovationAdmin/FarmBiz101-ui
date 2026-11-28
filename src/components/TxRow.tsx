import { CloudOff } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useI18n } from '@/i18n';
import { catLabel, categoryOf } from '@/lib/categories';
import type { Tx } from '@/lib/db';
import { formatMoney } from '@/lib/money';

export function TxRow({ tx, currency }: { tx: Tx; currency: string }) {
  const { t, locale } = useI18n();
  const cat = categoryOf(tx.category, tx.kind);
  const Icon = cat.icon;
  const income = tx.kind === 'income';
  return (
    <Link
      to={`/edit/${tx.id}`}
      className={`flex min-h-[64px] items-center gap-3 rounded-xl bg-surface px-3 py-2.5 active:bg-sunken
        ${tx.dirty ? 'border-2 border-dashed border-line' : 'border-2 border-transparent'}`}
    >
      <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-full ${income ? 'bg-income-soft text-income' : 'bg-expense-soft text-expense'}`}>
        <Icon className="h-[22px] w-[22px]" strokeWidth={2} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[16px] font-semibold">{t(catLabel(cat.id))}</span>
        {tx.note && <span className="block truncate text-[14px] text-muted">{tx.note}</span>}
      </span>
      {tx.dirty === 1 && <CloudOff className="h-4 w-4 shrink-0 text-muted" aria-label={t('sync.pending', { n: 1 })} />}
      <span className={`num shrink-0 text-[20px] ${income ? 'text-income' : 'text-expense'}`}>
        {formatMoney(income ? tx.amount : -tx.amount, currency, locale, { sign: true })}
      </span>
    </Link>
  );
}
