import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import Dexie from 'dexie';
import { useI18n, type TKey } from '@/i18n';
import { ACTIVITIES, CATEGORIES, actLabel, catLabel, type Kind } from '@/lib/categories';
import { db, type Installment, type PaymentMethod, type Tx } from '@/lib/db';
import { providersFor } from '@/lib/payments';
import { planInstallments } from '@/lib/installments';
import { today, yesterday } from '@/lib/dates';
import { currencyDecimals, currencySymbol, formatMoney, parseAmount } from '@/lib/money';
import { useSession } from '@/lib/session';
import { deleteTx, newId, restoreTx, saveTx, type TxInput } from '@/lib/sync';
import { useVoiceHelp } from '@/lib/speak';
import { useStock } from '@/lib/hooks';
import { Picto, type PictoName } from '@/components/Picto';
import { SpeakButton } from '@/components/SpeakButton';

export const UNITS = ['bag', 'kg', 't', 'l', 'piece', 'head', 'tray', 'bunch', 'basket'] as const;

const PAYMENTS: { id: PaymentMethod | 'unpaid'; picto: PictoName; key: TKey }[] = [
  { id: 'cash', picto: 'dollar-banknote', key: 'pay.cash' },
  { id: 'mobile_money', picto: 'mobile-phone', key: 'pay.mobile_money' },
  { id: 'bank', picto: 'bank', key: 'pay.bank' },
  { id: 'unpaid', picto: 'hourglass-not-done', key: 'pay.unpaid' },
];

// What the voice entry and the mobile money SMS hand over to this screen.
export type Draft = Partial<Pick<TxInput, 'kind' | 'amount' | 'category' | 'note' | 'occurredOn' | 'activity' | 'quantity' | 'unit' | 'unitPrice' | 'paymentMethod' | 'party' | 'open' | 'productId' | 'provider'>>;

const numText = (n: number | null | undefined) => (n == null ? '' : String(n));

