import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, LoaderCircle, Minus, Plus, X } from 'lucide-react';
import { toast } from 'sonner';
import { useI18n, type TKey } from '@/i18n';
import { api, type Farm } from '@/lib/api';
import { ACTIVITIES, actLabel } from '@/lib/categories';
import { today } from '@/lib/dates';
import { errorMessage } from '@/lib/errors';
import { useOnline } from '@/lib/hooks';
import { parseAmount } from '@/lib/money';
import { useSession } from '@/lib/session';
import { setSetup, useSetup } from '@/lib/setup';
import { useVoiceHelp } from '@/lib/speak';
import { CATALOG, prodLabel, type CatalogItem, type ProductKind } from '@/lib/stock';
import { newId, saveMember, saveMove, saveProduct, saveProject } from '@/lib/sync';
import { ANIMALS, CROPS, locateFarm } from '@/lib/weather';
import { Picto, type PictoName } from '@/components/Picto';
import { UNITS } from '@/lib/units';
import { SpeakButton } from '@/components/SpeakButton';

type Step = 'place' | 'produce' | 'animal' | 'input' | 'season' | 'team' | 'done';

// Setting the farm up after sign-up, one question per screen, each one
// skippable: where it is, what is in store, what is growing, who helps.
export default function Setup() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const { farm } = useSession();
  const state = useSetup(farm?.id);
  const acts = farm?.activities ?? [];
  const steps = useMemo<Step[]>(() => {
    const s: Step[] = ['place'];
    if (!acts.length || acts.some((a) => CROPS.includes(a) || a === 'poultry' || a === 'cattle' || a === 'bees')) s.push('produce');
    if (!acts.length || acts.some((a) => ANIMALS.includes(a) && a !== 'bees')) s.push('animal');
    s.push('input');
    if (!acts.length || acts.some((a) => CROPS.includes(a))) s.push('season');
    s.push('team', 'done');
    return s;
  }, [acts.join(',')]); // eslint-disable-line react-hooks/exhaustive-deps
  const i = Math.min(state?.step ?? 0, steps.length - 1);
  const step = steps[i];
  if (!farm) return null;

  const go = (n: number) => setSetup(farm.id, { step: Math.max(0, n), done: steps[n] === 'done' || !!state?.done });
  const next = () => go(i + 1);
  const later = () => navigate('/', { replace: true });

  return (
    <div className="flex min-h-[100dvh] flex-col">
      <header className="safe-top sticky top-0 z-10 bg-bg/95 backdrop-blur">
        <div className="pagne-strip pagne-kente" aria-hidden="true" />
        <div className="mx-auto flex min-h-[60px] max-w-xl items-center gap-2 px-2">
          <button type="button" onClick={() => (i > 0 && step !== 'done' ? go(i - 1) : later())} aria-label={i > 0 ? t('common.back') : t('common.close')}
            className="grid h-11 w-11 place-items-center rounded-full active:bg-sunken">
            {i > 0 && step !== 'done' ? <ArrowLeft className="h-6 w-6" strokeWidth={2.25} /> : <X className="h-6 w-6" strokeWidth={2.25} />}
          </button>
          <div className="flex flex-1 gap-1.5" aria-label={t('setup.progress', { n: i + 1, total: steps.length })}>
            {steps.map((s, k) => <span key={s} className={`h-2 flex-1 rounded-full ${k <= i ? 'bg-marigold' : 'bg-sunken'}`} />)}
          </div>
          {step !== 'done' && <button type="button" onClick={later} className="px-3 text-[15px] font-bold text-muted">{t('setup.later')}</button>}
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col px-4 pb-6 pt-2">
        {step === 'place' && <Place farm={farm} onNext={next} />}
        {(step === 'produce' || step === 'animal' || step === 'input') && <Inventory key={step} kind={step} onNext={next} />}
        {step === 'season' && <Season onNext={next} />}
        {step === 'team' && <Team onNext={next} />}
        {step === 'done' && (
          <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
            <Picto name="check-mark-button" size={96} />
            <h1 className="text-[28px] font-extrabold tracking-[-0.02em]">{t('setup.doneTitle')}</h1>
            <p className="max-w-[32ch] text-[16px] text-muted">{t('setup.doneHelp')}</p>
            <button type="button" className="btn-primary w-full" onClick={() => { setSetup(farm.id, { step: i, done: true }); later(); }}>{t('setup.toHome')}</button>
          </div>
        )}
      </main>
    </div>
  );
}

