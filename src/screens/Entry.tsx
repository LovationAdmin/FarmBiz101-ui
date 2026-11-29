import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ChevronDown, Pencil, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import Dexie from 'dexie';
import { useLiveQuery } from 'dexie-react-hooks';
import { useI18n, type TKey } from '@/i18n';
import { ACTIVITIES, CATEGORIES, actLabel, catLabel, swatch, type Kind } from '@/lib/categories';
import { db, type Installment, type PaymentMethod, type Tx } from '@/lib/db';
import { providersFor } from '@/lib/payments';
import { planInstallments } from '@/lib/installments';
import { today, yesterday } from '@/lib/dates';
import { currencyDecimals, currencySymbol, formatMoney, parseAmount } from '@/lib/money';
import { useSession } from '@/lib/session';
import { deleteTx, newId, restoreTx, saveTx, type TxInput } from '@/lib/sync';
import { useVoiceHelp } from '@/lib/speak';
import { purchaseCategory } from '@/lib/stock';
import { ANIMALS, CROPS } from '@/lib/weather';
import { useStock } from '@/lib/hooks';
import { Picto, type PictoName } from '@/components/Picto';
import { SpeakButton } from '@/components/SpeakButton';

import { UNITS } from '@/lib/units';
export { UNITS };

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
  // Three steps, one question each: what for, how much, then check and save.
  const [step, setStep] = useState<1 | 2 | 3>(id ? 3 : draft?.category && draft?.amount ? 3 : draft?.category ? 2 : 1);
  const [more, setMore] = useState(false);
  // A new entry starts with nothing chosen, so no tile looks already picked.
  const [picked, setPicked] = useState(Boolean(id || draft?.category));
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
  // The production is asked in plain sight, prefilled: the only production of
  // the farm, or the only season under way. Without it, the entry would count
  // in no project.
  const projects = useLiveQuery(() => (farm ? db.projects.where('farmId').equals(farm.id).filter((p) => !p.deleted && p.stage !== 'done').toArray() : []), [farm?.id]);
  const [activityTouched, setActivityTouched] = useState(Boolean(id || draft?.activity));
  useEffect(() => {
    if (activityTouched || !projects) return;
    // Only productions that fit what the money was for: animals for an animal
    // sale or feed, crops for a harvest sale or fertilizer, any for the rest.
    const forAnimals = ['livestock_sale', 'animal_products', 'feed', 'veterinary'].includes(category);
    const forCrops = ['crop_sale', 'seeds', 'fertilizer', 'pesticide'].includes(category);
    const fit = acts.filter((a) => (forAnimals ? ANIMALS.includes(a.id) : forCrops ? CROPS.includes(a.id) : true));
    const seasons = projects.filter((p) => p.activity && fit.some((a) => a.id === p.activity));
    setActivity(fit.length === 1 ? fit[0].id : seasons.length === 1 ? seasons[0].activity : '');
  }, [projects, acts, category, activityTouched]);
  // Stock products this entry can come out of (a sale) or go into (a purchase).
  const stockChoices = useMemo(() => (stock ?? []).filter((p) => {
    if (kind === 'income') {
      if (category === 'livestock_sale') return p.kind === 'animal';
      if (category === 'crop_sale' || category === 'animal_products') return p.kind === 'produce' && p.onHand > 0;
      return false;
    }
    return p.kind === 'input' && purchaseCategory(p) === category;
  }), [stock, kind, category]);
  function pickStock(pid: string) {
    if (productId === pid) { setProductId(''); return; }
    const p = stock?.find((x) => x.id === pid);
    if (!p) return;
    setProductId(p.id);
    setUnit(p.unit);
    setShowQty(true);
    if (kind === 'income' && p.price && !unitPrice) setUnitPrice(String(p.price));
    if (p.activity) { setActivity(p.activity); setActivityTouched(true); }
    say(p.name);
  }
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

  // Checks of the amount step, shared by « Next » and « Save ».
  function amountOk() {
    if (productId && !(qty > 0)) {
      setError({ field: 'qty', msg: t('entry.qtyForStock') });
      say(t('entry.qtyForStock'));
      return false;
    }
    if (!(value > 0)) {
      setError({ field: 'amount', msg: t('entry.amountRequired') });
      say(t('entry.amountRequired'));
      amountRef.current?.focus();
      return false;
    }
    if (product && income && showQty && qty > 0) {
      const available = product.onHand + (existing?.productId === product.id && existing.quantity ? existing.quantity : 0);
      if (qty > available + 1e-9) {
        const msg = t('stock.notEnough', { n: available, unit: t(`unit.${product.unit}` as TKey) });
        setError({ field: 'qty', msg });
        say(msg);
        return false;
      }
    }
    return true;
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!farm) return;
    if (step < 3) { if (step === 2 && amountOk()) setStep(3); return; }
    if (!amountOk()) { setStep(2); return; }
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

  const catPicto = cats.find((c) => c.id === category)?.picto ?? cats[0].picto;
  const showParty = payment === 'unpaid';

  return (
    <form onSubmit={submit} className="flex min-h-[100dvh] flex-col bg-bg" noValidate>
      <header className="safe-top sticky top-0 z-10 bg-bg/95 backdrop-blur">
        <div className={`pagne-strip ${income ? 'pagne-kente' : 'pagne-bogolan'}`} aria-hidden="true" />
        <div className="mx-auto flex min-h-[60px] max-w-xl items-center gap-1 px-2">
          <button type="button" onClick={() => (step > 1 && !existing ? setStep((step - 1) as 1 | 2) : navigate(-1))}
            className="grid h-11 w-11 place-items-center rounded-full transition-colors duration-150 active:bg-sunken"
            aria-label={step > 1 && !existing ? t('common.back') : t('common.close')}>
            {step > 1 && !existing ? <ArrowLeft className="h-[22px] w-[22px]" strokeWidth={1.75} /> : <X className="h-[22px] w-[22px]" strokeWidth={1.75} />}
          </button>
          <div className="min-w-0 flex-1">
            <h1 className={`truncate text-[21px] font-extrabold ${income ? 'text-income' : 'text-expense'}`}>{title}</h1>
            {!existing && (
              <p className="flex items-center gap-1.5 text-[13px] text-faint">
                {[1, 2, 3].map((n) => <span key={n} className={`h-2 w-6 rounded-full ${n <= step ? 'bg-marigold' : 'bg-sunken'}`} />)}
                <span className="ml-1">{t('entry.step', { n: step })}</span>
              </p>
            )}
          </div>
          <SpeakButton text={`${title}. ${t(catLabel(category || cats[0].id))}${value > 0 ? '. ' + formatMoney(value, cur, locale) : ''}`} />
          {existing && (
            <button type="button" onClick={remove} className="grid h-11 w-11 place-items-center rounded-full text-expense transition-colors duration-150 active:bg-sunken" aria-label={t('entry.delete')}>
              <Trash2 className="h-5 w-5" strokeWidth={1.75} />
            </button>
          )}
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-4 pb-6 pt-4">
        {product && step > 1 && (
          <div className="flex items-center gap-3 rounded-2xl bg-brand-soft px-4 py-3">
            <Picto name={product.picto as PictoName} size={32} />
            <p className="min-w-0 flex-1 text-[15px]"><span className="font-medium">{product.name}</span> · {t('stock.inStock')} <span className="num">{product.onHand}</span> {t(`unit.${product.unit}` as TKey)}</p>
          </div>
        )}

        {step === 1 && (
          <fieldset>
            <legend className="mb-4 text-[30px] font-extrabold leading-tight tracking-[-0.02em]">{t('entry.category')}</legend>
            <div className="grid grid-cols-2 gap-3">
              {cats.map(({ id: cid, picto }, i) => (
                <button key={cid} type="button" aria-pressed={picked && category === cid} className={`swatch min-h-[136px] ${swatch(i)}`}
                  onClick={() => { setCategory(cid); setPicked(true); say(t(catLabel(cid))); setStep(2); }}>
                  <span className="disc h-[68px] w-[68px]"><Picto name={picto} size={48} /></span>
                  <span className="line-clamp-2 hyphens-auto">{t(catLabel(cid))}</span>
                </button>
              ))}
            </div>
          </fieldset>
        )}

        {step === 2 && (
          <>
            {stockChoices.length > 0 && !existing?.productId && (
              <fieldset>
                <legend className="label">{t(income ? 'entry.fromStock' : 'entry.intoStock')}</legend>
                <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
                  {stockChoices.map((p) => (
                    <button key={p.id} type="button" aria-pressed={productId === p.id} onClick={() => pickStock(p.id)} className="tile min-h-[92px] min-w-[96px] shrink-0 px-2 text-[13px]">
                      <Picto name={p.picto as PictoName} size={32} />
                      <span className="line-clamp-1">{p.name}</span>
                      <span className="num text-[12px] font-medium text-muted">{p.onHand} {t(`unit.${p.unit}` as TKey)}</span>
                    </button>
                  ))}
                </div>
              </fieldset>
            )}
            <button type="button" onClick={() => setStep(1)} className="flex items-center gap-3 self-start rounded-full py-1 pl-1 pr-4 transition-colors duration-150 active:bg-sunken">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-surface shadow-card"><Picto name={catPicto} size={34} /></span>
              <span className="text-[16px] font-bold">{t(catLabel(category || cats[0].id))}</span>
              <span className="text-[14px] font-bold text-brand">{t('entry.change')}</span>
            </button>
            <div>
              <label htmlFor="amount" className="mb-3 block text-[30px] font-extrabold tracking-[-0.02em]">{t('entry.amount')}</label>
              <div className={`flex items-baseline gap-2 rounded-3xl border-2 bg-surface px-5 py-4 transition-colors duration-150 ${error?.field === 'amount' ? 'border-expense' : 'border-line/[0.14] focus-within:border-brand'}`}>
                <input ref={amountRef} id="amount" autoFocus inputMode="decimal" enterKeyHint="next" autoComplete="off"
                  className={`num min-w-0 flex-1 bg-transparent text-[44px] leading-tight focus:outline-none text-${accent}`}
                  placeholder="0" value={amount}
                  onChange={(e) => { setAmount(e.target.value.replace(/[^\d\s.,]/g, '')); setError(null); }}
                  aria-invalid={error?.field === 'amount'} aria-describedby={error?.field === 'amount' ? 'amount-err' : undefined} />
                <span className="text-[20px] font-medium text-muted">{currencySymbol(cur, locale)}</span>
              </div>
              {error?.field === 'amount' && <p id="amount-err" role="alert" className="mt-2 text-[15px] font-medium text-expense">{error.msg}</p>}
            </div>
            {showQty ? (
              <div className="flex flex-col gap-3 rounded-2xl border border-line/[0.08] bg-surface p-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="qty" className="label">{t('entry.quantity')}</label>
                    <input id="qty" inputMode="decimal" className="field num text-[18px]" value={quantity} placeholder="0"
                      onChange={(e) => { setQuantity(e.target.value.replace(/[^\d\s.,]/g, '')); setError(null); }} />
                  </div>
                  <div>
                    <label htmlFor="uprice" className="label">{t('entry.unitPrice')}</label>
                    <input id="uprice" inputMode="decimal" className="field num text-[18px]" value={unitPrice} placeholder="0"
                      onChange={(e) => setUnitPrice(e.target.value.replace(/[^\d\s.,]/g, ''))} />
                  </div>
                </div>
                {error?.field === 'qty' && <p role="alert" className="text-[15px] font-medium text-expense">{error.msg}</p>}
                <div className="flex flex-wrap gap-2" role="group" aria-label={t('entry.quantity')}>
                  {UNITS.map((u) => (
                    <button key={u} type="button" aria-pressed={unit === u} onClick={() => setUnit(u)} className="chip min-h-[40px] px-3 text-[14px]">{t(`unit.${u}` as TKey)}</button>
                  ))}
                </div>
              </div>
            ) : (
              <button type="button" onClick={() => setShowQty(true)} className="chip self-start">
                <Picto name="basket" size={20} />{t('entry.addQuantity')}
              </button>
            )}
          </>
        )}

        {step === 3 && (
          <>
            <button type="button" onClick={() => setStep(2)} className="flex items-center gap-4 rounded-3xl bg-surface p-4 text-left shadow-card transition-colors duration-150 active:bg-sunken">
              <span className={`relative grid h-16 w-16 shrink-0 place-items-center rounded-full ${income ? 'bg-income-soft' : 'bg-expense-soft'}`}>
                <Picto name={catPicto} size={44} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[16px] font-bold text-muted">{t(catLabel(category || cats[0].id))}{showQty && qty > 0 ? ` · ${qty} ${t(`unit.${unit}` as TKey)}` : ''}</span>
                <span className={`num block truncate text-[26px] leading-tight text-${accent}`}>{formatMoney(value > 0 ? value : 0, cur, locale)}</span>
              </span>
              <Pencil className="icon shrink-0" aria-label={t('entry.change')} />
            </button>

            <fieldset>
              <legend className="label">{t('entry.date')}</legend>
              <div className="flex flex-wrap gap-2">
                <button type="button" className="chip" aria-pressed={day === today()} onClick={() => setDay(today())}>{t('entry.today')}</button>
                <button type="button" className="chip" aria-pressed={day === yesterday()} onClick={() => setDay(yesterday())}>{t('entry.yesterday')}</button>
                <label className="chip relative" aria-pressed={day !== today() && day !== yesterday()}>
                  {day !== today() && day !== yesterday() ? new Date(day + 'T12:00').toLocaleDateString(locale, { day: 'numeric', month: 'short' }) : t('entry.otherDay')}
                  <input type="date" max={today()} value={day} aria-label={t('entry.otherDay')} onChange={(e) => e.target.value && setDay(e.target.value)} className="absolute inset-0 cursor-pointer opacity-0" />
                </label>
              </div>
            </fieldset>

            {acts.length > 1 && (
              <fieldset>
                <legend className="label">{t('entry.activity')}</legend>
                <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
                  {[{ id: '', picto: 'house' as PictoName }, ...acts].map((a) => {
                    const label = a.id ? t(actLabel(a.id)) : t('entry.wholeFarm');
                    return (
                      <button key={a.id || 'farm'} type="button" aria-pressed={activity === a.id} onClick={() => { setActivity(a.id); setActivityTouched(true); say(label); }} className="tile min-h-[84px] min-w-[84px] shrink-0 px-2 text-[13px]">
                        <Picto name={a.picto} size={30} />
                        <span className="line-clamp-2">{label}</span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            )}

            <fieldset>
              <legend className="label">{t('entry.payment')}</legend>
              <div className="grid grid-cols-4 gap-2">
                {PAYMENTS.map((p) => (
                  <button key={p.id} type="button" aria-pressed={payment === p.id}
                    onClick={() => { setPayment(p.id); setError(null); say(t(p.key)); }}
                    className={`tile min-h-[96px] px-1 text-[12px] ${p.id === 'unpaid' && payment === 'unpaid' ? '!bg-harvest-soft !ring-marigold' : ''}`}>
                    <Picto name={p.picto} size={38} />
                    <span className="leading-tight [overflow-wrap:anywhere]">{t(p.key)}</span>
                  </button>
                ))}
              </div>
              {payment === 'mobile_money' && providers.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={t('pay.which')}>
                  {providers.map((p) => (
                    <button key={p.id} type="button" className="chip min-h-[40px] px-3 text-[14px]" aria-pressed={provider === p.id} onClick={() => { setProvider(p.id); say(p.name); }}>{p.name}</button>
                  ))}
                </div>
              )}
            </fieldset>

            {showParty && (
              <div className="flex flex-col gap-4 rounded-3xl border-2 border-marigold bg-harvest-soft p-4">
                <div>
                  <label htmlFor="party" className="label">{income ? t('entry.partyIncome') : t('entry.partyExpense')}</label>
                  <input ref={partyRef} id="party" className={`field ${error?.field === 'party' ? '!border-expense' : ''}`} placeholder={t('entry.partyPh')}
                    value={party} onChange={(e) => { setParty(e.target.value); setError(null); }} maxLength={100} autoComplete="off" />
                  {error?.field === 'party' && <p role="alert" className="mt-2 text-[15px] font-medium text-expense">{error.msg}</p>}
                </div>
                <div>
                  <p className="label">{t('inst.title')}</p>
                  <div className="flex flex-wrap gap-2">
                    {[1, 2, 3, 4, 6].map((n) => (
                      <button key={n} type="button" className="chip min-h-[40px] px-3 text-[14px]" aria-pressed={instEvery !== 'harvest' && instCount === n}
                        onClick={() => { setInstCount(n); if (instEvery === 'harvest') setInstEvery('month'); }}>
                        {n === 1 ? t('inst.none') : t('inst.count', { n })}
                      </button>
                    ))}
                    <button type="button" className="chip min-h-[40px] px-3 text-[14px]" aria-pressed={instEvery === 'harvest'} onClick={() => { setInstEvery('harvest'); setInstCount(1); }}>{t('inst.harvest')}</button>
                  </div>
                  {instCount > 1 && instEvery !== 'harvest' && (
                    <div className="mt-3 flex flex-col gap-3">
                      <div className="flex items-center gap-2 text-[15px]">
                        {t('inst.every')}
                        {(['week', 'month'] as const).map((e) => (
                          <button key={e} type="button" className="chip min-h-[40px] px-3 text-[14px]" aria-pressed={instEvery === e} onClick={() => setInstEvery(e)}>{t(`inst.${e}` as TKey)}</button>
                        ))}
                      </div>
                      <label className="flex items-center gap-2 text-[15px]">
                        <input type="checkbox" className="h-5 w-5 accent-[rgb(var(--brand))]" checked={firstNow} onChange={(e) => setFirstNow(e.target.checked)} />
                        {t('inst.firstNow')}
                      </label>
                      {value > 0 && <p className="num text-[15px] text-muted">{t('inst.plan', { n: instCount, amount: formatMoney(value / instCount, cur, locale) })}</p>}
                    </div>
                  )}
                  {instEvery === 'harvest' && (
                    <label className="mt-3 flex flex-col gap-1 text-[15px]">
                      {t('inst.harvestDate')}
                      <input type="date" min={today()} className="field" value={harvestDate} onChange={(e) => setHarvestDate(e.target.value)} />
                    </label>
                  )}
                  {keptInstallments.length > 0 && instCount === 1 && instEvery !== 'harvest' && (
                    <p className="mt-2 text-[14px] text-muted">{t('inst.plan', { n: keptInstallments.length, amount: formatMoney(keptInstallments[0].amount, cur, locale) })}</p>
                  )}
                </div>
              </div>
            )}

            <div>
              <button type="button" onClick={() => setMore(!more)} aria-expanded={more}
                className="flex min-h-[52px] w-full items-center justify-between rounded-2xl bg-surface px-4 text-[16px] font-bold text-ink shadow-card transition-colors duration-150 active:bg-sunken">
                {t('entry.more')}
                <ChevronDown className={`h-5 w-5 transition-transform duration-200 ease-out ${more ? 'rotate-180' : ''}`} strokeWidth={1.75} />
              </button>
              {more && (
                <div className="mt-2 flex flex-col gap-5">
                  {!showParty && (
                    <div>
                      <label htmlFor="party" className="label">{income ? t('entry.partyIncome') : t('entry.partyExpense')}</label>
                      <input id="party" className="field" placeholder={t('entry.partyPh')} value={party} onChange={(e) => setParty(e.target.value)} maxLength={100} autoComplete="off" />
                    </div>
                  )}
                  <div>
                    <label htmlFor="note" className="label">{t('entry.note')}</label>
                    <input id="note" className="field" placeholder={t('entry.notePh')} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} />
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {step > 1 && (
        <div className="safe-bottom sticky bottom-0 bg-bg/95 backdrop-blur">
          <div className="mx-auto max-w-xl px-4 py-3">
            <button className={`btn w-full min-h-[60px] text-[18px] font-extrabold text-white ${income ? 'bg-income active:bg-income/90' : 'bg-expense active:bg-expense/90'}`}>
              {step === 2 ? t('entry.next') : `${t('entry.save')}${value > 0 ? ` · ${formatMoney(value, cur, locale)}` : ''}`}
            </button>
          </div>
        </div>
      )}
    </form>
  );
}
