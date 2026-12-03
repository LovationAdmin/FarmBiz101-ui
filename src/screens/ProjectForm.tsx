import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Check, Trash2 } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useI18n, type TKey } from '@/i18n';
import { ACTIVITIES, actLabel } from '@/lib/categories';
import { cropLabel, cropsName, cropsOf } from '@/lib/crops';
import { db, type CropProject } from '@/lib/db';
import { today } from '@/lib/dates';
import { currencySymbol, parseAmount } from '@/lib/money';
import { api, type Farm } from '@/lib/api';
import { useSession } from '@/lib/session';
import { deleteProject, newId, saveProject } from '@/lib/sync';
import { Picto } from '@/components/Picto';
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
  const [activity, setActivity] = useState('');
  const [crops, setCrops] = useState<string[]>([]);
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
    setActivity(existing.activity); setCrops(existing.crops ?? []); if (others.some((a) => a.id === existing.activity)) setMore(true); setName(existing.name); setNamed(true); setStartedOn(existing.startedOn);
    setHarvestOn(existing.harvestOn ?? ''); setArea(existing.area != null ? String(existing.area) : ''); setAreaUnit(existing.areaUnit);
    setBudget(existing.budget != null ? String(existing.budget) : '');
  }, [existing]);

  const year = new Date(startedOn + 'T12:00').getFullYear();
  const autoName = (a: string, cs: string[]) => `${cs.length ? cropsName(cs, t) : t(actLabel(a))} ${year}`;

  function pick(a: string) {
    const kept = a === activity ? crops : [];
    setActivity(a); setCrops(kept);
    setError('');
    if (!named) setName(autoName(a, kept));
  }

  function toggleCrop(c: string) {
    const next = crops.includes(c) ? crops.filter((x) => x !== c) : [...crops, c];
    setCrops(next);
    if (!named) setName(autoName(activity, next));
  }
  const choices = activity ? cropsOf(activity) : [];

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!farm) return;
    if (!activity) { setError(t('proj.pickActivity')); return; }
    if (!name.trim()) { setError(t('proj.nameRequired')); return; }
    const pid = existing?.id ?? newId();
    await saveProject({
      id: pid, farmId: farm.id, name: name.trim(), activity, stage: existing?.stage ?? 'prepare',
      area: area ? parseAmount(area) : null, areaUnit, startedOn, harvestOn: harvestOn || null, endedOn: existing?.endedOn ?? null,
      budget: budget ? parseAmount(budget) : null, note: existing?.note ?? '',
      expectedYield: existing?.expectedYield ?? null, yieldUnit: existing?.yieldUnit ?? 'bag', expectedPrice: existing?.expectedPrice ?? null, budgetLines: existing?.budgetLines ?? {}, crops,
    });
    // A new production for this farm joins its list (entries, accounts…).
    if (farm.activities?.length && !farm.activities.includes(activity)) {
      api<Farm>('PATCH', `/farms/${farm.id}`, { activities: [...farm.activities, activity] }).then(setFarm).catch(() => {});
    }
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
          <legend className="mb-3 text-[24px] font-extrabold tracking-[-0.02em]">{t('proj.what')}</legend>
          <div className="grid grid-cols-3 gap-2.5">
            {mine.map((a) => (
              <button key={a.id} type="button" className="tile min-h-[96px]" aria-pressed={activity === a.id} onClick={() => pick(a.id)}>
                <Picto name={a.picto} size={42} /><span className="line-clamp-2">{t(actLabel(a.id))}</span>
              </button>
            ))}
            {others.length > 0 && !more && (
              <button type="button" className="tile min-h-[96px] border-2 border-dashed border-line/[0.15] bg-transparent shadow-none" aria-expanded={false} onClick={() => setMore(true)}>
                <Picto name="plus" size={36} /><span className="line-clamp-2">{t('proj.moreActs')}</span>
              </button>
            )}
          </div>
          {more && others.length > 0 && (
            <div className="sheet-up mt-4">
              <p className="mb-2 text-[14px] font-bold text-muted">{t('proj.otherActs')}</p>
              <div className="grid grid-cols-3 gap-2.5">
                {others.map((a) => (
                  <button key={a.id} type="button" className="tile min-h-[96px]" aria-pressed={activity === a.id} onClick={() => pick(a.id)}>
                    <Picto name={a.picto} size={42} /><span className="line-clamp-2">{t(actLabel(a.id))}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
          {more && others.some((a) => a.id === activity) && <p className="mt-2 text-[14px] text-muted">{t('proj.joinsFarm')}</p>}
        </fieldset>
        {choices.length > 1 && (
          <fieldset className="sheet-up">
            <div className="mb-1 flex items-baseline justify-between gap-3">
              <legend className="text-[20px] font-extrabold tracking-[-0.01em]">{t('proj.which')}</legend>
              {crops.length > 0 && <span className="shrink-0 rounded-full bg-income-soft px-3 py-1 text-[13px] font-extrabold text-income">{t('proj.picked', { n: crops.length })}</span>}
            </div>
            <p className="mb-3 text-[14px] text-muted">{t('proj.whichHelp')}</p>
            <div className="grid grid-cols-3 gap-2.5">
              {choices.map((c) => {
                const on = crops.includes(c.id);
                return (
                  <button key={c.id} type="button" className="tile relative min-h-[92px]" aria-pressed={on} onClick={() => toggleCrop(c.id)}>
                    {on && <span className="pop absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-income text-white" aria-hidden="true"><Check className="h-4 w-4" strokeWidth={3.5} /></span>}
                    <Picto name={c.picto} size={38} /><span className="line-clamp-2 text-[14px]">{t(cropLabel(c.id))}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>
        )}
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