function Title({ text, help }: { text: string; help?: string }) {
  return (
    <div className="mb-5 flex items-start gap-2">
      <div className="min-w-0 flex-1">
        <h1 className="text-[28px] font-extrabold leading-tight tracking-[-0.02em]">{text}</h1>
        {help && <p className="mt-1.5 text-[16px] text-muted">{help}</p>}
      </div>
      <SpeakButton text={`${text}. ${help ?? ''}`} />
    </div>
  );
}

function Footer({ onSave, onSkip, saveLabel, disabled, busy }: { onSave?: () => void; onSkip: () => void; saveLabel?: string; disabled?: boolean; busy?: boolean }) {
  const { t } = useI18n();
  return (
    <div className="safe-bottom sticky bottom-0 mt-auto flex flex-col gap-2 bg-bg/95 pt-4 backdrop-blur">
      {onSave && (
        <button type="button" className="btn-primary min-h-[60px] text-[18px]" disabled={disabled || busy} onClick={onSave}>
          {busy ? <LoaderCircle className="h-5 w-5 animate-spin" /> : saveLabel ?? t('entry.next')}
        </button>
      )}
      <button type="button" className="btn-ghost text-[16px] text-muted" onClick={onSkip}>{t('setup.skip')}</button>
    </div>
  );
}

// 1. Where the farm is: a place name for people, a position for the weather.
function Place({ farm, onNext }: { farm: Farm; onNext: () => void }) {
  const { t } = useI18n();
  const { setFarm } = useSession();
  const online = useOnline();
  const [place, setPlace] = useState(farm.location ?? '');
  const [located, setLocated] = useState(farm.lat != null);
  const [busy, setBusy] = useState(false);
  async function locate() {
    setBusy(true);
    try { setFarm(await locateFarm(farm)); setLocated(true); }
    catch (e) { toast.error(t((e as Error).message === 'gps_denied' ? 'wx.gpsDenied' : 'wx.gpsFailed')); }
    finally { setBusy(false); }
  }
  async function save() {
    if (place.trim() && place.trim() !== farm.location) {
      setBusy(true);
      try { setFarm(await api<Farm>('PATCH', `/farms/${farm.id}`, { location: place.trim() })); }
      catch (e) { toast.error(errorMessage(e, t)); setBusy(false); return; }
      setBusy(false);
    }
    onNext();
  }
  return (
    <>
      <Title text={t('setup.placeTitle')} help={t('setup.placeHelp')} />
      <label htmlFor="place" className="label">{t('setup.placeName')}</label>
      <input id="place" className="field text-[18px]" placeholder={t('setup.placePh')} value={place} maxLength={120} onChange={(e) => setPlace(e.target.value)} />
      <button type="button" disabled={busy || !online} onClick={locate}
        className={`mt-4 flex min-h-[80px] items-center gap-3 rounded-3xl px-4 text-left transition-transform duration-150 active:scale-[0.98] ${located ? 'bg-brand-soft ring-[3px] ring-inset ring-brand' : 'bg-surface shadow-card'}`}>
        <Picto name="round-pushpin" size={40} />
        <span className="min-w-0 flex-1">
          <span className="block text-[17px] font-bold">{located ? t('setup.located') : t('setup.locate')}</span>
          <span className="block text-[14px] text-muted">{t('setup.locateHelp')}</span>
        </span>
      </button>
      {!online && <p className="mt-3 text-[14px] text-muted">{t('advisor.offline')}</p>}
      <Footer onSave={save} onSkip={onNext} busy={busy} />
    </>
  );
}

// 2. What is in store today, one kind of thing per screen. The farm's own
// productions come first; everything else is one tap away, and anything
// missing from the pictures can be added by name.
type Custom = { id: string; name: string; unit: string; picto: PictoName };
const OTHER_PICTOS: Record<ProductKind, PictoName[]> = {
  produce: ['sheaf-of-rice', 'basket', 'package', 'seedling'],
  animal: ['ox', 'goat', 'chicken', 'fish'],
  input: ['package', 'bucket', 'seedling', 'hammer-and-wrench'],
};

