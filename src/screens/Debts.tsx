import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { useI18n } from '@/i18n';
import { catLabel, categoryOf } from '@/lib/categories';
import type { Tx } from '@/lib/db';
import { useOpenTxs } from '@/lib/hooks';
import { today } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import { useSession } from '@/lib/session';
import { useVoiceHelp } from '@/lib/speak';
import { markPaid } from '@/lib/sync';
import { Picto } from '@/components/Picto';
import { SpeakButton } from '@/components/SpeakButton';


// Credit sales and purchases not paid yet: who owes the farm, whom it owes.
export default function Debts() {
  const { t, locale } = useI18n();
  const navigate = useNavigate();
  const say = useVoiceHelp();
  const { farm } = useSession();
  const cur = farm?.currency ?? 'XOF';
  const open = useOpenTxs(farm?.id);
  const owed = useMemo(() => (open ?? []).filter((x) => x.kind === 'income'), [open]);
  const owe = useMemo(() => (open ?? []).filter((x) => x.kind === 'expense'), [open]);
  const sum = (l: Tx[]) => l.reduce((s, x) => s + x.amount, 0);

  async function paid(tx: Tx) {
    await markPaid(tx, today());
    toast.success(t('debts.paidDone'));
    say(`${t('debts.paidDone')}. ${tx.party}. ${formatMoney(tx.amount, cur, locale)}`);
  }

  const section = (title: string, list: Tx[], income: boolean) => (
    <section className="card p-4">
      <div className="mb-3 flex items-center gap-2">
        <Picto name={income ? 'inbox-tray' : 'outbox-tray'} size={30} />
        <h2 className="flex-1 text-[17px] font-extrabold">{title}</h2>
        <span className={`num text-[18px] ${income ? 'text-income' : 'text-expense'}`}>{formatMoney(sum(list), cur, locale)}</span>
      </div>
      <ul className="flex flex-col gap-2.5">
        {list.map((tx) => {
          const c = categoryOf(tx.category, tx.kind);
          return (
            <li key={tx.id} className="flex items-center gap-3 rounded-2xl bg-sunken/60 p-2.5">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-surface"><Picto name={c.picto} size={28} /></span>
              <button type="button" onClick={() => navigate(`/edit/${tx.id}`)} className="min-w-0 flex-1 text-left">
                <span className="flex items-center gap-1.5 truncate text-[16px] font-bold">
                  <Picto name="bust-in-silhouette" size={18} />{tx.party || t('debts.someone')}
                </span>
                <span className="block truncate text-[13px] text-muted">
                  {t(catLabel(c.id))} · {t('debts.since', { date: new Date(tx.occurredOn + 'T12:00').toLocaleDateString(locale, { day: 'numeric', month: 'short' }) })}
                </span>
                <span className={`num block text-[17px] ${income ? 'text-income' : 'text-expense'}`}>{formatMoney(tx.amount, cur, locale)}</span>
              </button>
              <button type="button" onClick={() => paid(tx)} className="btn min-h-[48px] shrink-0 gap-1 bg-surface px-3 text-[15px] text-ink shadow-card">
                <Picto name="check-mark-button" size={22} />{t('debts.markPaid')}
              </button>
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
          <SpeakButton text={`${t('debts.owedToMe')} ${formatMoney(sum(owed), cur, locale)}. ${t('debts.iOwe')} ${formatMoney(sum(owe), cur, locale)}.`} />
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
