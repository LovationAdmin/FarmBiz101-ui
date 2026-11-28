import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import Dexie from 'dexie';
import { useI18n } from '@/i18n';
import { CATEGORIES, catLabel, type Kind } from '@/lib/categories';
import { db, type Tx } from '@/lib/db';
import { today, yesterday } from '@/lib/dates';
import { currencyDecimals, currencySymbol, formatMoney, parseAmount } from '@/lib/money';
import { useSession } from '@/lib/session';
import { Picto } from '@/components/Picto';
import { SpeakButton } from '@/components/SpeakButton';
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
      <header className={`safe-top ${income ? 'bg-income-soft' : 'bg-expense-soft'}`}>
        <div className="mx-auto flex max-w-xl items-center gap-2 px-2 py-2">
          <button type="button" onClick={() => navigate(-1)} className="grid h-12 w-12 place-items-center rounded-full bg-surface shadow-card active:scale-95" aria-label={t('common.close')}>
            <X className="h-6 w-6" />
          </button>
          <Picto name={income ? 'money-bag' : 'money-with-wings'} size={36} className="ml-1" />
          <h1 className={`flex-1 text-[20px] font-extrabold ${income ? 'text-income' : 'text-expense'}`}>{title}</h1>
          <SpeakButton text={`${title}. ${t(catLabel(category || cats[0].id))}${value > 0 ? '. ' + formatMoney(value, cur, locale) : ''}`} />
          {existing && (
            <button type="button" onClick={remove} className="grid h-12 w-12 place-items-center rounded-full bg-surface text-expense shadow-card active:scale-95" aria-label={t('entry.delete')}>
              <Trash2 className="h-[22px] w-[22px]" />
            </button>
          )}
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-4 pb-6 pt-5">
        <div>
          <label htmlFor="amount" className="label"><Picto name="money-bag" size={24} />{t('entry.amount')}</label>
          <div className={`flex items-baseline gap-2 rounded-2xl border-2 bg-surface px-4 py-2 shadow-card ${error ? 'border-expense' : 'border-line focus-within:border-brand'}`}>
            <input
              ref={amountRef} id="amount" autoFocus={!id}
              inputMode="decimal" enterKeyHint="done" autoComplete="off"
              className={`num min-w-0 flex-1 bg-transparent text-[40px] leading-tight focus:outline-none text-${accent}`}
              placeholder="0"
              value={amount}
              onChange={(e) => { setAmount(e.target.value.replace(/[^\d\s.,]/g, '')); setError(''); }}
              aria-invalid={!!error} aria-describedby={error ? 'amount-err' : undefined}
            />
            <span className="text-[22px] font-bold text-muted">{currencySymbol(cur, locale)}</span>
          </div>
          {error && <p id="amount-err" role="alert" className="mt-2 text-[15px] font-semibold text-expense">{error}</p>}
        </div>

        <fieldset>
          <legend className="label">{t('entry.category')}</legend>
          <div className="grid grid-cols-3 gap-2.5">
            {cats.map(({ id: cid, picto }) => {
              const on = category === cid;
              return (
                <button
                  key={cid} type="button" aria-pressed={on} onClick={() => setCategory(cid)}
                  className={`tile min-h-[104px] ${on ? (income ? '!border-income !bg-income-soft' : '!border-expense !bg-expense-soft') : ''}`}
                >
                  <Picto name={picto} size={46} />
                  <span className="line-clamp-2 hyphens-auto">{t(catLabel(cid))}</span>
                  {on && (
                    <span className={`absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full text-[14px] font-black text-white ${income ? 'bg-income' : 'bg-expense'}`} aria-hidden="true">✓</span>
                  )}
                </button>
              );
            })}
          </div>
        </fieldset>

        <fieldset>
          <legend className="label"><Picto name="spiral-calendar" size={24} />{t('entry.date')}</legend>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="chip" aria-pressed={day === today()} onClick={() => setDay(today())}>{t('entry.today')}</button>
            <button type="button" className="chip" aria-pressed={day === yesterday()} onClick={() => setDay(yesterday())}>{t('entry.yesterday')}</button>
            <label className="chip relative" aria-pressed={day !== today() && day !== yesterday()}>
              <Picto name="calendar" size={20} />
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
          <label htmlFor="note" className="label"><Picto name="pencil" size={22} />{t('entry.note')}</label>
          <input id="note" className="field" placeholder={t('entry.notePh')} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} />
        </div>
      </div>

      <div className="safe-bottom sticky bottom-0 border-t border-line bg-surface/95 backdrop-blur">
        <div className="mx-auto max-w-xl px-4 py-3">
          <button className={`btn w-full min-h-[58px] text-[18px] text-white shadow-lift ${income ? 'bg-income' : 'bg-expense'}`}>
            {t('entry.save')}{value > 0 ? ` · ${formatMoney(value, cur, locale)}` : ''}
          </button>
        </div>
      </div>
    </form>
  );
}
