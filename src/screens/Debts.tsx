import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CalendarClock, Check, HandCoins } from 'lucide-react';
import { toast } from 'sonner';
import { useI18n } from '@/i18n';
import { catLabel, categoryOf } from '@/lib/categories';
import type { Tx } from '@/lib/db';
import { today } from '@/lib/dates';
import { useOpenTxs } from '@/lib/hooks';
import { isOverdue, leftToPay, nextDue, receive } from '@/lib/installments';
import { formatMoney, parseAmount } from '@/lib/money';
import { useSession } from '@/lib/session';
import { shareText } from '@/lib/share';
import { useVoiceHelp } from '@/lib/speak';
import { saveTx } from '@/lib/sync';
import { Picto } from '@/components/Picto';
import { ScreenHeader } from '@/components/ScreenHeader';
import { SpeakButton } from '@/components/SpeakButton';

// Credit sales and purchases not paid yet: who owes the farm, whom it owes,
// what is left, the next due date, and payments received bit by bit.
export default function Debts() {
  const { t, locale } = useI18n();
  const navigate = useNavigate();
  const say = useVoiceHelp();
  const { farm } = useSession();
  const cur = farm?.currency ?? 'XOF';
  const open = useOpenTxs(farm?.id);
  const [paying, setPaying] = useState<string | null>(null);
  const [amount, setAmount] = useState('');
  const owed = useMemo(() => (open ?? []).filter((x) => x.kind === 'income'), [open]);
  const owe = useMemo(() => (open ?? []).filter((x) => x.kind === 'expense'), [open]);
  const sum = (l: Tx[]) => l.reduce((s, x) => s + leftToPay(x), 0);
  const m = (n: number) => formatMoney(n, cur, locale);
  const date = (d: string) => new Date(d + 'T12:00').toLocaleDateString(locale, { day: 'numeric', month: 'short' });

  async function pay(tx: Tx, value: number) {
    const { month: _m, dirty: _d, deleted: _x, rev: _r, ...rest } = tx;
    const r = receive(tx, value, 'cash', today());
    await saveTx({ ...rest, installments: r.installments, open: r.done ? 0 : 1, paidOn: r.done ? today() : null });
    // A slip of the thumb is undone in one tap: the entry goes back as it was.
    toast.success(r.done ? t('debts.paidDone') : t('inst.saved'), {
      duration: 6000,
      action: { label: t('entry.undo'), onClick: () => { void saveTx(rest); } },
    });
    say(`${r.done ? t('debts.paidDone') : t('inst.saved')}. ${m(value)}`);
    setPaying(null);
  }

  const section = (title: string, list: Tx[], income: boolean) => (
    <section aria-label={title}>
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="section-title">{title}</h2>
        <span className={`num text-[17px] ${income ? 'text-income' : 'text-expense'}`}>{m(sum(list))}</span>
      </div>
      <ul className="list">
        {list.map((tx) => {
          const c = categoryOf(tx.category, tx.kind);
          const left = leftToPay(tx);
          const next = nextDue(tx);
          const late = isOverdue(tx);
          const progress = tx.amount ? Math.min(100, ((tx.amount - left) / tx.amount) * 100) : 0;
          return (
            <li key={tx.id} className="flex flex-col gap-3 p-4">
              <button type="button" onClick={() => navigate(`/edit/${tx.id}`)} className="flex items-center gap-3 text-left">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-sunken"><Picto name={c.picto} size={28} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[16px] font-bold">{tx.party || t('debts.someone')}</span>
                  <span className="block truncate text-[14px] text-muted">{t(catLabel(c.id))} · {t('debts.since', { date: date(tx.occurredOn) })}</span>
                </span>
                <span className="shrink-0 text-right">
                  <span className={`num block text-[17px] ${income ? 'text-income' : 'text-expense'}`}>{m(left)}</span>
                  {left < tx.amount && <span className="num block text-[13px] text-faint">/ {m(tx.amount)}</span>}
                </span>
              </button>
              {tx.installments.length > 0 && (
                <div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-sunken"><div className="h-full rounded-full bg-income" style={{ width: `${progress}%` }} /></div>
                  {next && (
                    <p className={`mt-2 flex items-center gap-1.5 text-[14px] ${late ? 'font-medium text-expense' : 'text-muted'}`}>
                      <CalendarClock className="h-4 w-4" strokeWidth={1.75} />
                      {late ? `${t('inst.overdue')} · ` : ''}{m(next.amount)} · {t('inst.due', { date: date(next.dueOn) })}
                    </p>
                  )}
                </div>
              )}
              {paying === tx.id ? (
                <div className="flex flex-col gap-2">
                  <label htmlFor={`amt-${tx.id}`} className="label">{t('inst.howMuch')}</label>
                  <input id={`amt-${tx.id}`} autoFocus inputMode="decimal" className="field num text-[22px]" value={amount}
                    onChange={(e) => setAmount(e.target.value.replace(/[^\d\s.,]/g, ''))} />
                  <div className="grid grid-cols-2 gap-2">
                    <button type="button" className="btn-ghost" onClick={() => setPaying(null)}>{t('common.cancel')}</button>
                    <button type="button" className="btn-primary" disabled={!(parseAmount(amount) > 0)}
                      onClick={() => pay(tx, Math.min(parseAmount(amount), left))}>{t('entry.save')}</button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <button type="button" className="btn-ghost min-h-[44px] flex-1 whitespace-nowrap px-3 text-[15px]"
                    onClick={() => { setPaying(tx.id); setAmount(String(next?.amount ?? left)); }}>
                    <HandCoins className="h-[18px] w-[18px]" strokeWidth={1.75} />{t('inst.received')}
                  </button>
                  <button type="button" className="btn-quiet min-h-[44px] whitespace-nowrap px-3 text-[15px]" onClick={() => pay(tx, left)}>
                    <Check className="h-[18px] w-[18px]" strokeWidth={1.75} />{t('debts.markPaid')}
                  </button>
                  {income && (
                    <button type="button" className="btn-ghost min-h-[44px] whitespace-nowrap px-3 text-[15px]"
                      onClick={() => shareText(t('inst.remindText', { name: tx.party || '', amount: m(left), what: t(catLabel(c.id)).toLowerCase() }))}>
                      <Bell className="h-[18px] w-[18px]" strokeWidth={1.75} />{t('inst.remind')}
                    </button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );

  return (
    <div className="min-h-[100dvh] pb-10">
      <ScreenHeader motif="kente-ewe" title={t('debts.title')} actions={<SpeakButton text={`${t('debts.owedToMe')} ${m(sum(owed))}. ${t('debts.iOwe')} ${m(sum(owe))}.`} />} />
      <main className="mx-auto flex max-w-xl flex-col gap-8 px-4 pt-2">
        {open && open.length === 0 && <p className="pt-8 text-center text-[16px] text-muted">{t('debts.none')}</p>}
        {owed.length > 0 && section(t('debts.owedToMe'), owed, true)}
        {owe.length > 0 && section(t('debts.iOwe'), owe, false)}
      </main>
    </div>
  );
}
