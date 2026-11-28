import { useNavigate } from 'react-router-dom';
import { useI18n, type TKey } from '@/i18n';
import { ACTIVITIES, actLabel, catLabel, categoryOf, type Kind } from '@/lib/categories';
import { yesterday } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import type { ParsedEntry } from '@/lib/parse';
import { useSession } from '@/lib/session';
import type { Draft } from '@/screens/Entry';
import { Picto, type PictoName } from './Picto';
import { SpeakButton } from './SpeakButton';

function Chip({ picto, children, tone = '' }: { picto: PictoName; children: React.ReactNode; tone?: string }) {
  return (
    <span className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-surface px-3 text-[15px] font-bold shadow-card ${tone}`}>
      <Picto name={picto} size={22} />{children}
    </span>
  );
}

export function toDraft(p: ParsedEntry & { date?: string }, kind: Kind): Draft {
  return {
    kind,
    amount: p.amount,
    category: p.category && categoryOf(p.category, kind).kind === kind ? p.category : undefined,
    activity: p.activity,
    quantity: p.quantity ?? null,
    unit: p.unit,
    unitPrice: p.unitPrice ?? null,
    party: p.party,
    open: p.open,
    paymentMethod: p.paymentMethod,
    occurredOn: p.date ?? (p.occurredOn === 'yesterday' ? yesterday() : undefined),
  };
}

// Shows, in pictures, what was understood, then opens the entry form filled in.
export function DraftPreview({ parsed, note, providerId }: { parsed: ParsedEntry & { date?: string; provider?: string }; note?: string; providerId?: string }) {
  const { t, locale } = useI18n();
  const navigate = useNavigate();
  const { farm } = useSession();
  const cur = farm?.currency ?? 'XOF';
  const k = parsed.kind;
  const cat = parsed.category && k ? categoryOf(parsed.category, k) : undefined;
  const act = ACTIVITIES.find((a) => a.id === parsed.activity);
  const go = (kind: Kind) => navigate(`/add/${kind}`, { state: { draft: { ...toDraft(parsed, kind), note, provider: providerId } } });

  const spoken = [
    k ? t(k === 'income' ? 'entry.income' : 'entry.expense') : '',
    parsed.amount ? formatMoney(parsed.amount, cur, locale) : '',
    cat ? t(catLabel(cat.id)) : '',
    parsed.party ?? '',
    parsed.open ? t('pay.unpaid') : '',
  ].filter(Boolean).join('. ');

  return (
    <section className="card flex flex-col gap-3 p-4" aria-live="polite">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[17px] font-extrabold">{t('say.understood')}</h2>
        <SpeakButton text={spoken} className="!bg-sunken" />
      </div>
      <div className="flex flex-wrap gap-2">
        {k && <Chip picto={k === 'income' ? 'money-bag' : 'money-with-wings'} tone={k === 'income' ? 'text-income' : 'text-expense'}>{t(k === 'income' ? 'entry.income' : 'entry.expense')}</Chip>}
        {parsed.amount !== undefined && <Chip picto="dollar-banknote"><span className="num">{formatMoney(parsed.amount, cur, locale)}</span></Chip>}
        {cat && <Chip picto={cat.picto}>{t(catLabel(cat.id))}</Chip>}
        {act && <Chip picto={act.picto}>{t(actLabel(act.id))}</Chip>}
        {parsed.quantity !== undefined && <Chip picto="basket">{parsed.quantity} {t(`unit.${parsed.unit}` as TKey)}</Chip>}
        {parsed.party && <Chip picto="bust-in-silhouette">{parsed.party}</Chip>}
        {parsed.open === 1 && <Chip picto="hourglass-not-done" tone="!bg-harvest-soft">{t('pay.unpaid')}</Chip>}
        {parsed.paymentMethod === 'mobile_money' && <Chip picto="mobile-phone">{parsed.provider ?? t('pay.mobile_money')}</Chip>}
        {parsed.date && <Chip picto="calendar">{new Date(parsed.date + 'T12:00').toLocaleDateString(locale, { day: 'numeric', month: 'short' })}</Chip>}
        {!parsed.date && parsed.occurredOn && <Chip picto="calendar">{t('entry.yesterday')}</Chip>}
      </div>
      {parsed.amount === undefined && <p className="rounded-2xl bg-harvest-soft p-3 text-[15px] font-semibold">{t('say.notUnderstood')}</p>}
      {k ? (
        <button type="button" onClick={() => go(k)} className={`btn w-full text-white shadow-lift ${k === 'income' ? 'bg-income' : 'bg-expense'}`}>
          <Picto name="check-mark-button" size={24} />{t('say.continue')}
        </button>
      ) : (
        <>
          <p className="text-[15px] font-bold">{t('say.whichKind')}</p>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => go('income')} className="tile min-h-[96px] !bg-income-soft text-[16px] text-income">
              <Picto name="money-bag" size={40} />{t('home.addIncome')}
            </button>
            <button type="button" onClick={() => go('expense')} className="tile min-h-[96px] !bg-expense-soft text-[16px] text-expense">
              <Picto name="money-with-wings" size={40} />{t('home.addExpense')}
            </button>
          </div>
        </>
      )}
    </section>
  );
}
