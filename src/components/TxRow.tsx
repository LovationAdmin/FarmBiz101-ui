import { Paperclip } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CloudOff } from 'lucide-react';
import { useI18n, type TKey } from '@/i18n';
import { catLabel, categoryOf } from '@/lib/categories';
import type { Tx } from '@/lib/db';
import { formatMoney } from '@/lib/money';
import { providerName } from '@/lib/payments';
import { Picto } from './Picto';

// One line of the account book: the drawing says what, the sign and colour say in or out.
export function TxRow({ tx, currency }: { tx: Tx; currency: string }) {
  const { t, locale } = useI18n();
  const cat = categoryOf(tx.category, tx.kind);
  const income = tx.kind === 'income';
  const meta = [tx.quantity ? `${tx.quantity} ${t(`unit.${tx.unit}` as TKey)}` : '', tx.party, providerName(tx.provider)].filter(Boolean).join(' · ');
  return (
    <Link to={`/edit/${tx.id}`} className="flex min-h-[68px] items-center gap-3 px-4 py-3 transition-colors duration-150 active:bg-sunken">
      <span className={`relative grid h-12 w-12 shrink-0 place-items-center rounded-full ${income ? 'bg-income-soft' : 'bg-expense-soft'}`}>
        <Picto name={cat.picto} size={32} />
        <span className={`absolute -bottom-0.5 -right-0.5 grid h-[18px] w-[18px] place-items-center rounded-full text-[14px] font-bold leading-none text-white ring-2 ring-surface ${income ? 'bg-income' : 'bg-expense'}`} aria-hidden="true">
          {income ? '+' : '−'}
        </span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[16px] font-bold leading-snug">{t(catLabel(cat.id))}</span>
        {meta && <span className="block truncate text-[14px] text-faint">{meta}</span>}
        {tx.open === 1 && (
          <span className="mt-1 inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-harvest-soft py-0.5 pl-1 pr-2.5 text-[14px] font-bold text-ink">
            <Picto name="hourglass-not-done" size={18} />{t('pay.unpaid')}
          </span>
        )}
      </span>
      {tx.dirty === 1 && <CloudOff className="icon h-4 w-4" aria-label={t('sync.pending', { n: 1 })} />}
      {tx.hasReceipt && <Paperclip className="h-4 w-4 shrink-0 text-muted" aria-label="📎" />}
      <span className={`num shrink-0 text-[17px] ${income ? 'text-income' : 'text-expense'}`}>
        {formatMoney(income ? tx.amount : -tx.amount, currency, locale, { sign: true })}
      </span>
    </Link>
  );
}
