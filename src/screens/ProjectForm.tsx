import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Check, ChevronDown, Search, Trash2, X } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useI18n, type TKey } from '@/i18n';
import { ACTIVITIES, actLabel } from '@/lib/categories';
import { cropAct, cropName, cropsName, projectActs } from '@/lib/crops';
import { CropPicker } from '@/components/CropPicker';
import { activityPicto } from '@/lib/projects';
import { db, type CropProject } from '@/lib/db';
import { today } from '@/lib/dates';
import { currencySymbol, parseAmount } from '@/lib/money';
import { api, type Farm } from '@/lib/api';
import { useSession } from '@/lib/session';
import { deleteProject, newId, saveProject } from '@/lib/sync';
import { Picto } from '@/components/Picto';
import { CropThumb } from '@/components/CropThumb';
import { ScreenHeader } from '@/components/ScreenHeader';

// A new season: which production, when it starts, optional area and budget.
export default function ProjectForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, locale } = useI18n();
  const { farm, setFarm } = useSession();
  const existing = useLiveQuery(() => (id ? db.projects.get(id) : undefined), [id]);
  // The farm's own productions first; the others one tap away.
  const mine = farm?.activities?.length ? ACTIVITIES.filter((a) => farm.activities.includes(a.id)) : ACTIVITIES;
  const others = ACTIVITIES.filter((a) => !mine.includes(a));
  const [more, setMore] = useState(false);
  // Several productions in one project (okra, broilers and eggs); the first is the main one.
  const [acts, setActs] = useState<string[]>([]);
  const [crops, setCrops] = useState<string[]>([]);
  const [picking, setPicking] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [named, setNamed] = useState(false);
  const [startedOn, setStartedOn] = useState(today());
  const [harvestOn, setHarvestOn] = useState('');
  const [area, setArea] = useState('');
  const [areaUnit, setAreaUnit] = useState<CropProject['areaUnit']>('ha');
  const [budget, setBudget] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!existing) return;
    const a = projectActs(existing);
    setActs(a); setCrops(existing.crops ?? []); if (others.some((o) => a.includes(o.id))) setMore(true);
    setName(existing.name); setNamed(true); setStartedOn(existing.startedOn);
    setHarvestOn(existing.harvestOn ?? ''); setArea(existing.area != null ? String(existing.area) : ''); setAreaUnit(existing.areaUnit);
    setBudget(existing.budget != null ? String(existing.budget) : '');
  }, [existing]); // eslint-disable-line react-hooks/exhaustive-deps

  const year = new Date(startedOn + 'T12:00').getFullYear();
  const autoName = (a: string[], cs: string[]) => `${cs.length ? cropsName(cs, t) : a.map((x) => t(actLabel(x))).join(' + ')} ${year}`.trim();
  const rename = (a: string[], cs: string[]) => { if (!named) setName(a.length || cs.length ? autoName(a, cs) : ''); };

  function toggleAct(a: string) {
    const nextActs = acts.includes(a) ? acts.filter((x) => x !== a) : [...acts, a];
    // Taking a production off takes its products with it.
    const nextCrops = crops.filter((c) => { const a = cropAct(c); return !a || nextActs.includes(a); });
    setActs(nextActs); setCrops(nextCrops); setError('');
    rename(nextActs, nextCrops);
  }

  function toggleCrop(c: string) {
    const next = crops.includes(c) ? crops.filter((x) => x !== c) : [...crops, c];
    setCrops(next);
    rename(acts, next);
  }

  // The products of one production, as picked in its sheet.
  function setFor(a: string, picked: string[]) {
    const next = [...crops.filter((c) => (cropAct(c) ?? acts[0]) !== a), ...picked];
    setCrops(next); setPicking(null); setError('');
    rename(acts, next);
  }
  const of = (a: string) => crops.filter((c) => (cropAct(c) ?? acts[0]) === a);

  const tile = (a: (typeof ACTIVITIES)[number]) => {
    const on = acts.includes(a.id);
    return (
      <button key={a.id} type="button" className="tile relative min-h-[96px]" aria-pressed={on} onClick={() => toggleAct(a.id)}>
        {on && <Tick />}
        <Picto name={a.picto} size={42} /><span className="line-clamp-2">{t(actLabel(a.id))}</span>
      </button>
    );
  };

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!farm) return;
    if (!acts.length && !crops.length) { setError(t('proj.pickActivity')); return; }
    if (!name.trim()) { setError(t('proj.nameRequired')); return; }
    const pid = existing?.id ?? newId();
    await saveProject({
      id: pid, farmId: farm.id, name: name.trim(), activity: acts[0] ?? '', activities: acts, stage: existing?.stage ?? 'prepare',
      area: area ? parseAmount(area) : null, areaUnit, startedOn, harvestOn: harvestOn || null, endedOn: existing?.endedOn ?? null,
      budget: budget ? parseAmount(budget) : null, note: existing?.note ?? '',
      expectedYield: existing?.expectedYield ?? null, yieldUnit: existing?.yieldUnit ?? 'bag', expectedPrice: existing?.expectedPrice ?? null, budgetLines: existing?.budgetLines ?? {}, crops,
    });
    // New productions for this farm join its list (entries, accounts…).
    const added = acts.filter((a) => farm.activities?.length && !farm.activities.includes(a));
    if (added.length) api<Farm>('PATCH', `/farms/${farm.id}`, { activities: [...farm.activities, ...added] }).then(setFarm).catch(() => {});
    navigate(`/projects/${pid}`, { replace: true });
  }

  async function remove() {
    if (!existing || !confirm(t('proj.deleteConfirm'))) return;
    await deleteProject(existing.id);
    navigate('/projects', { replace: true });
  }

  return (
    <form onSubmit={save} className="flex min-h-[100dvh] flex-col" noValidate>
      <ScreenHeader motif="kente" title={existing ? t('proj.edit') : t('proj.new')} actions={existing && (
        <button type="button" onClick={remove} className="grid h-11 w-11 place-items-center rounded-full text-expense active:bg-sunken" aria-label={t('proj.delete')}>
          <Trash2 className="h-5 w-5" strokeWidth={2} />
        </button>)} />
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-4 pb-6 pt-2">
        <fieldset>
          <legend className="text-[24px] font-extrabold tracking-[-0.02em]">{t('proj.what')}</legend>
          <p className="mb-3 mt-1 text-[14px] text-muted">{t('proj.whatHelp')}</p>
          <div className="grid grid-cols-3 gap-2.5">
            {mine.map(tile)}
            {others.length > 0 && !more && (
              <button type="button" className="tile min-h-[96px] border-2 border-dashed border-line/[0.15] bg-transparent shadow-none" aria-expanded={false} onClick={() => setMore(true)}>
                <Picto name="plus" size={36} /><span className="line-clamp-2">{t('proj.moreActs')}</span>
              </button>
            )}
          </div>
          {more && others.length > 0 && (
            <div className="sheet-up mt-4">
              <p className="mb-2 text-[14px] font-bold text-muted">{t('proj.otherActs')}</p>
              <div className="grid grid-cols-3 gap-2.5">{others.map(tile)}</div>
            </div>
          )}
          {acts.some((a) => others.some((o) => o.id === a)) && <p className="mt-2 text-[14px] text-muted">{t('proj.joinsFarm')}</p>}
        </fieldset>

        {acts.length > 0 && (
          <section aria-labelledby="pwhich" className="flex flex-col gap-3">
            <div>
              <h2 id="pwhich" className="text-[20px] font-extrabold tracking-[-0.01em]">{t('proj.which')}</h2>
              <p className="text-[14px] text-muted">{t('proj.whichHelp2')}</p>
            </div>
            {acts.map((a) => {
              const picked = of(a);
              return (
                <div key={a} className="sheet-up rounded-[22px] bg-surface p-3 shadow-card">
                  <div className="flex items-center gap-3 px-1">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] bg-harvest-soft"><Picto name={activityPicto(a)} size={30} /></span>
                    <span className="min-w-0 flex-1 truncate text-[17px] font-extrabold">{t(actLabel(a))}</span>
                    {picked.length > 0 && <span className="shrink-0 rounded-full bg-income-soft px-2.5 py-0.5 text-[13px] font-extrabold text-income">{picked.length}</span>}
                  </div>
                  {picked.length > 0 && (
                    <ul className="mt-3 flex flex-wrap gap-2">
                      {picked.map((c) => (
                        <li key={c} className="flex min-h-[44px] items-center gap-1.5 rounded-full bg-income-soft pl-1.5 pr-1 text-[15px] font-bold text-ink">
                          <CropThumb id={c} act={a} box="h-8 w-8 rounded-full" picto={24} />{cropName(c, t)}
                          <button type="button" onClick={() => toggleCrop(c)} aria-label={t('proj.removeOther', { name: cropName(c, t) })}
                            className="grid h-9 w-9 place-items-center rounded-full text-muted active:bg-white/70"><X className="h-4 w-4" strokeWidth={3} /></button>
                        </li>
                      ))}
                    </ul>
                  )}
                  <button type="button" onClick={() => setPicking(a)} aria-haspopup="dialog"
                    className="mt-3 flex min-h-[56px] w-full items-center gap-3 rounded-2xl border-2 border-line/[0.12] bg-bg px-4 text-left transition-transform duration-150 ease-out active:scale-[0.98]">
                    <Search className="h-5 w-5 shrink-0 text-muted" strokeWidth={2.5} />
                    <span className="min-w-0 flex-1 truncate text-[16px] font-semibold text-muted">{picked.length ? t('proj.addMore') : t('proj.chooseOrWrite')}</span>
                    <ChevronDown className="h-5 w-5 shrink-0 text-muted" strokeWidth={2.5} />
                  </button>
                </div>
              );
            })}
          </section>
        )}
        {picking && <CropPicker act={picking} value={of(picking)} onDone={(v) => setFor(picking, v)} onClose={() => setPicking(null)} />}

        <div>
          <label htmlFor="pname" className="label">{t('proj.name')}</label>
          <input id="pname" className="field" value={name} maxLength={80} onChange={(e) => { setName(e.target.value); setNamed(true); setError(''); }} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="pstart" className="label">{t('proj.start')}</label>
            <input id="pstart" type="date" className="field" value={startedOn} onChange={(e) => e.target.value && setStartedOn(e.target.value)} />
          </div>
          <div>
            <label htmlFor="pharvest" className="label">{t('proj.harvest')}</label>
            <input id="pharvest" type="date" min={startedOn} className="field" value={harvestOn} onChange={(e) => setHarvestOn(e.target.value)} />
          </div>
        </div>
        <div>
          <label htmlFor="parea" className="label">{t('proj.area')}</label>
          <div className="flex gap-2">
            <input id="parea" inputMode="decimal" className="field num min-w-0 flex-1" placeholder="0" value={area} onChange={(e) => setArea(e.target.value.replace(/[^\d\s.,]/g, ''))} />
            {(['ha', 'm2', 'acre'] as const).map((u) => (
              <button key={u} type="button" className="chip shrink-0 px-3" aria-pressed={areaUnit === u} onClick={() => setAreaUnit(u)}>{t(`area.${u}` as TKey)}</button>
            ))}
          </div>
        </div>
        <div>
          <label htmlFor="pbudget" className="label">{t('proj.budget')}</label>
          <div className="flex items-baseline gap-2 rounded-2xl border-2 border-line/[0.1] bg-surface px-4 focus-within:border-brand">
            <input id="pbudget" inputMode="decimal" className="num min-w-0 flex-1 bg-transparent py-3.5 text-[18px] focus:outline-none" placeholder="0" value={budget}
              onChange={(e) => setBudget(e.target.value.replace(/[^\d\s.,]/g, ''))} />
            <span className="font-medium text-muted">{currencySymbol(farm?.currency ?? 'XOF', locale)}</span>
          </div>
          <p className="mt-1.5 text-[14px] text-muted">{t('proj.budgetHelp')}</p>
        </div>
        {error && <p role="alert" className="alert-error">{error}</p>}
      </main>
      <div className="safe-bottom sticky bottom-0 bg-bg/95 backdrop-blur">
        <div className="mx-auto max-w-xl px-4 py-3"><button className="btn-primary w-full min-h-[60px] text-[18px]">{t('entry.save')}</button></div>
      </div>
    </form>
  );
}

const Tick = () => (
  <span className="pop absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-income text-white" aria-hidden="true"><Check className="h-4 w-4" strokeWidth={3.5} /></span>
);
