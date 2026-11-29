import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useI18n, type TKey } from '@/i18n';
import { ACTIVITIES, actLabel } from '@/lib/categories';
import { db, type CropProject } from '@/lib/db';
import { today } from '@/lib/dates';
import { currencySymbol, parseAmount } from '@/lib/money';
import { useSession } from '@/lib/session';
import { deleteProject, newId, saveProject } from '@/lib/sync';
import { Picto } from '@/components/Picto';
import { ScreenHeader } from '@/components/ScreenHeader';

// A new season: which production, when it starts, optional area and budget.
export default function ProjectForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, locale } = useI18n();
  const { farm } = useSession();
  const existing = useLiveQuery(() => (id ? db.projects.get(id) : undefined), [id]);
  const acts = farm?.activities?.length ? ACTIVITIES.filter((a) => farm.activities.includes(a.id)) : ACTIVITIES;
  const [activity, setActivity] = useState('');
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
    setActivity(existing.activity); setName(existing.name); setNamed(true); setStartedOn(existing.startedOn);
    setHarvestOn(existing.harvestOn ?? ''); setArea(existing.area != null ? String(existing.area) : ''); setAreaUnit(existing.areaUnit);
    setBudget(existing.budget != null ? String(existing.budget) : '');
  }, [existing]);

  function pick(a: string) {
    setActivity(a);
    setError('');
    if (!named) setName(`${t(actLabel(a))} ${new Date(startedOn + 'T12:00').getFullYear()}`);
  }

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
      expectedYield: existing?.expectedYield ?? null, yieldUnit: existing?.yieldUnit ?? 'bag', expectedPrice: existing?.expectedPrice ?? null,
    });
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
            {acts.map((a) => (
              <button key={a.id} type="button" className="tile min-h-[96px]" aria-pressed={activity === a.id} onClick={() => pick(a.id)}>
                <Picto name={a.picto} size={42} /><span className="line-clamp-2">{t(actLabel(a.id))}</span>
              </button>
            ))}
          </div>
        </fieldset>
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
        {error && <p role="alert" className="rounded-2xl bg-expense-soft p-3 text-[15px] font-medium text-expense">{error}</p>}
      </main>
      <div className="safe-bottom sticky bottom-0 bg-bg/95 backdrop-blur">
        <div className="mx-auto max-w-xl px-4 py-3"><button className="btn-primary w-full min-h-[60px] text-[18px]">{t('entry.save')}</button></div>
      </div>
    </form>
  );
}
