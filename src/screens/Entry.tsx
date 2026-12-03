import { setReceipt as setReceiptFor, shrinkPhoto, useReceiptUrl } from '@/lib/receipts';
import { Sheet } from '@/components/Sheet';
import { projectActs, projectPicto } from '@/lib/crops';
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
import { currencyDecimals, currencySymbol, formatMoney, parseAmount, typingAmount } from '@/lib/money';
import { useSession } from '@/lib/session';
import { deleteTx, newId, restoreTx, saveTx, type TxInput } from '@/lib/sync';
import { useVoiceHelp } from '@/lib/speak';
import { purchaseCategory } from '@/lib/stock';
import { ANIMALS, CROPS } from '@/lib/weather';
import { useStock } from '@/lib/hooks';
import { Picto, type PictoName } from '@/components/Picto';
import { SpeakButton } from '@/components/SpeakButton';
import { Keypad } from '@/components/Keypad';

import { UNITS } from '@/lib/units';
export { UNITS };

const PAYMENTS: { id: PaymentMethod | 'unpaid'; picto: PictoName; key: TKey }[] = [
  { id: 'cash', picto: 'dollar-banknote', key: 'pay.cash' },
  { id: 'mobile_money', picto: 'mobile-phone', key: 'pay.mobile_money' },
  { id: 'bank', picto: 'bank', key: 'pay.bank' },
  { id: 'unpaid', picto: 'hourglass-not-done', key: 'pay.unpaid' },
];

// What the voice entry and the mobile money SMS hand over to this screen.
export type Draft = Partial<Pick<TxInput, 'kind' | 'amount' | 'category' | 'note' | 'occurredOn' | 'activity' | 'quantity' | 'unit' | 'unitPrice' | 'paymentMethod' | 'party' | 'open' | 'productId' | 'projectId' | 'provider'>>;

const numText = (n: number | null | undefined) => (n == null ? '' : String(n));