// One task owns the whole screen: amount, what for, when, how paid.
export default function Entry() {
  const { kind: kindParam, id } = useParams();
  const location = useLocation();
  const draft = (location.state as { draft?: Draft } | null)?.draft;
  const navigate = useNavigate();
  const { t, locale } = useI18n();
  const say = useVoiceHelp();
  const { farm } = useSession();
  const [existing, setExisting] = useState<Tx | null>(null);
  const [kind, setKind] = useState<Kind>(draft?.kind ?? (kindParam === 'expense' ? 'expense' : 'income'));
  const [amount, setAmount] = useState(numText(draft?.amount));
  const [category, setCategory] = useState(draft?.category ?? '');
  const [activity, setActivity] = useState(draft?.activity ?? '');
  const [day, setDay] = useState(draft?.occurredOn ?? today());
  const [note, setNote] = useState(draft?.note ?? '');
  const [showQty, setShowQty] = useState(draft?.quantity != null);
  const [quantity, setQuantity] = useState(numText(draft?.quantity));
  const [unit, setUnit] = useState(draft?.unit || 'bag');
  const [unitPrice, setUnitPrice] = useState(numText(draft?.unitPrice));
  const [payment, setPayment] = useState<PaymentMethod | 'unpaid'>(draft?.open ? 'unpaid' : draft?.paymentMethod ?? 'cash');
  const [party, setParty] = useState(draft?.party ?? '');
  const [productId, setProductId] = useState(draft?.productId ?? '');
  const [provider, setProvider] = useState(draft?.provider ?? '');
  // Payment in several times (credit only).
  const [instCount, setInstCount] = useState(1);
  const [instEvery, setInstEvery] = useState<'week' | 'month' | 'harvest'>('month');
  const [harvestDate, setHarvestDate] = useState('');
  const [firstNow, setFirstNow] = useState(false);
  const [keptInstallments, setKeptInstallments] = useState<Installment[]>([]);
  const { user } = useSession();
  const providers = useMemo(() => providersFor(user?.country), [user]);
  const stock = useStock(farm?.id);
  const product = stock?.find((p) => p.id === productId);
  const [error, setError] = useState<{ field: 'amount' | 'party' | 'qty'; msg: string } | null>(null);
  const amountRef = useRef<HTMLInputElement>(null);
  const partyRef = useRef<HTMLInputElement>(null);
  const cur = farm?.currency ?? 'XOF';
  const decimals = currencyDecimals(cur);

  // Editing: load the entry. Adding: preselect what this farmer uses most.
  useEffect(() => {
    if (id) {
      db.txs.get(id).then((tx) => {
        if (!tx || tx.deleted) return navigate('/', { replace: true });
        setExisting(tx);
        setKind(tx.kind);
        setAmount(String(tx.amount));
        setCategory(tx.category);
        setActivity(tx.activity);
        setDay(tx.occurredOn);
        setNote(tx.note);
        setShowQty(tx.quantity != null);
        setQuantity(numText(tx.quantity));
        setUnit(tx.unit || 'bag');
        setUnitPrice(numText(tx.unitPrice));
        setPayment(tx.open ? 'unpaid' : tx.paymentMethod);
        setParty(tx.party);
        setProductId(tx.productId);
        setProvider(tx.provider);
        setKeptInstallments(tx.installments);
      });
      return;
    }
    if (!farm || draft?.category) return;
    db.txs.where('[farmId+month]').between([farm.id, Dexie.minKey], [farm.id, Dexie.maxKey])
      .filter((tx) => tx.kind === kind && !tx.deleted).toArray().then((rows) => {
        const counts = new Map<string, number>();
        rows.forEach((r) => counts.set(r.category, (counts.get(r.category) ?? 0) + 1));
        const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
        setCategory(top ?? CATEGORIES.find((c) => c.kind === kind)!.id);
      });
  }, [id, farm, kind]); // eslint-disable-line react-hooks/exhaustive-deps

  const cats = useMemo(() => CATEGORIES.filter((c) => c.kind === kind), [kind]);
  const acts = useMemo(() => ACTIVITIES.filter((a) => farm?.activities.includes(a.id)), [farm]);
  const income = kind === 'income';
  const accent = income ? 'income' : 'expense';
  const qty = parseAmount(quantity);
  const price = parseAmount(unitPrice);
  // Quantity × unit price fills the amount.
  useEffect(() => {
    if (showQty && qty > 0 && price > 0) setAmount(String(Math.round(qty * price * 10 ** decimals) / 10 ** decimals));
  }, [qty, price, showQty, decimals]);
  const value = parseAmount(amount);
  const title = existing ? t(income ? 'entry.editIncome' : 'entry.editExpense') : t(income ? 'entry.income' : 'entry.expense');

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!farm) return;
    if (!(value > 0)) {
      setError({ field: 'amount', msg: t('entry.amountRequired') });
      say(t('entry.amountRequired'));
      amountRef.current?.focus();
      return;
    }
    if (payment === 'unpaid' && income && !party.trim()) {
      setError({ field: 'party', msg: t('entry.partyRequired') });
      say(t('entry.partyRequired'));
      partyRef.current?.focus();
      return;
    }
    // A sale from the stock cannot take more than what is there.
    if (product && income && showQty && qty > 0) {
      const available = product.onHand + (existing?.productId === product.id && existing.quantity ? existing.quantity : 0);
      if (qty > available + 1e-9) {
        const msg = t('stock.notEnough', { n: available, unit: t(`unit.${product.unit}` as TKey) });
        setError({ field: 'qty', msg });
        say(msg);
        return;
      }
    }
    const rounded = Math.round(value * 10 ** decimals) / 10 ** decimals;
    const withQty = showQty && qty > 0;
    const installments = payment !== 'unpaid' ? []
      : instEvery === 'harvest' && harvestDate ? [{ id: newId(), dueOn: harvestDate, amount: rounded, paidOn: '', method: '' }]
      : instCount > 1 ? planInstallments(rounded, instCount, instEvery === 'week' ? 7 : 0, decimals, firstNow ? today() : '')
      : keptInstallments;
    await saveTx({
      id: existing?.id ?? newId(), farmId: farm.id, kind, amount: rounded,
      category, note: note.trim(), occurredOn: day, activity,
      quantity: withQty ? qty : null, unit: withQty ? unit : '', unitPrice: withQty && price > 0 ? price : null,
      paymentMethod: payment === 'unpaid' ? 'cash' : payment, party: party.trim(),
      open: payment === 'unpaid' ? 1 : 0,
      paidOn: payment === 'unpaid' ? null : existing?.open ? today() : existing?.paidOn ?? null,
      productId: withQty ? productId : '',
      provider: payment === 'mobile_money' ? provider : '',
      installments,
    });
    const msg = navigator.onLine ? t('entry.saved') : t('entry.savedOffline');
    toast.success(msg);
    say(`${msg}. ${formatMoney(rounded, cur, locale)}`);
    if (existing) navigate(-1);
    else navigate('/', { replace: true });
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
          <h1 className={`flex-1 text-[20px] font-extrabold leading-tight ${income ? 'text-income' : 'text-expense'}`}>{title}</h1>
          <SpeakButton text={`${title}. ${t(catLabel(category || cats[0].id))}${value > 0 ? '. ' + formatMoney(value, cur, locale) : ''}`} />
          {existing && (
            <button type="button" onClick={remove} className="grid h-12 w-12 place-items-center rounded-full bg-surface text-expense shadow-card active:scale-95" aria-label={t('entry.delete')}>
              <Trash2 className="h-[22px] w-[22px]" />
            </button>
          )}
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-4 pb-6 pt-5">
        {product && (
          <div className="card flex items-center gap-3 bg-brand-soft p-3">
            <Picto name={product.picto as PictoName} size={40} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[16px] font-extrabold">{product.name}</p>
              <p className="text-[14px] text-muted">{t('stock.inStock')} : <span className="num">{product.onHand}</span> {t(`unit.${product.unit}` as TKey)}</p>
            </div>
          </div>
        )}
        <div>
          <label htmlFor="amount" className="label"><Picto name="money-bag" size={24} />{t('entry.amount')}</label>
          <div className={`flex items-baseline gap-2 rounded-2xl border-2 bg-surface px-4 py-2 shadow-card ${error?.field === 'amount' ? 'border-expense' : 'border-line focus-within:border-brand-2'}`}>
            <input
              ref={amountRef} id="amount" autoFocus={!id && !draft}
              inputMode="decimal" enterKeyHint="done" autoComplete="off"
              className={`num min-w-0 flex-1 bg-transparent text-[40px] leading-tight focus:outline-none text-${accent}`}
              placeholder="0"
              value={amount}
              onChange={(e) => { setAmount(e.target.value.replace(/[^\d\s.,]/g, '')); setError(null); }}
              aria-invalid={error?.field === 'amount'} aria-describedby={error?.field === 'amount' ? 'amount-err' : undefined}
            />
            <span className="text-[22px] font-bold text-muted">{currencySymbol(cur, locale)}</span>
          </div>
          {error?.field === 'amount' && <p id="amount-err" role="alert" className="mt-2 text-[15px] font-semibold text-expense">{error.msg}</p>}

          {showQty ? (
            <div className="card mt-3 grid grid-cols-2 gap-3 p-3">
              <div>
                <label htmlFor="qty" className="mb-1 block text-[14px] font-bold">{t('entry.quantity')}</label>
                <input id="qty" inputMode="decimal" className="field num py-2.5 text-[20px]" value={quantity} placeholder="0"
                  onChange={(e) => { setQuantity(e.target.value.replace(/[^\d\s.,]/g, '')); setError(null); }} />
              </div>
              <div>
                <label htmlFor="uprice" className="mb-1 block text-[14px] font-bold">{t('entry.unitPrice')}</label>
                <input id="uprice" inputMode="decimal" className="field num py-2.5 text-[20px]" value={unitPrice} placeholder="0"
                  onChange={(e) => setUnitPrice(e.target.value.replace(/[^\d\s.,]/g, ''))} />
              </div>
              {error?.field === 'qty' && <p role="alert" className="col-span-2 text-[15px] font-semibold text-expense">{error.msg}</p>}
              <div className="col-span-2 flex flex-wrap gap-1.5" role="group" aria-label={t('entry.quantity')}>
                {UNITS.map((u) => (
                  <button key={u} type="button" aria-pressed={unit === u} onClick={() => setUnit(u)}
                    className="chip min-h-[40px] px-3 text-[14px]">{t(`unit.${u}` as TKey)}</button>
                ))}
              </div>
            </div>
          ) : (
            <button type="button" onClick={() => setShowQty(true)} className="chip mt-3">
              <Picto name="basket" size={22} />{t('entry.addQuantity')}
            </button>
          )}
        </div>

        <fieldset>
          <legend className="label">{t('entry.category')}</legend>
          <div className="grid grid-cols-3 gap-2.5">
            {cats.map(({ id: cid, picto }) => {
              const on = category === cid;
              return (
                <button
                  key={cid} type="button" aria-pressed={on}
                  onClick={() => { setCategory(cid); say(t(catLabel(cid))); }}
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

        {acts.length > 0 && (
          <fieldset>
            <legend className="label"><Picto name="seedling" size={24} />{t('entry.activity')}</legend>
            <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
              {[{ id: '', picto: 'house' as PictoName }, ...acts].map((a) => {
                const label = a.id ? t(actLabel(a.id)) : t('entry.wholeFarm');
                return (
                  <button key={a.id || 'farm'} type="button" aria-pressed={activity === a.id}
                    onClick={() => { setActivity(a.id); say(label); }}
                    className="tile min-h-[84px] min-w-[84px] shrink-0 px-2">
                    <Picto name={a.picto} size={34} />
                    <span className="line-clamp-2">{label}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>
        )}

        <fieldset>
          <legend className="label"><Picto name="dollar-banknote" size={24} />{t('entry.payment')}</legend>
          <div className="grid grid-cols-4 gap-2">
            {PAYMENTS.map((p) => (
              <button key={p.id} type="button" aria-pressed={payment === p.id}
                onClick={() => { setPayment(p.id); setError(null); say(t(p.key)); }}
                className={`tile min-h-[88px] px-1 text-[12px] ${p.id === 'unpaid' && payment === 'unpaid' ? '!border-harvest !bg-harvest-soft' : ''}`}>
                <Picto name={p.picto} size={32} />
                <span className="leading-tight [overflow-wrap:anywhere]">{t(p.key)}</span>
              </button>
            ))}
          </div>
        </fieldset>

        {payment === 'mobile_money' && providers.length > 0 && (
          <fieldset>
            <legend className="label"><Picto name="mobile-phone" size={24} />{t('pay.which')}</legend>
            <div className="flex flex-wrap gap-2">
              {providers.map((p) => (
                <button key={p.id} type="button" className="chip" aria-pressed={provider === p.id} onClick={() => { setProvider(p.id); say(p.name); }}>{p.name}</button>
              ))}
            </div>
          </fieldset>
        )}

        {payment === 'unpaid' && (
          <fieldset className="card flex flex-col gap-3 bg-harvest-soft/60 p-3">
            <legend className="sr-only">{t('inst.title')}</legend>
            <p className="flex items-center gap-2 text-[16px] font-extrabold"><Picto name="spiral-calendar" size={24} />{t('inst.title')}</p>
            {keptInstallments.length > 0 && instCount === 1 && instEvery !== 'harvest' && (
              <p className="text-[14px] text-muted">{t('inst.plan', { n: keptInstallments.length, amount: formatMoney(keptInstallments[0].amount, cur, locale) })}</p>
            )}
            <div className="flex flex-wrap gap-1.5">
              {[1, 2, 3, 4, 6].map((n) => (
                <button key={n} type="button" className="chip min-h-[44px] px-3" aria-pressed={instEvery !== 'harvest' && instCount === n}
                  onClick={() => { setInstCount(n); if (instEvery === 'harvest') setInstEvery('month'); }}>
                  {n === 1 ? t('inst.none') : t('inst.count', { n })}
                </button>
              ))}
              <button type="button" className="chip min-h-[44px] px-3" aria-pressed={instEvery === 'harvest'} onClick={() => { setInstEvery('harvest'); setInstCount(1); }}>
                <Picto name="ear-of-corn" size={20} />{t('inst.harvest')}
              </button>
            </div>
            {instCount > 1 && instEvery !== 'harvest' && (
              <>
                <div className="flex items-center gap-2 text-[15px] font-semibold">
                  {t('inst.every')}
                  {(['week', 'month'] as const).map((e) => (
                    <button key={e} type="button" className="chip min-h-[40px] px-3" aria-pressed={instEvery === e} onClick={() => setInstEvery(e)}>{t(`inst.${e}` as TKey)}</button>
                  ))}
                </div>
                <label className="flex items-center gap-2 text-[15px]">
                  <input type="checkbox" className="h-5 w-5 accent-[rgb(var(--brand))]" checked={firstNow} onChange={(e) => setFirstNow(e.target.checked)} />
                  {t('inst.firstNow')}
                </label>
                {value > 0 && (
                  <p className="num text-[15px]">{t('inst.plan', { n: instCount, amount: formatMoney(value / instCount, cur, locale) })}</p>
                )}
              </>
            )}
            {instEvery === 'harvest' && (
              <label className="flex flex-col gap-1 text-[15px] font-semibold">
                {t('inst.harvestDate')}
                <input type="date" min={today()} className="field" value={harvestDate} onChange={(e) => setHarvestDate(e.target.value)} />
              </label>
            )}
          </fieldset>
        )}

        <div>
          <label htmlFor="party" className="label"><Picto name="bust-in-silhouette" size={24} />{income ? t('entry.partyIncome') : t('entry.partyExpense')}</label>
          <input ref={partyRef} id="party" className={`field ${error?.field === 'party' ? '!border-expense' : ''}`} placeholder={t('entry.partyPh')}
            value={party} onChange={(e) => { setParty(e.target.value); setError(null); }} maxLength={100} autoComplete="off" />
          {error?.field === 'party' && <p role="alert" className="mt-2 text-[15px] font-semibold text-expense">{error.msg}</p>}
        </div>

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
