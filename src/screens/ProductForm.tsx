import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { useI18n, type TKey } from '@/i18n';
import { db } from '@/lib/db';
import { today } from '@/lib/dates';
import { parseAmount } from '@/lib/money';
import { useSession } from '@/lib/session';
import { useVoiceHelp } from '@/lib/speak';
import { catalogItem, prodLabel, type ProductKind } from '@/lib/stock';
import { CatalogList } from '@/components/CatalogList';
import { newId, saveMove, saveProduct } from '@/lib/sync';
import { Picto, type PictoName } from '@/components/Picto';
import { UNITS } from './Entry';

// Add or edit a stock product: first the picture, then a few figures.
export default function ProductForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useI18n();
  const say = useVoiceHelp();
  const { farm } = useSession();
  const [picto, setPicto] = useState('');
  const [name, setName] = useState('');
  const [kind, setKind] = useState<ProductKind>('produce');
  const [activity, setActivity] = useState('');
  const [unit, setUnit] = useState('bag');
  const [price, setPrice] = useState('');
  const [startQty, setStartQty] = useState('');
  const [low, setLow] = useState('');
  const [forSale, setForSale] = useState(false);
  const [createdAt, setCreatedAt] = useState<number | undefined>();

  useEffect(() => {
    if (!id) return;
    db.products.get(id).then((p) => {
      if (!p) return navigate('/stock', { replace: true });
      setPicto(p.picto); setName(p.name); setKind(p.kind); setActivity(p.activity); setUnit(p.unit);
      setPrice(p.price == null ? '' : String(p.price)); setLow(p.lowStock == null ? '' : String(p.lowStock));
      setForSale(!!p.forSale); setCreatedAt(p.createdAt);
    });
  }, [id, navigate]);

  function pick(id: string) {
    const c = catalogItem(id)!;
    setPicto(c.picto);
    setName(t(prodLabel(id)));
    setKind(c.kind);
    setActivity(c.activity);
    setUnit(c.unit);
    say(t(prodLabel(id)));
  }
  // Something not in the catalogue: a general drawing, the name typed by the farmer.
  function other(k: ProductKind, typed: string) {
    setPicto(k === 'animal' ? 'ox' : k === 'input' ? 'package' : 'basket');
    setName(typed ? typed.charAt(0).toUpperCase() + typed.slice(1) : '');
    setKind(k);
    setActivity('');
    setUnit(k === 'animal' ? 'head' : 'bag');
  }
  const [pickKind, setPickKind] = useState<ProductKind>('produce');

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!farm || !picto || !name.trim()) return;
    const pid = id ?? newId();
    const num = (s: string) => { const n = parseAmount(s); return n >= 0 ? n : null; };
    await saveProduct({
      id: pid, farmId: farm.id, name: name.trim(), picto, kind, activity, unit,
      price: price ? num(price) : null, lowStock: low ? num(low) : null, forSale: forSale ? 1 : 0, createdAt,
    });
    const q = num(startQty);
    if (!id && q && q > 0) {
      await saveMove({ id: newId(), farmId: farm.id, productId: pid, type: 'count', quantity: q, occurredOn: today(), note: '' });
    }
    toast.success(t('stock.saved'));
    if (id) navigate(-1);
    else navigate(`/stock/${pid}`, { replace: true });
  }

  const header = (
    <header className="safe-top sticky top-0 z-10 bg-bg/95 backdrop-blur">
      <div className="mx-auto flex max-w-xl items-center gap-2 px-3 py-2">
        <button type="button" onClick={() => (picto && !id ? setPicto('') : navigate(-1))} className="grid h-12 w-12 shrink-0 place-items-center rounded-full border-2 border-line/[0.12] bg-surface transition-transform duration-150 active:scale-95" aria-label={t('common.back')}>
          <ArrowLeft className="h-6 w-6" />
        </button>
        <h1 className="flex-1 text-[23px] font-extrabold tracking-[-0.02em]">{picto ? name || t('stock.add') : t('stock.pick')}</h1>
      </div>
    </header>
  );

  if (!picto) {
    return (
      <div className="min-h-[100dvh] pb-10">
        {header}
        <main className="mx-auto flex max-w-xl flex-col gap-4 px-4 pt-2">
          <div role="tablist" className="grid grid-cols-3 gap-1 rounded-full bg-surface p-1 shadow-card">
            {(['produce', 'animal', 'input'] as const).map((k) => (
              <button key={k} role="tab" type="button" aria-selected={pickKind === k} onClick={() => setPickKind(k)}
                className={`min-h-[44px] truncate rounded-full px-1 text-[14px] font-bold ${pickKind === k ? 'bg-night text-white' : 'text-muted'}`}>
                {t(`stock.kind.${k}` as TKey)}
              </button>
            ))}
          </div>
          <CatalogList key={pickKind} kind={pickKind} activities={farm?.activities ?? []} onTap={(c) => pick(c.id)} onOther={(typed) => other(pickKind, typed)} />
        </main>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="min-h-[100dvh] pb-10" noValidate>
      {header}
      <main className="mx-auto flex max-w-xl flex-col gap-6 px-4 pt-2">
        <div className="flex items-center gap-3">
          <span className="grid h-20 w-20 shrink-0 place-items-center rounded-3xl bg-surface shadow-card"><Picto name={picto as PictoName} size={56} /></span>
          <div className="min-w-0 flex-1">
            <label htmlFor="pname" className="label">{t('stock.name')}</label>
            <input id="pname" className="field" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} required />
          </div>
        </div>
        <fieldset>
          <legend className="label">{t('stock.unit')}</legend>
          <div className="flex flex-wrap gap-1.5">
            {UNITS.map((u) => (
              <button key={u} type="button" aria-pressed={unit === u} onClick={() => setUnit(u)} className="chip min-h-[44px] px-3 text-[15px]">{t(`unit.${u}` as TKey)}</button>
            ))}
          </div>
        </fieldset>
        {!id && (
          <div>
            <label htmlFor="startq" className="label">{t('stock.startQty')}</label>
            <input id="startq" inputMode="decimal" className="field num text-[22px]" placeholder="0" value={startQty} onChange={(e) => setStartQty(e.target.value.replace(/[^\d\s.,]/g, ''))} />
          </div>
        )}
        {kind !== 'input' && (
          <div>
            <label htmlFor="pprice" className="label">{t('stock.price')}</label>
            <input id="pprice" inputMode="decimal" className="field num text-[22px]" placeholder="0" value={price} onChange={(e) => setPrice(e.target.value.replace(/[^\d\s.,]/g, ''))} />
          </div>
        )}
        <div>
          <label htmlFor="plow" className="label">{t('stock.lowStock')}</label>
          <input id="plow" inputMode="decimal" className="field num text-[20px]" placeholder="—" value={low} onChange={(e) => setLow(e.target.value.replace(/[^\d\s.,]/g, ''))} />
        </div>
        {kind !== 'input' && (
          <fieldset>
            <legend className="label">{t('stock.forSale')}</legend>
            <div className="grid grid-cols-2 gap-2.5">
              <button type="button" className="tile min-h-[72px] text-[15px]" aria-pressed={forSale} onClick={() => setForSale(true)}><Picto name="check-mark-button" size={28} />{t('common.yes')}</button>
              <button type="button" className="tile min-h-[72px] text-[15px]" aria-pressed={!forSale} onClick={() => setForSale(false)}><Picto name="cross-mark" size={28} />{t('common.no')}</button>
            </div>
          </fieldset>
        )}
        <button className="btn-primary w-full" disabled={!name.trim()}>{t('stock.save')}</button>
      </main>
    </form>
  );
}
