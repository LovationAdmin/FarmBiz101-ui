import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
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
    toast.success(r.done ? t('debts.paidDone') : t('inst.saved'));
    say(`${r.done ? t('debts.paidDone') : t('inst.saved')}. ${m(value)}`);
    setPaying(null);
  }

  const section = (title: string, list: Tx[], income: boolean) => (
    <section className="card p-4">
      <div className="mb-3 flex items-center gap-2">
        <Picto name={income ? 'inbox-tray' : 'outbox-tray'} size={30} />
        <h2 className="flex-1 text-[17px] font-extrabold">{title}</h2>
        <span className={`num text-[18px] ${income ? 'text-income' : 'text-expense'}`}>{m(sum(list))}</span>
      </div>
      <ul className="flex flex-col gap-3">
        {list.map((tx) => {
          const c = categoryOf(tx.category, tx.kind);
          const left = leftToPay(tx);
          const next = nextDue(tx);
          const late = isOverdue(tx);
          const progress = tx.amount ? Math.min(100, ((tx.amount - left) / tx.amount) * 100) : 0;
          return (
            <li key={tx.id} className={`rounded-2xl p-3 ${late ? 'bg-expense-soft' : 'bg-sunken/60'}`}>
              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-surface"><Picto name={c.picto} size={28} /></span>
                <button type="button" onClick={() => navigate(`/edit/${tx.id}`)} className="min-w-0 flex-1 text-left">
                  <span className="flex items-center gap-1.5 truncate text-[16px] font-bold">
                    <Picto name="bust-in-silhouette" size={18} />{tx.party || t('debts.someone')}
                  </span>
                  <span className="block truncate text-[13px] text-muted">
                    {t(catLabel(c.id))} · {t('debts.since', { date: date(tx.occurredOn) })}
                  </span>
                </button>
                <div className="shrink-0 text-right">
                  <span className={`num block text-[17px] ${income ? 'text-income' : 'text-expense'}`}>{m(left)}</span>
                  {left < tx.amount && <span className="num block text-[12px] text-muted">/ {m(tx.amount)}</span>}
                </div>
              </div>
              {tx.installments.length > 0 && (
                <div className="mt-2">
                  <div className="h-2 overflow-hidden rounded-full bg-surface"><div className="h-full rounded-full bg-income" style={{ width: `${progress}%` }} /></div>
                  {next && (
                    <p className="mt-1.5 flex items-center gap-1.5 text-[13px] font-semibold">
                      {late && <span className="rounded-full bg-expense px-2 py-0.5 text-[11px] font-extrabold text-white">{t('inst.overdue')}</span>}
                      <Picto name="calendar" size={16} />{m(next.amount)} · {t('inst.due', { date: date(next.dueOn) })}
                    </p>
                  )}
                </div>
              )}
              {paying === tx.id ? (
                <div className="mt-3 flex flex-col gap-2">
                  <label htmlFor={`amt-${tx.id}`} className="text-[14px] font-bold">{t('inst.howMuch')}</label>
                  <input id={`amt-${tx.id}`} autoFocus inputMode="decimal" className="field num text-[22px]" value={amount}
                    onChange={(e) => setAmount(e.target.value.replace(/[^\d\s.,]/g, ''))} />
                  <div className="grid grid-cols-2 gap-2">
                    <button type="button" className="btn-ghost bg-surface" onClick={() => setPaying(null)}>{t('common.cancel')}</button>
                    <button type="button" className="btn-primary" disabled={!(parseAmount(amount) > 0)}
                      onClick={() => pay(tx, Math.min(parseAmount(amount), left))}>{t('entry.save')}</button>
                  </div>
                </div>
              ) : (
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {income ? (
                    <button type="button" className="btn min-h-[48px] gap-1 bg-surface px-2 text-[13px] text-ink shadow-card"
                      onClick={() => shareText(t('inst.remindText', { name: tx.party || '', amount: m(left), what: t(catLabel(c.id)).toLowerCase() }))}>
                      <Picto name="bell" size={20} />{t('inst.remind')}
                    </button>
                  ) : <span />}
                  <button type="button" className="btn min-h-[48px] gap-1 bg-surface px-2 text-[13px] text-ink shadow-card"
                    onClick={() => { setPaying(tx.id); setAmount(String(next?.amount ?? left)); }}>
                    <Picto name="dollar-banknote" size={20} />{t('inst.received')}
                  </button>
                  <button type="button" className="btn min-h-[48px] gap-1 bg-surface px-2 text-[13px] text-ink shadow-card" onClick={() => pay(tx, left)}>
                    <Picto name="check-mark-button" size={20} />{t('debts.markPaid')}
                  </button>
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
      <header className="safe-top sticky top-0 z-10 bg-bg/95 backdrop-blur">
        <div className="mx-auto flex max-w-xl items-center gap-2 px-3 py-2">
          <button onClick={() => navigate(-1)} className="grid h-12 w-12 place-items-center rounded-full bg-surface shadow-card active:scale-95" aria-label={t('common.back')}>
            <ArrowLeft className="h-6 w-6" />
          </button>
          <Picto name="ledger" size={30} />
          <h1 className="flex-1 text-[20px] font-extrabold">{t('debts.title')}</h1>
          <SpeakButton text={`${t('debts.owedToMe')} ${m(sum(owed))}. ${t('debts.iOwe')} ${m(sum(owe))}.`} />
        </div>
      </header>
      <main className="mx-auto flex max-w-xl flex-col gap-4 px-4 pt-2">
        {open && open.length === 0 && (
          <div className="card flex items-center gap-3 p-4"><Picto name="check-mark-button" size={40} /><p className="text-[16px] text-muted">{t('debts.none')}</p></div>
        )}
        {owed.length > 0 && section(t('debts.owedToMe'), owed, true)}
        {owe.length > 0 && section(t('debts.iOwe'), owe, false)}
      </main>
    </div>
  );
}
