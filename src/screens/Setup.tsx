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
import { useSayOnArrival, useVoiceHelp } from '@/lib/speak';
import { CATALOG, prodLabel, type ProductKind } from '@/lib/stock';
import { CatalogList } from '@/components/CatalogList';
import { findCountry, guessCountry, toE164 } from '@/lib/countries';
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
            className="grid h-12 w-12 shrink-0 place-items-center rounded-full border-2 border-line/[0.12] bg-surface transition-transform duration-150 active:scale-95">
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
  useSayOnArrival(`${text}. ${help ?? ''}`);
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

// « Skip » only while nothing is chosen: once there is something to keep,
// a second way out would only lose it.
function Footer({ onSave, onSkip, saveLabel, disabled, busy, hideSkip }: { onSave?: () => void; onSkip: () => void; saveLabel?: string; disabled?: boolean; busy?: boolean; hideSkip?: boolean }) {
  const { t } = useI18n();
  return (
    <div className="safe-bottom sticky bottom-0 mt-auto flex flex-col gap-2 bg-bg/95 pt-4 backdrop-blur">
      {onSave && (
        <button type="button" className="btn-primary min-h-[60px] text-[18px]" disabled={disabled || busy} onClick={onSave}>
          {busy ? <LoaderCircle className="h-5 w-5 animate-spin" /> : saveLabel ?? t('entry.next')}
        </button>
      )}
      {!hideSkip && <button type="button" className="btn-ghost text-[16px] text-muted" onClick={onSkip}>{t('setup.skip')}</button>}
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
  const [qty, setQty] = useState<Record<string, string>>({});
  const [custom, setCustom] = useState<Custom[]>([]);
  const [adding, setAdding] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const titles: Record<ProductKind, [TKey, TKey]> = {
    produce: ['setup.produceTitle', 'setup.produceHelp'], animal: ['setup.animalTitle', 'setup.animalHelp'], input: ['setup.inputTitle', 'setup.inputHelp'],
  };
  // A tap adds; it never removes, so a second tap aimed at the number keeps
  // what was typed. The ✕ beside the number is the only way to remove.
  const add = (key: string, name: string) => {
    if (key in qty) return;
    setQty({ ...qty, [key]: '' }); say(name);
  };
  const remove = (key: string) => { const n = { ...qty }; delete n[key]; setQty(n); };
  const bump = (k: string, d: number) => setQty({ ...qty, [k]: String(Math.max(0, (parseAmount(qty[k] || '0') || 0) + d)) });
  const stepper = (k: string, onRemove: () => void, name: string) => (
    <div className="flex shrink-0 items-center gap-1">
      <button type="button" onClick={() => bump(k, -1)} aria-label="−" className="grid h-12 w-12 place-items-center rounded-full bg-surface"><Minus className="h-5 w-5" /></button>
      <input inputMode="decimal" aria-label={t('setup.howMany')} className="num w-14 rounded-xl border-2 border-line/10 bg-surface py-2 text-center text-[18px]"
        placeholder="0" value={qty[k] ?? ''} onChange={(e) => setQty({ ...qty, [k]: e.target.value.replace(/[^\d.,]/g, '') })} />
      <button type="button" onClick={() => bump(k, 1)} aria-label="+" className="grid h-12 w-12 place-items-center rounded-full bg-surface"><Plus className="h-5 w-5" /></button>
      <button type="button" onClick={onRemove} aria-label={`${t('entry.delete')} ${name}`} className="grid h-11 w-9 place-items-center text-muted"><X className="h-5 w-5" /></button>
    </div>
  );
  const picked = CATALOG.filter((c) => c.kind === kind && c.id in qty);
  const count = picked.length + custom.length;
  async function save() {
    if (!farm) return;
    setBusy(true);
    const list = [
      ...picked.map((c) => ({ key: c.id, name: t(prodLabel(c.id)), picto: c.picto as string, activity: c.activity, unit: c.unit })),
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
      <CatalogList kind={kind} activities={farm?.activities ?? []}
        isSelected={(c) => c.id in qty}
        onTap={(c) => add(c.id, t(prodLabel(c.id)))}
        right={(c) => stepper(c.id, () => remove(c.id), t(prodLabel(c.id)))}
        onOther={(name) => setAdding(name)}
        top={(adding !== null || custom.length > 0) && (
          <div className="flex flex-col gap-3">
            {adding !== null && <OtherItem kind={kind} initial={adding} onCancel={() => setAdding(null)}
              onAdd={(c) => { setCustom([...custom, c]); setQty({ ...qty, [c.id]: '' }); setAdding(null); say(c.name); }} />}
            {custom.length > 0 && (
              <ul className="list">
                {custom.map((c) => (
                  <li key={c.id} className="flex min-h-[68px] items-center gap-3 bg-brand-soft py-2 pl-3 pr-2">
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-surface"><Picto name={c.picto} size={34} /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[17px] font-bold leading-tight">{c.name}</span>
                        <span className="block text-[14px] text-muted">{t(`unit.${c.unit}` as TKey)}</span>
                      </span>
                    </div>
                    {stepper(c.id, () => { setCustom(custom.filter((x) => x.id !== c.id)); remove(c.id); }, c.name)}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )} />
      <Footer onSave={count ? save : undefined} onSkip={onNext} busy={busy} hideSkip={count > 0} saveLabel={count ? t('setup.saveStockN', { n: count }) : t('setup.saveStock')} />
    </>
  );
}

// Anything not in the pictures: its name, how it is counted, a drawing.
function OtherItem({ kind, initial, onAdd, onCancel }: { kind: ProductKind; initial: string; onAdd: (c: Custom) => void; onCancel: () => void }) {
  const { t } = useI18n();
  const [name, setName] = useState(initial);
  const [unit, setUnit] = useState(kind === 'animal' ? 'head' : 'bag');
  const [picto, setPicto] = useState<PictoName>(OTHER_PICTOS[kind][0]);
  return (
    <div className="card flex flex-col gap-3 p-4">
      <label htmlFor="oname" className="label mb-0">{t('setup.otherName')}</label>
      <input id="oname" autoFocus className="field" placeholder={t(kind === 'animal' ? 'setup.otherAnimalPh' : kind === 'input' ? 'setup.otherInputPh' : 'setup.otherProducePh')}
        value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
      <div className="flex flex-wrap gap-2" role="group" aria-label={t('stock.unit')}>
        {UNITS.map((u) => <button key={u} type="button" className="chip px-3 text-[14px]" aria-pressed={unit === u} onClick={() => setUnit(u)}>{t(`unit.${u}` as TKey)}</button>)}
      </div>
      <div className="flex gap-2" role="group" aria-label={t('setup.otherDrawing')}>
        {OTHER_PICTOS[kind].map((p) => (
          <button key={p} type="button" aria-pressed={picto === p} onClick={() => setPicto(p)} className="tile h-16 w-16 px-0"><Picto name={p} size={36} /></button>
        ))}
      </div>
      <div className="flex gap-2">
        <button type="button" className="btn-ghost flex-1" onClick={onCancel}>{t('common.cancel')}</button>
        <button type="button" className="btn-primary flex-1" disabled={!name.trim()} onClick={() => onAdd({ id: `custom-${newId()}`, name: name.trim().charAt(0).toUpperCase() + name.trim().slice(1), unit, picto })}>
          <Plus className="h-5 w-5" />{t('setup.otherAdd')}
        </button>
      </div>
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
      startedOn: start, harvestOn: harvest || null, endedOn: null, budget: null, note: '', expectedYield: null, yieldUnit: 'bag', expectedPrice: null, budgetLines: {}, crops: [], activities: [activity],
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
      <Footer onSave={activity ? save : undefined} onSkip={onNext} hideSkip={!!activity} saveLabel={t('setup.saveSeason')} disabled={!name.trim()} />
    </>
  );
}

// 4. Who helps on the farm, in a few taps.
function Team({ onNext }: { onNext: () => void }) {
  const { t } = useI18n();
  const { farm, user } = useSession();
  type Person = { name: string; phone: string; access: boolean };
  const [people, setPeople] = useState<Person[]>([]);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [access, setAccess] = useState(false);
  const [error, setError] = useState('');
  // App access goes with the exact number the person signs in with.
  const current = (): Person | null => {
    if (!name.trim()) return null;
    let tel = phone.replace(/[^\d+ ]/g, '').trim();
    if (access) {
      if (tel.replace(/\D/g, '').length < 8) { setError(t('team.accessNeedsPhone')); return null; }
      tel = toE164(findCountry(user?.country) ?? guessCountry(), tel);
    }
    return { name: name.trim(), phone: tel.slice(0, 20), access };
  };
  function add() {
    const p = current();
    if (!p) return;
    setPeople([...people, p]);
    setName(''); setPhone(''); setAccess(false); setError('');
  }
  async function save() {
    if (!farm) return;
    let list = people;
    if (name.trim()) { const p = current(); if (!p) return; list = [...people, p]; }
    for (const p of list) await saveMember({ id: newId(), farmId: farm.id, name: p.name, phone: p.phone, role: 'worker', dailyPay: null, appAccess: p.access ? 1 : 0 });
    onNext();
  }
  return (
    <>
      <Title text={t('setup.teamTitle')} help={t('setup.teamHelp')} />
      {people.length > 0 && (
        <ul className="list mb-4">
          {people.map((p, k) => (
            <li key={k} className="flex min-h-[56px] items-center gap-3 px-4">
              <Picto name="man-farmer" size={28} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[16px] font-bold">{p.name}</span>
                {p.access && <span className="block text-[14px] text-muted">{t('team.hasApp')}</span>}
              </span>
              <button type="button" aria-label={t('entry.delete')} onClick={() => setPeople(people.filter((_, j) => j !== k))} className="grid h-11 w-11 place-items-center text-muted"><X className="h-5 w-5" /></button>
            </li>
          ))}
        </ul>
      )}
      <div className="card flex flex-col gap-3 p-4">
        <input className="field" placeholder={t('team.name')} value={name} maxLength={80} onChange={(e) => setName(e.target.value)} aria-label={t('team.name')} />
        <input className="field num" type="tel" inputMode="tel" placeholder={t('team.phone')} value={phone} onChange={(e) => { setPhone(e.target.value); setError(''); }} aria-label={t('team.phone')} />
        <button type="button" role="switch" aria-checked={access} onClick={() => { setAccess(!access); setError(''); }}
          className={`flex min-h-[64px] items-center gap-3 rounded-2xl px-3 text-left ${access ? 'bg-brand-soft ring-2 ring-inset ring-brand' : 'bg-sunken'}`}>
          <Picto name="mobile-phone" size={32} />
          <span className="min-w-0 flex-1">
            <span className="block text-[16px] font-bold">{t('team.access')} : {t(access ? 'team.accessOn' : 'team.accessOff')}</span>
            <span className="block text-[14px] text-muted">{t('team.accessHelpWorker')}</span>
          </span>
        </button>
        {error && <p role="alert" className="alert-error">{error}</p>}
        <button type="button" className="btn-quiet" disabled={!name.trim()} onClick={add}><Plus className="h-5 w-5" />{t('setup.addPerson')}</button>
      </div>
      <Footer onSave={people.length || name.trim() ? save : undefined} onSkip={onNext} hideSkip={people.length > 0} saveLabel={t('setup.saveTeam')} />
    </>
  );
}
