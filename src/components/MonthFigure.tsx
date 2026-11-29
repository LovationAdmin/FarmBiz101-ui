import { useI18n } from '@/i18n';
import { fitSize, formatMoney } from '@/lib/money';

// The one bright moment of a screen: what is left this month, and a single
// bar where the spent part eats into what was earned.
export function MonthFigure({ income, expense, currency, inset = 40, pendingIn = 0, pendingOut = 0 }: {
  income: number; expense: number; currency: string; inset?: number; pendingIn?: number; pendingOut?: number;
}) {
  const { t, locale } = useI18n();
  const net = Math.round((income - expense) * 100) / 100;
  const text = formatMoney(net, currency, locale);
  const spentShare = income > 0 ? Math.min(1, expense / income) : expense > 0 ? 1 : 0;
  return (
    <div>
      <p className="text-[15px] font-medium text-muted">{net < 0 ? t('home.lost') : t('home.left')}</p>
      <p className={`num mt-1 whitespace-nowrap leading-none ${net < 0 ? 'text-expense' : 'text-ink'}`} style={{ fontSize: fitSize(text, 48, inset) }}>{text}</p>
      <div className="mt-5 flex h-3 overflow-hidden rounded-full bg-sunken" role="img"
        aria-label={`${t('home.earned')} ${formatMoney(income, currency, locale)}, ${t('home.spent')} ${formatMoney(expense, currency, locale)}`}>
        {income > 0 && <div className="h-full bg-income" style={{ width: `${(1 - spentShare) * 100}%` }} />}
        <div className="h-full bg-expense/80" style={{ width: `${spentShare * 100}%` }} />
      </div>
      <div className="mt-3 flex justify-between gap-4 text-[14px]">
        <span className="text-muted"><span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-income align-middle" />{t('home.earned')} <span className="num text-ink">{formatMoney(income, currency, locale)}</span></span>
        <span className="text-right text-muted"><span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-expense/80 align-middle" />{t('home.spent')} <span className="num text-ink">{formatMoney(expense, currency, locale)}</span></span>
      </div>
      {(pendingIn > 0 || pendingOut > 0) && (
        <div className="mt-3 flex flex-wrap gap-2 text-[14px] font-bold">
          {pendingIn > 0 && <span className="num rounded-full bg-harvest-soft px-3 py-1.5">+ {formatMoney(pendingIn, currency, locale)} {t('home.pendingIn')}</span>}
          {pendingOut > 0 && <span className="num rounded-full bg-sunken px-3 py-1.5">− {formatMoney(pendingOut, currency, locale)} {t('home.pendingOut')}</span>}
        </div>
      )}
    </div>
  );
}
