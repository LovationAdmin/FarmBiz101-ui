import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CalendarDays, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import Dexie from 'dexie';
import { useI18n } from '@/i18n';
import { CATEGORIES, catLabel, type Kind } from '@/lib/categories';
import { db, type Tx } from '@/lib/db';
import { today, yesterday } from '@/lib/dates';
import { currencyDecimals, currencySymbol, formatMoney, parseAmount } from '@/lib/money';
import { useSession } from '@/lib/session';
import { deleteTx, newId, restoreTx, saveTx } from '@/lib/sync';

// One task owns the whole screen: amount, what for, when.
export default function Entry() {
  const { kind: kindParam, id } = useParams();
  const navigate = useNavigate();
  const { t, locale } = useI18n();
  const { farm } = useSession();
  const [existing, setExisting] = useState<Tx | null>(null);
  const [kind, setKind] = useState<Kind>(kindParam === 'expense' ? 'expense' : 'income');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [day, setDay] = useState(today());
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const amountRef = useRef<HTMLInputElement>(null);
  const cur = farm?.currency ?? 'XOF';
  const decimals = currencyDecimals(cur);

  // Editing: load the entry. Adding: preselect the category used most.
  useEffect(() => {
    if (id) {
      db.txs.get(id).then((tx) => {
        if (!tx || tx.deleted) return navigate('/', { replace: true });
        setExisting(tx);
        setKind(tx.kind);
        setAmount(String(tx.amount));
        setCategory(tx.category);
        setDay(tx.occurredOn);
        setNote(tx.note);
      });
      return;
    }
    if (!farm) return;
    db.txs.where('[farmId+month]').between([farm.id, Dexie.minKey], [farm.id, Dexie.maxKey]).filter((tx) => tx.kind === kind && !tx.deleted).toArray().then((rows) => {
      const counts = new Map<string, number>();
      rows.forEach((r) => counts.set(r.category, (counts.get(r.category) ?? 0) + 1));
      const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
      setCategory(top ?? CATEGORIES.find((c) => c.kind === kind)!.id);
    });
  }, [id, farm, kind]); // eslint-disable-line react-hooks/exhaustive-deps

  const cats = useMemo(() => CATEGORIES.filter((c) => c.kind === kind), [kind]);
  const income = kind === 'income';
  const accent = income ? 'income' : 'expense';
  const value = parseAmount(amount);
  const title = existing ? t(income ? 'entry.editIncome' : 'entry.editExpense') : t(income ? 'entry.income' : 'entry.expense');

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!farm) return;
    if (!(value > 0)) {
      setError(t('entry.amountRequired'));
      amountRef.current?.focus();
      return;
    }
    const rounded = Math.round(value * 10 ** decimals) / 10 ** decimals;
    await saveTx({
      id: existing?.id ?? newId(), farmId: farm.id, kind, amount: rounded,
      category, note: note.trim(), occurredOn: day,
    });
    toast.success(navigator.onLine ? t('entry.saved') : t('entry.savedOffline'));
    navigate(-1);
  }

  async function remove() {
    if (!existing || !confirm(t('entry.deleteConfirm'))) return;
    await deleteTx(existing.id);
    toast(t('entry.deleted'), { action: { label: t('entry.undo'), onClick: () => restoreTx(existing) } });
    navigate(-1);
  }

  return (
    <form onSubmit={submit} className="flex min-h-[100dvh] flex-col bg-bg" noValidate>
      <header className={`safe-top ${income ? 'bg-income' : 'bg-expense'} text-white dark:text-bg`}>
        <div className="mx-auto flex max-w-xl items-center gap-2 px-2 py-2">
          <button type="button" onClick={() => navigate(-1)} className="grid h-12 w-12 place-items-center rounded-full active:bg-black/10" aria-label={t('common.close')}>
            <X className="h-6 w-6" />
          </button>
          <h1 className="flex-1 text-[20px] font-bold">{title}</h1>
          {existing && (
            <button type="button" onClick={remove} className="grid h-12 w-12 place-items-center rounded-full active:bg-black/10" aria-label={t('entry.delete')}>
              <Trash2 className="h-[22px] w-[22px]" />
            </button>
          )}
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-4 pb-6 pt-5">
        <div>
          <label htmlFor="amount" className="label">{t('entry.amount')}</label>
          <div className={`flex items-baseline gap-2 rounded-xl border-2 bg-surface px-4 py-2 ${error ? 'border-expense' : 'border-line focus-within:border-brand'}`}>
            <input
              ref={amountRef} id="amount" autoFocus={!id}
              inputMode="decimal" enterKeyHint="done" autoComplete="off"
              className={`num min-w-0 flex-1 bg-transparent text-[44px] leading-tight focus:outline-none text-${accent}`}
              placeholder="0"
              value={amount}
              onChange={(e) => { setAmount(e.target.value.replace(/[^\d\s.,]/g, '')); setError(''); }}
              aria-invalid={!!error} aria-describedby={error ? 'amount-err' : undefined}
            />
            <span className="num text-[24px] text-muted">{currencySymbol(cur, locale)}</span>
          </div>
          {error && <p id="amount-err" role="alert" className="mt-2 text-[15px] font-semibold text-expense">{error}</p>}
        </div>

        <fieldset>
          <legend className="label">{t('entry.category')}</legend>
          <div className="grid grid-cols-3 gap-2">
            {cats.map(({ id: cid, icon: Icon }) => {
              const on = category === cid;
              return (
                <button
                  key={cid} type="button" aria-pressed={on} onClick={() => setCategory(cid)}
                  className={`flex min-h-[88px] flex-col items-center justify-center gap-1.5 rounded-xl border-2 px-1.5 py-2 text-center text-[13px] font-semibold leading-tight
                    transition-transform duration-100 active:scale-[0.97]
                    ${on ? `border-${accent} bg-${accent}-soft text-ink` : 'border-line bg-surface text-ink'}`}
                >
                  <Icon className={`h-7 w-7 ${on ? `text-${accent}` : 'text-muted'}`} strokeWidth={on ? 2.3 : 1.9} aria-hidden="true" />
                  <span className="line-clamp-2 hyphens-auto">{t(catLabel(cid))}</span>
                </button>
              );
            })}
          </div>
        </fieldset>

        <fieldset>
          <legend className="label">{t('entry.date')}</legend>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="chip" aria-pressed={day === today()} onClick={() => setDay(today())}>{t('entry.today')}</button>
            <button type="button" className="chip" aria-pressed={day === yesterday()} onClick={() => setDay(yesterday())}>{t('entry.yesterday')}</button>
            <label className="chip relative" aria-pressed={day !== today() && day !== yesterday()}>
              <CalendarDays className="h-[18px] w-[18px]" aria-hidden="true" />
              {day !== today() && day !== yesterday()
                ? new Date(day + 'T12:00').toLocaleDateString(locale, { day: 'numeric', month: 'short' })
                : t('entry.otherDay')}
              <input
                type="date" max={today()} value={day} aria-label={t('entry.otherDay')}
                onChange={(e) => e.target.value && setDay(e.target.value)}
                className="absolute inset-0 cursor-pointer opacity-0"
              />
            </label>
          </div>
        </fieldset>

        <div>
          <label htmlFor="note" className="label">{t('entry.note')}</label>
          <input id="note" className="field" placeholder={t('entry.notePh')} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} />
        </div>
      </div>

      <div className="safe-bottom sticky bottom-0 border-t border-line bg-surface">
        <div className="mx-auto max-w-xl px-4 py-3">
          <button className={`btn w-full min-h-[56px] text-[18px] text-white dark:text-bg ${income ? 'bg-income' : 'bg-expense'}`}>
            {t('entry.save')}{value > 0 ? ` · ${formatMoney(value, cur, locale)}` : ''}
          </button>
        </div>
      </div>
    </form>
  );
}