function Inventory({ kind, onNext }: { kind: ProductKind; onNext: () => void }) {
  const { t } = useI18n();
  const say = useVoiceHelp();
  const { farm } = useSession();
  const acts = farm?.activities ?? [];
  const all = CATALOG.filter((c) => c.kind === kind);
  const mine = all.filter((c) => kind === 'input' || !acts.length || !c.activity || acts.includes(c.activity));
  const [showAll, setShowAll] = useState(false);
  const items = showAll ? all : mine;
  const [qty, setQty] = useState<Record<string, string>>({});
  const [custom, setCustom] = useState<Custom[]>([]);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const picked = all.filter((c) => c.picto in qty);
  const titles: Record<ProductKind, [TKey, TKey]> = {
    produce: ['setup.produceTitle', 'setup.produceHelp'], animal: ['setup.animalTitle', 'setup.animalHelp'], input: ['setup.inputTitle', 'setup.inputHelp'],
  };
  function toggle(c: CatalogItem) {
    const n = { ...qty };
    if (c.picto in n) delete n[c.picto]; else { n[c.picto] = ''; say(t(prodLabel(c.picto))); }
    setQty(n);
  }
  const bump = (k: string, d: number) => setQty({ ...qty, [k]: String(Math.max(0, (parseAmount(qty[k] || '0') || 0) + d)) });
  const rows = [
    ...picked.map((c) => ({ key: c.picto, name: t(prodLabel(c.picto)), unit: c.unit, picto: c.picto })),
    ...custom.map((c) => ({ key: c.id, name: c.name, unit: c.unit, picto: c.picto })),
  ];
  async function save() {
    if (!farm) return;
    setBusy(true);
    const list = [
      ...picked.map((c) => ({ key: c.picto, name: t(prodLabel(c.picto)), picto: c.picto as string, activity: c.activity, unit: c.unit })),
      ...custom.map((c) => ({ key: c.id, name: c.name, picto: c.picto as string, activity: '', unit: c.unit })),
    ];
    for (const c of list) {
      const q = parseAmount(qty[c.key] || '0');
      const pid = newId();
      await saveProduct({ id: pid, farmId: farm.id, name: c.name, picto: c.picto, kind, activity: c.activity, unit: c.unit, price: null, lowStock: null, forSale: 0 });
      if (q > 0) await saveMove({ id: newId(), farmId: farm.id, productId: pid, type: 'count', quantity: q, occurredOn: today(), note: '' });
    }
    setBusy(false);
    onNext();
  }
  return (
    <>
      <Title text={t(titles[kind][0])} help={t(titles[kind][1])} />
      <div className="grid grid-cols-3 gap-2.5">
        {items.map((c) => (
          <button key={c.picto} type="button" aria-pressed={c.picto in qty} onClick={() => toggle(c)} className="tile min-h-[100px]">
            <Picto name={c.picto} size={44} /><span className="line-clamp-2">{t(prodLabel(c.picto))}</span>
          </button>
        ))}
        <button type="button" aria-expanded={adding} onClick={() => setAdding(!adding)} className="tile min-h-[100px] border-2 border-dashed border-line/20 !bg-transparent !shadow-none">
          <Plus className="h-9 w-9 text-muted" strokeWidth={2} /><span>{t('setup.other')}</span>
        </button>
      </div>
      {!showAll && mine.length < all.length && (
        <button type="button" onClick={() => setShowAll(true)} className="chip mt-3 self-start">{t('setup.showAll', { n: all.length - mine.length })}</button>
      )}
      {adding && <OtherItem kind={kind} onAdd={(c) => { setCustom([...custom, c]); setQty({ ...qty, [c.id]: '' }); setAdding(false); say(c.name); }} />}
      {rows.length > 0 && (
        <section className="mt-6 flex flex-col gap-2" aria-label={t('setup.howMany')}>
          <h2 className="section-title">{t('setup.howMany')}</h2>
          {rows.map((c) => (
            <div key={c.key} className="card flex items-center gap-3 p-3">
              <Picto name={c.picto} size={36} />
              <span className="min-w-0 flex-1">
                <span className="block text-[16px] font-bold leading-tight">{c.name}</span>
                <span className="block text-[13px] text-muted">{t(`unit.${c.unit}` as TKey)}</span>
              </span>
              <button type="button" onClick={() => bump(c.key, -1)} aria-label="−" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-sunken"><Minus className="h-5 w-5" /></button>
              <input inputMode="decimal" aria-label={t('setup.howMany')} className="num w-14 shrink-0 rounded-xl border-2 border-line/10 bg-surface py-2 text-center text-[18px]"
                placeholder="0" value={qty[c.key] ?? ''} onChange={(e) => setQty({ ...qty, [c.key]: e.target.value.replace(/[^\d.,]/g, '') })} />
              <button type="button" onClick={() => bump(c.key, 1)} aria-label="+" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-sunken"><Plus className="h-5 w-5" /></button>
            </div>
          ))}
        </section>
      )}
      <Footer onSave={rows.length ? save : undefined} onSkip={onNext} busy={busy} saveLabel={t('setup.saveStock')} />
    </>
  );
}