// A short coin sound when an entry is saved: heard without looking at the screen.
function chime(up: boolean) {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const notes = up ? [880, 1320] : [660, 440];
    notes.forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = f;
      const at = ctx.currentTime + i * 0.12;
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(0.25, at + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.25);
      o.connect(g).connect(ctx.destination);
      o.start(at);
      o.stop(at + 0.26);
    });
    setTimeout(() => void ctx.close(), 800);
  } catch { /* no sound on this phone */ }
}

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
  const [amount, setAmount] = useState(typingAmount(numText(draft?.amount)));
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
  const [projectId, setProjectId] = useState(draft?.projectId ?? '');
  const [projectTouched, setProjectTouched] = useState(Boolean(id || draft?.projectId));
  const [projectSheet, setProjectSheet] = useState(false);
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
  const [step, setStep] = useState<1 | 2 | 3>(id ? 3 : draft?.category ? 2 : 1);
  // The entry just saved: the screen then shows « C'est noté », with Undo.
  const [saved, setSaved] = useState<{ id: string; amount: number } | null>(null);
  const [more, setMore] = useState(false);
  // A new entry starts with nothing chosen, so no tile looks already picked.
  const [picked, setPicked] = useState(Boolean(id || draft?.category));
  const partyRef = useRef<HTMLInputElement>(null);
  // The photo of the receipt: undefined = unchanged, null = removed.
  const photoRef = useRef<HTMLInputElement>(null);
  const [receipt, setReceipt] = useState<Blob | null | undefined>(undefined);
  const storedUrl = useReceiptUrl(existing ?? undefined);
  const [newUrl, setNewUrl] = useState<string | null>(null);
  useEffect(() => { if (!receipt) { setNewUrl(null); return; } const u = URL.createObjectURL(receipt); setNewUrl(u); return () => URL.revokeObjectURL(u); }, [receipt]);
  const receiptUrl = receipt === null ? null : newUrl ?? storedUrl;
  async function pickPhoto(f: File | undefined) {
    if (!f) return;
    try { setReceipt(await shrinkPhoto(f)); } catch { toast.error(t('rcp.error')); }
  }
  const cur = farm?.currency ?? 'XOF';
  const decimals = currencyDecimals(cur);

  // Editing: load the entry. Adding: preselect what this farmer uses most.
  useEffect(() => {
    if (id) {
      db.txs.get(id).then((tx) => {
        if (!tx || tx.deleted) return navigate('/', { replace: true });
        setExisting(tx);
        setKind(tx.kind);
        setAmount(typingAmount(String(tx.amount)));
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
        setProjectId(tx.projectId ?? '');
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

  // The amounts this farmer notes most often for this category: one tap instead of typing.
  const usual = useLiveQuery(async () => {
    if (!farm || !category) return [] as number[];
    const rows = await db.txs.orderBy('createdAt').reverse()
      .filter((x) => x.farmId === farm.id && !x.deleted && x.kind === kind && x.category === category).limit(40).toArray();
    const counts = new Map<number, number>();
    rows.forEach((r) => counts.set(r.amount, (counts.get(r.amount) ?? 0) + 1));
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([a]) => a);
  }, [farm?.id, kind, category]) ?? [];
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
    const fits = (p: { activity: string; activities?: string[] }) => projectActs(p).find((x) => fit.some((a) => a.id === x));
    const seasons = projects.filter(fits);
    setActivity(fit.length === 1 ? fit[0].id : seasons.length === 1 ? fits(seasons[0])! : '');
  }, [projects, acts, category, activityTouched]);
  // The season this money belongs to: the only one under way for this production.
  useEffect(() => {
    if (projectTouched || !projects) return;
    const same = projects.filter((p) => !!activity && projectActs(p).includes(activity));
    setProjectId(same.length === 1 ? same[0].id : '');
  }, [projects, activity, projectTouched]);
  const project = projects?.find((p) => p.id === projectId);
  function pickProject(pid: string) {
    setProjectId(pid); setProjectTouched(true); setProjectSheet(false);
    const p = projects?.find((x) => x.id === pid);
    // A project of several productions keeps the one already chosen if it is one of them.
    if (p?.activity && !projectActs(p).includes(activity)) { setActivity(p.activity); setActivityTouched(true); }
    say(p ? p.name : t('entry.noProject'));
  }
  const projectChip = projects && projects.length > 0 && (
    <button type="button" onClick={() => setProjectSheet(true)} aria-haspopup="dialog"
      className="flex items-center gap-3 self-start rounded-full bg-surface py-1 pl-1 pr-4 shadow-card transition-transform duration-150 active:scale-[0.98]">
      <span className="grid h-10 w-10 place-items-center rounded-full bg-harvest-soft"><Picto name={project ? projectPicto(project) : 'seedling'} size={26} /></span>
      <span className="min-w-0 text-left">
        <span className="block text-[12px] font-bold text-muted">{t('entry.project')}</span>
        <span className="block max-w-[52vw] truncate text-[15px] font-extrabold">{project ? project.name : t('entry.noProject')}</span>
      </span>
      <span className="text-[14px] font-bold text-brand">{t('entry.change')}</span>
    </button>
  );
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
    if (step === 1) return;
    if (!amountOk()) { setStep(2); return; }
    if (!(value > 0)) {
      setError({ field: 'amount', msg: t('entry.amountRequired') });
      say(t('entry.amountRequired'));
      return;
    }
    if (payment === 'unpaid' && income && !party.trim()) {
      setError({ field: 'party', msg: t('entry.partyRequired') });
      say(t('entry.partyRequired'));
      setStep(3);
      setTimeout(() => partyRef.current?.focus(), 50);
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
    const txId = existing?.id ?? newId();
    await saveTx({
      id: txId, farmId: farm.id, kind, amount: rounded,
      category, note: note.trim(), occurredOn: day, activity,
      quantity: withQty ? qty : null, unit: withQty ? unit : '', unitPrice: withQty && price > 0 ? price : null,
      paymentMethod: payment === 'unpaid' ? 'cash' : payment, party: party.trim(),
      open: payment === 'unpaid' ? 1 : 0,
      paidOn: payment === 'unpaid' ? null : existing?.open ? today() : existing?.paidOn ?? null,
      productId: withQty ? productId : '',
      projectId,
      provider: payment === 'mobile_money' ? provider : '',
      installments,
    });
    if (receipt !== undefined) await setReceiptFor({ id: txId, farmId: farm.id }, receipt);
    if (existing) {
      toast.success(navigator.onLine ? t('entry.saved') : t('entry.savedOffline'));
      navigate(-1);
      return;
    }
    // Heard without reading: a sound always, the words when voice help is on.
    chime(income);
    say(t(income ? 'entry.saidIn' : 'entry.saidOut', { amount: formatMoney(rounded, cur, locale) }));
    setSaved({ id: txId, amount: rounded });
  }

  function another() {
    setSaved(null);
    setAmount(''); setQuantity(''); setUnitPrice(''); setShowQty(false); setProductId('');
    setParty(''); setNote(''); setPayment('cash'); setProvider(''); setDay(today());
    setInstCount(1); setInstEvery('month'); setHarvestDate(''); setFirstNow(false);
    setReceipt(undefined); setPicked(false); setActivityTouched(false); setProjectTouched(false); setProjectId(''); setError(null); setMore(false);
    setStep(1);
  }

  async function undo() {
    if (!saved) return;
    await deleteTx(saved.id);
    toast(t('entry.deleted'));
    navigate('/', { replace: true });
  }

  function key(k: string) {
    setError(null);
    if (k === 'del') { setAmount((a) => typingAmount(a.replace(/[\s\u00a0\u202f]/g, '').slice(0, -1))); return; }
    setAmount((a) => {
      const next = (a + k).replace(/[\s\u00a0\u202f]/g, '');
      return next.replace(/\D/g, '').length > 12 ? a : typingAmount(next);
    });
  }

  async function remove() {
    if (!existing || !confirm(t('entry.deleteConfirm'))) return;
    await deleteTx(existing.id);
    toast(t('entry.deleted'), { action: { label: t('entry.undo'), onClick: () => restoreTx(existing) } });
    navigate(-1);
  }

  const catPicto = cats.find((c) => c.id === category)?.picto ?? cats[0].picto;
  const showParty = payment === 'unpaid';

  if (saved) {
    const summary = [t(catLabel(category)), showQty && qty > 0 ? `${qty} ${t(`unit.${unit}` as TKey)}` : '', party.trim(), payment === 'unpaid' ? t('entry.notPaid') : t('entry.paid')].filter(Boolean).join(' · ');
    return (
      <main className="flex min-h-[100dvh] flex-col bg-bg">
        <div className={`pagne-strip safe-top ${income ? 'pagne-kente' : 'pagne-bogolan'}`} aria-hidden="true" />
        <div className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center px-4 pb-4 text-center">
          <div className="flex flex-1 flex-col items-center justify-center gap-3" role="status">
            <span className={`pop grid h-[136px] w-[136px] place-items-center rounded-full ${income ? 'bg-income-soft' : 'bg-expense-soft'}`}>
              <Picto name="check-mark-button" size={84} />
            </span>
            <h1 className="mt-2 text-[30px] font-extrabold">{t('entry.done')}</h1>
            <p className={`num text-[36px] leading-tight text-${accent}`}>{formatMoney(saved.amount, cur, locale, { sign: true })}</p>
            <p className="text-[16px] font-medium text-muted">{summary}</p>
            {!navigator.onLine && <p className="rounded-2xl bg-harvest-soft px-4 py-2 text-[15px] font-bold">{t('entry.savedOffline')}</p>}
          </div>
          <div className="safe-bottom flex w-full flex-col gap-3">
            <button type="button" onClick={another} autoFocus className={`btn min-h-[60px] w-full text-[18px] font-extrabold text-white ${income ? 'bg-income' : 'bg-expense'}`}>+ {t('entry.another')}</button>
            <div className="grid grid-cols-2 gap-3">
              <button type="button" onClick={undo} className="btn-quiet min-h-[56px]">↶ {t('entry.undo')}</button>
              <button type="button" onClick={() => navigate('/', { replace: true })} className="btn-quiet min-h-[56px]">{t('nav.home')}</button>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <form onSubmit={submit} className="flex min-h-[100dvh] flex-col bg-bg" noValidate>
      <header className="safe-top sticky top-0 z-10 bg-bg/95 backdrop-blur">
        <div className={`pagne-strip ${income ? 'pagne-kente' : 'pagne-bogolan'}`} aria-hidden="true" />
        <div className="mx-auto flex min-h-[60px] max-w-xl items-center gap-1 px-2">
          <button type="button" onClick={() => (step > 1 && !existing ? setStep((step - 1) as 1 | 2) : navigate(-1))}
            className="grid h-12 w-12 shrink-0 place-items-center rounded-full border-2 border-line/[0.12] bg-surface transition-transform duration-150 active:scale-95"
            aria-label={step > 1 && !existing ? t('common.back') : t('common.close')}>
            {step > 1 && !existing ? <ArrowLeft className="h-[22px] w-[22px]" strokeWidth={1.75} /> : <X className="h-[22px] w-[22px]" strokeWidth={1.75} />}
          </button>
          <div className="min-w-0 flex-1">
            <h1 className={`truncate text-[21px] font-extrabold ${income ? 'text-income' : 'text-expense'}`}>{title}</h1>
            {!existing && step < 3 && (
              <p className="flex items-center gap-1.5 text-[14px] text-faint">
                {[1, 2].map((n) => <span key={n} className={`h-2 w-6 rounded-full ${n <= step ? 'bg-marigold' : 'bg-sunken'}`} />)}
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

      <div className={`mx-auto flex w-full max-w-xl flex-1 flex-col px-4 pb-6 pt-3 ${step === 2 ? 'gap-3' : 'gap-6'}`}>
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
                    <button key={p.id} type="button" aria-pressed={productId === p.id} onClick={() => pickStock(p.id)} className="tile min-h-[92px] min-w-[96px] shrink-0 px-2 text-[14px]">
                      <Picto name={p.picto as PictoName} size={32} />
                      <span className="line-clamp-1">{p.name}</span>
                      <span className="num text-[14px] font-medium text-muted">{p.onHand} {t(`unit.${p.unit}` as TKey)}</span>
                    </button>
                  ))}
                </div>
              </fieldset>
            )}
            {projectChip}
            {projectSheet && (
              <Sheet title={t('entry.project')} onClose={() => setProjectSheet(false)}>
                <ul className="flex flex-col gap-1">
                  {[...(projects ?? []), null].map((p) => (
                    <li key={p?.id ?? 'none'}>
                      <button type="button" aria-pressed={(p?.id ?? '') === projectId} onClick={() => pickProject(p?.id ?? '')}
                        className={`flex h-16 w-full items-center gap-3 rounded-2xl px-3 text-left active:scale-[0.99] ${(p?.id ?? '') === projectId ? 'bg-income-soft ring-2 ring-income' : ''}`}>
                        <Picto name={p ? projectPicto(p) : 'house'} size={34} />
                        <span className="min-w-0 flex-1 truncate text-[17px] font-bold">{p ? p.name : t('entry.noProject')}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </Sheet>
            )}
            <button type="button" onClick={() => setStep(1)} className="flex items-center gap-3 self-start rounded-full py-1 pl-1 pr-4 transition-colors duration-150 active:bg-sunken">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-surface shadow-card"><Picto name={catPicto} size={30} /></span>
              <span className="text-[16px] font-bold">{t(catLabel(category || cats[0].id))}</span>
              <span className="text-[14px] font-bold text-brand">{t('entry.change')}</span>
            </button>
            <div>
              <p id="amount-label" className="sr-only">{t('entry.amount')}</p>
              <div role="status" aria-labelledby="amount-label" className={`flex flex-col items-center rounded-3xl border-[3px] bg-surface px-5 py-2 ${error?.field === 'amount' ? 'border-expense' : income ? 'border-income' : 'border-expense'}`}>
                <span className={`num max-w-full truncate text-[44px] leading-tight ${amount ? `text-${accent}` : 'text-faint'}`}>{amount || '0'}</span>
                <span className="text-[17px] font-bold text-muted">{currencySymbol(cur, locale)}</span>
              </div>
              {error?.field === 'amount' && <p id="amount-err" role="alert" className="mt-2 text-[15px] font-bold text-expense">{error.msg}</p>}
            </div>
            {usual.length > 0 && (
              <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]" role="group" aria-label={t('entry.usual')}>
                {usual.map((u) => {
                  const on = value === u;
                  return (
                    <button key={u} type="button" aria-pressed={on} className="chip num shrink-0 whitespace-nowrap"
                      onClick={() => { setAmount(typingAmount(String(u))); setShowQty(false); setError(null); say(formatMoney(u, cur, locale)); }}>
                      {formatMoney(u, cur, locale)}
                    </button>
                  );
                })}
              </div>
            )}
            <div className="grid grid-cols-2 gap-1 rounded-full bg-sunken p-1" role="group" aria-label={t('entry.payment')}>
              {([['cash', 'dollar-banknote', 'entry.paid'], ['unpaid', 'hourglass-not-done', 'entry.notPaid']] as const).map(([p, pic, k]) => {
                const on = p === 'unpaid' ? payment === 'unpaid' : payment !== 'unpaid';
                return (
                  <button key={p} type="button" aria-pressed={on}
                    onClick={() => { if (!(p === 'cash' && on)) setPayment(p); setError(null); say(t(k)); }}
                    className={`flex min-h-[52px] items-center justify-center gap-2 rounded-full px-2 text-[15px] font-bold leading-tight transition-colors duration-150 ${on ? (p === 'unpaid' ? 'bg-harvest-soft text-ink shadow-card ring-2 ring-marigold' : 'bg-surface text-ink shadow-card') : 'text-muted'}`}>
                    <Picto name={pic} size={24} />{t(k)}
                  </button>
                );
              })}
            </div>
            <Keypad onKey={key} decimals={decimals} />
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
                      onChange={(e) => setUnitPrice(typingAmount(e.target.value))} />
                  </div>
                </div>
                {error?.field === 'qty' && <p role="alert" className="text-[15px] font-bold text-expense">{error.msg}</p>}
                <div className="flex flex-wrap gap-2" role="group" aria-label={t('entry.quantity')}>
                  {UNITS.map((u) => (
                    <button key={u} type="button" aria-pressed={unit === u} onClick={() => setUnit(u)} className="chip px-3 text-[14px]">{t(`unit.${u}` as TKey)}</button>
                  ))}
                </div>
              </div>
            ) : (
              <button type="button" onClick={() => setShowQty(true)} className="chip self-start">
                <Picto name="basket" size={20} />{t('entry.addQuantity')}
              </button>
            )}
            <button type="button" onClick={() => { if (amountOk()) setStep(3); }} className="btn-ghost self-center text-[16px] text-brand">
              {t('entry.more')}
            </button>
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
                      <button key={a.id || 'farm'} type="button" aria-pressed={activity === a.id} onClick={() => { setActivity(a.id); setActivityTouched(true); say(label); }} className="tile min-h-[84px] min-w-[84px] shrink-0 px-2 text-[14px]">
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
                    className={`tile min-h-[96px] px-1 text-[14px] ${p.id === 'unpaid' && payment === 'unpaid' ? '!bg-harvest-soft !ring-marigold' : ''}`}>
                    <Picto name={p.picto} size={38} />
                    <span className="leading-tight [overflow-wrap:anywhere]">{t(p.key)}</span>
                  </button>
                ))}
              </div>
              {payment === 'mobile_money' && providers.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={t('pay.which')}>
                  {providers.map((p) => (
                    <button key={p.id} type="button" className="chip px-3 text-[14px]" aria-pressed={provider === p.id} onClick={() => { setProvider(p.id); say(p.name); }}>{p.name}</button>
                  ))}
                </div>
              )}
            </fieldset>

            <div>
              <p className="label">{t('rcp.title')}</p>
              <input ref={photoRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { void pickPhoto(e.target.files?.[0]); e.target.value = ''; }} />
              {receiptUrl ? (
                <div className="flex items-center gap-3 rounded-2xl bg-surface p-2 shadow-card">
                  <a href={receiptUrl} target="_blank" rel="noreferrer" className="shrink-0"><img src={receiptUrl} alt={t('rcp.title')} className="h-20 w-20 rounded-xl object-cover" /></a>
                  <span className="min-w-0 flex-1 text-[15px] font-bold text-income">✓ {t('rcp.kept')}</span>
                  <button type="button" onClick={() => setReceipt(null)} className="btn-ghost min-h-[48px] px-3 text-[15px] text-expense">{t('rcp.remove')}</button>
                </div>
              ) : (
                <button type="button" onClick={() => photoRef.current?.click()} className="flex min-h-[64px] w-full items-center gap-3 rounded-2xl border-2 border-dashed border-line/20 bg-surface px-4 text-left active:scale-[0.99]">
                  <Picto name="camera-with-flash" size={34} />
                  <span className="min-w-0 flex-1"><span className="block text-[16px] font-bold">{t('rcp.add')}</span><span className="block text-[13px] text-muted">{t('rcp.hint')}</span></span>
                </button>
              )}
            </div>

            {showParty && (
              <div className="flex flex-col gap-4 rounded-3xl border-2 border-marigold bg-harvest-soft p-4">
                <div>
                  <label htmlFor="party" className="label">{income ? t('entry.partyIncome') : t('entry.partyExpense')}</label>
                  <input ref={partyRef} id="party" className={`field ${error?.field === 'party' ? '!border-expense' : ''}`} placeholder={t('entry.partyPh')}
                    value={party} onChange={(e) => { setParty(e.target.value); setError(null); }} maxLength={100} autoComplete="off" />
                  {error?.field === 'party' && <p role="alert" className="mt-2 text-[15px] font-bold text-expense">{error.msg}</p>}
                </div>
                <div>
                  <p className="label">{t('inst.title')}</p>
                  <div className="flex flex-wrap gap-2">
                    {[1, 2, 3, 4, 6].map((n) => (
                      <button key={n} type="button" className="chip px-3 text-[14px]" aria-pressed={instEvery !== 'harvest' && instCount === n}
                        onClick={() => { setInstCount(n); if (instEvery === 'harvest') setInstEvery('month'); }}>
                        {n === 1 ? t('inst.none') : t('inst.count', { n })}
                      </button>
                    ))}
                    <button type="button" className="chip px-3 text-[14px]" aria-pressed={instEvery === 'harvest'} onClick={() => { setInstEvery('harvest'); setInstCount(1); }}>{t('inst.harvest')}</button>
                  </div>
                  {instCount > 1 && instEvery !== 'harvest' && (
                    <div className="mt-3 flex flex-col gap-3">
                      <div className="flex items-center gap-2 text-[15px]">
                        {t('inst.every')}
                        {(['week', 'month'] as const).map((e) => (
                          <button key={e} type="button" className="chip px-3 text-[14px]" aria-pressed={instEvery === e} onClick={() => setInstEvery(e)}>{t(`inst.${e}` as TKey)}</button>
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
              {`${t('entry.save')}${value > 0 ? ` · ${formatMoney(value, cur, locale)}` : ''}`}
            </button>
          </div>
        </div>
      )}
    </form>
  );
}
