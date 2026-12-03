import { Link } from 'react-router-dom';
import { Check, ChevronRight } from 'lucide-react';
import { toast } from 'sonner';
import { useLiveQuery } from 'dexie-react-hooks';
import { useI18n } from '@/i18n';
import { db, type Task } from '@/lib/db';
import { today } from '@/lib/dates';
import { STAGE_PICTO, stageLabel } from '@/lib/projects';
import { projectPicto } from '@/lib/crops';
import { useSession } from '@/lib/session';
import { useVoiceHelp } from '@/lib/speak';
import { saveTask } from '@/lib/sync';
import { Picto, type PictoName } from '@/components/Picto';

// The farm first: what has to be done today, in every season under way.
export function FarmToday() {
  const { t, locale } = useI18n();
  const { farm } = useSession();
  const say = useVoiceHelp();
  const fid = farm?.id;
  const projects = useLiveQuery(() => (fid ? db.projects.where('farmId').equals(fid).filter((p) => !p.deleted && p.stage !== 'done').toArray() : []), [fid]);
  const tasks = useLiveQuery(() => (fid ? db.tasks.where('farmId').equals(fid).filter((x) => !x.deleted && !x.doneOn).toArray() : []), [fid]) ?? [];
  if (!projects) return null;
  const active = new Map(projects.map((p) => [p.id, p]));
  const day = today();
  const soon = new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10);
  const list = tasks
    .filter((x) => active.has(x.projectId) && x.dueOn && x.dueOn <= soon)
    .sort((a, b) => (a.dueOn ?? '').localeCompare(b.dueOn ?? ''));
  const late = list.filter((x) => x.dueOn! < day).length;
  const date = (d: string) => (d === day ? t('entry.today') : new Date(d + 'T12:00').toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short' }));

  async function done(task: Task) {
    const { createdAt: _c, dirty: _d, deleted: _x, rev: _r, ...rest } = task;
    await saveTask({ ...rest, doneOn: day });
    toast.success(t('task.doneToast')); say(t('task.doneToast'));
  }

  return (
    <section aria-labelledby="farm-today" className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between">
        <h2 id="farm-today" className="section-title">{t('home.farmToday')}</h2>
        <Link to="/projects" className="inline-flex min-h-[44px] items-center gap-0.5 text-[15px] font-bold text-brand">{t('nav.projects')}<ChevronRight className="h-4 w-4" strokeWidth={2.5} /></Link>
      </div>

      {projects.length === 0 ? (
        <Link to="/projects/new" className="card flex min-h-[76px] items-center gap-3 px-4 active:scale-[0.99]">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[18px] bg-harvest-soft"><Picto name="seedling" size={34} /></span>
          <span className="min-w-0 flex-1"><span className="block text-[17px] font-extrabold">{t('home.firstProject')}</span><span className="block text-[14px] text-muted">{t('home.firstProjectHint')}</span></span>
          <ChevronRight className="icon" />
        </Link>
      ) : (
        <>
          {late > 0 && <p role="status" className="alert-late">⚠ {t('proj.lateCount', { n: late })}</p>}
          {list.length === 0 ? (
            <p className="card flex items-center gap-3 p-4 text-[15px] font-bold text-income"><Check className="h-6 w-6" strokeWidth={3} />{t('home.nothingDue')}</p>
          ) : (
            <ul className="list">
              {list.slice(0, 4).map((x) => {
                const p = active.get(x.projectId)!;
                const isLate = x.dueOn! < day;
                return (
                  <li key={x.id} className={`flex min-h-[68px] items-center gap-3 py-2 pl-3 pr-2 ${isLate ? 'border-l-4 border-expense bg-expense-soft' : ''}`}>
                    <button type="button" onClick={() => done(x)} aria-label={`${t('task.markDone')} : ${x.title}`}
                      className={`grid h-11 w-11 shrink-0 place-items-center rounded-full border-2 bg-surface active:scale-95 ${isLate ? 'border-expense' : 'border-line/20'}`} />
                    <Picto name={(x.picto || 'memo') as PictoName} size={30} />
                    <Link to={`/projects/${p.id}`} className="min-w-0 flex-1">
                      <span className="block truncate text-[16px] font-extrabold">{x.title}</span>
                      <span className={`block truncate text-[13px] font-bold ${isLate ? 'text-expense' : 'text-muted'}`}>{isLate ? `${t('proj.late')} · ` : ''}{date(x.dueOn!)} · {p.name}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
            {projects.map((p) => (
              <Link key={p.id} to={`/projects/${p.id}`} className="flex shrink-0 items-center gap-2 rounded-2xl bg-surface py-2 pl-2 pr-3 shadow-card active:scale-[0.98]">
                <span className="grid h-10 w-10 place-items-center rounded-[14px] bg-harvest-soft"><Picto name={projectPicto(p)} size={28} /></span>
                <span>
                  <span className="block max-w-[9rem] truncate text-[14px] font-extrabold">{p.name}</span>
                  <span className="flex items-center gap-1 text-[12px] font-bold text-muted"><Picto name={STAGE_PICTO[p.stage]} size={14} />{t(stageLabel(p.stage))}</span>
                </span>
              </Link>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