// Anything not in the pictures: its name, how it is counted, a drawing.
function OtherItem({ kind, onAdd }: { kind: ProductKind; onAdd: (c: Custom) => void }) {
  const { t } = useI18n();
  const [name, setName] = useState('');
  const [unit, setUnit] = useState(kind === 'animal' ? 'head' : 'bag');
  const [picto, setPicto] = useState<PictoName>(OTHER_PICTOS[kind][0]);
  return (
    <div className="card mt-3 flex flex-col gap-3 p-4">
      <label htmlFor="oname" className="label mb-0">{t('setup.otherName')}</label>
      <input id="oname" autoFocus className="field" placeholder={t(kind === 'animal' ? 'setup.otherAnimalPh' : kind === 'input' ? 'setup.otherInputPh' : 'setup.otherProducePh')}
        value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
      <div className="flex flex-wrap gap-2" role="group" aria-label={t('stock.unit')}>
        {UNITS.map((u) => <button key={u} type="button" className="chip min-h-[40px] px-3 text-[14px]" aria-pressed={unit === u} onClick={() => setUnit(u)}>{t(`unit.${u}` as TKey)}</button>)}
      </div>
      <div className="flex gap-2" role="group" aria-label={t('setup.otherDrawing')}>
        {OTHER_PICTOS[kind].map((p) => (
          <button key={p} type="button" aria-pressed={picto === p} onClick={() => setPicto(p)} className="tile h-16 w-16 px-0"><Picto name={p} size={36} /></button>
        ))}
      </div>
      <button type="button" className="btn-quiet" disabled={!name.trim()} onClick={() => onAdd({ id: `custom-${newId()}`, name: name.trim(), unit, picto })}>
        <Plus className="h-5 w-5" />{t('setup.otherAdd')}
      </button>
    </div>
  );
}

// 3. What is growing now: the season becomes a project.
function Season({ onNext }: { onNext: () => void }) {
  const { t } = useI18n();
  const { farm } = useSession();
  const crops = ACTIVITIES.filter((a) => CROPS.includes(a.id) && (!farm?.activities.length || farm.activities.includes(a.id)));
  const [activity, setActivity] = useState(crops.length === 1 ? crops[0].id : '');
  const [name, setName] = useState(crops.length === 1 ? `${t(actLabel(crops[0].id))} ${new Date().getFullYear()}` : '');
  const [named, setNamed] = useState(false);
  const first = (back: number) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - back); return d.toISOString().slice(0, 10); };
  const [start, setStart] = useState(first(0));
  const [area, setArea] = useState('');
  const [unit, setUnit] = useState<'ha' | 'm2' | 'acre'>('ha');
  const [harvest, setHarvest] = useState('');
  async function save() {
    if (!farm || !activity || !name.trim()) return;
    await saveProject({
      id: newId(), farmId: farm.id, name: name.trim(), activity, stage: 'grow', area: area ? parseAmount(area) : null, areaUnit: unit,
      startedOn: start, harvestOn: harvest || null, endedOn: null, budget: null, note: '', expectedYield: null, yieldUnit: 'bag', expectedPrice: null,
    });
    onNext();
  }
  return (
    <>
      <Title text={t('setup.seasonTitle')} help={t('setup.seasonHelp')} />
      <div className="grid grid-cols-3 gap-2.5">
        {crops.map((a) => (
          <button key={a.id} type="button" aria-pressed={activity === a.id} className="tile min-h-[96px]"
            onClick={() => { setActivity(a.id); if (!named) setName(`${t(actLabel(a.id))} ${new Date().getFullYear()}`); }}>
            <Picto name={a.picto} size={42} /><span className="line-clamp-2">{t(actLabel(a.id))}</span>
          </button>
        ))}
      </div>
      {activity && (
        <div className="mt-6 flex flex-col gap-5">
          <div>
            <label htmlFor="sname" className="label">{t('proj.name')}</label>
            <input id="sname" className="field text-[18px]" value={name} maxLength={80} onChange={(e) => { setName(e.target.value); setNamed(true); }} />
          </div>
          <fieldset>
            <legend className="label">{t('setup.since')}</legend>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="chip" aria-pressed={start === first(0)} onClick={() => setStart(first(0))}>{t('setup.thisMonth')}</button>
              <button type="button" className="chip" aria-pressed={start === first(1)} onClick={() => setStart(first(1))}>{t('setup.lastMonth')}</button>
              <button type="button" className="chip" aria-pressed={start === first(2)} onClick={() => setStart(first(2))}>{t('setup.twoMonths')}</button>
              <label className="chip relative" aria-pressed={![first(0), first(1), first(2)].includes(start)}>
                {t('entry.otherDay')}<input type="date" max={today()} value={start} onChange={(e) => e.target.value && setStart(e.target.value)} className="absolute inset-0 opacity-0" aria-label={t('entry.otherDay')} />
              </label>
            </div>
          </fieldset>
          <div>
            <label htmlFor="sarea" className="label">{t('proj.area')}</label>
            <div className="flex gap-2">
              <input id="sarea" inputMode="decimal" className="field num min-w-0 flex-1" placeholder="0" value={area} onChange={(e) => setArea(e.target.value.replace(/[^\d\s.,]/g, ''))} />
              {(['ha', 'm2', 'acre'] as const).map((u) => <button key={u} type="button" className="chip shrink-0 px-3" aria-pressed={unit === u} onClick={() => setUnit(u)}>{t(`area.${u}` as TKey)}</button>)}
            </div>
          </div>
          <div>
            <label htmlFor="sharvest" className="label">{t('proj.harvest')}</label>
            <input id="sharvest" type="date" min={start} className="field" value={harvest} onChange={(e) => setHarvest(e.target.value)} />
          </div>
        </div>
      )}
      <Footer onSave={activity ? save : undefined} onSkip={onNext} saveLabel={t('setup.saveSeason')} disabled={!name.trim()} />
    </>
  );
}

// 4. Who helps on the farm, in a few taps.
function Team({ onNext }: { onNext: () => void }) {
  const { t } = useI18n();
  const { farm } = useSession();
  const [people, setPeople] = useState<{ name: string; phone: string }[]>([]);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  function add() {
    if (!name.trim()) return;
    setPeople([...people, { name: name.trim(), phone: phone.trim() }]);
    setName(''); setPhone('');
  }
  async function save() {
    if (!farm) return;
    const list = name.trim() ? [...people, { name: name.trim(), phone: phone.trim() }] : people;
    for (const p of list) await saveMember({ id: newId(), farmId: farm.id, name: p.name, phone: p.phone.replace(/[^\d+ ]/g, '').slice(0, 20), role: 'worker', dailyPay: null, appAccess: 0 });
    onNext();
  }
  return (
    <>
      <Title text={t('setup.teamTitle')} help={t('setup.teamHelp')} />
      {people.length > 0 && (
        <ul className="list mb-4">
          {people.map((p, k) => (
            <li key={k} className="flex min-h-[56px] items-center gap-3 px-4">
              <Picto name="man-farmer" size={28} /><span className="min-w-0 flex-1 truncate text-[16px] font-bold">{p.name}</span>
              <button type="button" aria-label={t('entry.delete')} onClick={() => setPeople(people.filter((_, j) => j !== k))} className="grid h-11 w-11 place-items-center text-muted"><X className="h-5 w-5" /></button>
            </li>
          ))}
        </ul>
      )}
      <div className="card flex flex-col gap-3 p-4">
        <input className="field" placeholder={t('team.name')} value={name} maxLength={80} onChange={(e) => setName(e.target.value)} aria-label={t('team.name')} />
        <input className="field num" type="tel" inputMode="tel" placeholder={t('team.phone')} value={phone} onChange={(e) => setPhone(e.target.value)} aria-label={t('team.phone')} />
        <button type="button" className="btn-quiet" disabled={!name.trim()} onClick={add}><Plus className="h-5 w-5" />{t('setup.addPerson')}</button>
      </div>
      <Footer onSave={people.length || name.trim() ? save : undefined} onSkip={onNext} saveLabel={t('setup.saveTeam')} />
    </>
  );
}
