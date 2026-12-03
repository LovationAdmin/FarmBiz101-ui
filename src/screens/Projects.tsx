import { Link } from 'react-router-dom';
import { AlertTriangle, ChevronRight } from 'lucide-react';
import { AddFab } from '@/components/AddFab';
import { useLiveQuery } from 'dexie-react-hooks';
import { useI18n } from '@/i18n';
import { actLabel } from '@/lib/categories';
import { db, type CropProject, type Task } from '@/lib/db';
import { formatMoney } from '@/lib/money';
import { activityPicto, harvestForecast, isLateTask, openTasks, STAGES, STAGE_PICTO, stageLabel, useProjectMoney } from '@/lib/projects';
import { useSession } from '@/lib/session';
import { Picto } from '@/components/Picto';

// The farm's seasons: what is growing, at which stage, what it cost, what comes next.
export default function Projects() {
  const { t } = useI18n();
  const { farm } = useSession();
  const projects = useLiveQuery(() => (farm ? db.projects.where('farmId').equals(farm.id).filter((p) => !p.deleted).toArray() : []), [farm?.id]);
  const tasks = useLiveQuery(() => (farm ? db.tasks.where('farmId').equals(farm.id).filter((x) => !x.deleted).toArray() : []), [farm?.id]) ?? [];
  const team = useLiveQuery(() => (farm ? db.team.where('farmId').equals(farm.id).filter((x) => !x.deleted).count() : 0), [farm?.id]) ?? 0;
  const sorted = [...(projects ?? [])].sort((a, b) => b.startedOn.localeCompare(a.startedOn));
  const active = sorted.filter((p) => p.stage !== 'done');
  const done = sorted.filter((p) => p.stage === 'done');
  const activeIds = new Set(active.map((p) => p.id));
  const late = tasks.filter((x) => activeIds.has(x.projectId) && isLateTask(x)).length;

  return (
    <div className="pb-[164px]">
      <AddFab to="/projects/new" label={t('common.add')} />
      <header className="safe-top">
        <div className="pagne-strip pagne-kente" aria-hidden="true" />
        <div className="mx-auto flex min-h-[60px] max-w-xl items-center justify-between gap-3 px-4 pt-2">
          <h1 className="min-w-0 truncate text-[26px] font-extrabold tracking-[-0.02em]">{t('proj.title')}</h1>
        </div>
      </header>
      <main className="mx-auto flex max-w-xl flex-col gap-6 px-4 pt-4">
        {late > 0 && (
          <p role="status" className="flex items-center gap-3 rounded-2xl bg-expense-soft p-3 text-[16px] font-bold text-expense">
            <AlertTriangle className="h-6 w-6 shrink-0" strokeWidth={2.5} aria-hidden="true" />{t('proj.lateCount', { n: late })}
          </p>
        )}
        <Link to="/team" className="card flex min-h-[64px] items-center gap-3 px-4 transition-transform duration-150 ease-out active:scale-[0.98]">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-sky/15"><Picto name="busts-in-silhouette" size={30} /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-[16px] font-bold">{t('team.title')}</span>
            <span className="block text-[14px] text-muted">{team ? t('team.count', { n: team }) : t('team.emptyShort')}</span>
          </span>
          <ChevronRight className="icon" />
        </Link>

        {projects && projects.length === 0 && (
          <div className="flex flex-col items-center gap-4 pt-6 text-center">
            <Picto name="seedling" size={80} />
            <p className="max-w-[34ch] text-[16px] leading-relaxed text-muted">{t('proj.empty')}</p>
            <Link to="/projects/new" className="btn-primary">{t('proj.new')}</Link>
          </div>
        )}
        {active.length > 0 && (
          <ul className="flex flex-col gap-3">{active.map((p) => <ProjectCard key={p.id} p={p} tasks={tasks.filter((x) => x.projectId === p.id)} />)}</ul>
        )}
        {done.length > 0 && (
          <section>
            <h2 className="section-title mb-3">{t('proj.finished')}</h2>
            <ul className="flex flex-col gap-3">{done.map((p) => <ProjectCard key={p.id} p={p} tasks={[]} />)}</ul>
          </section>
        )}
      </main>
    </div>
  );
}

function ProjectCard({ p, tasks }: { p: CropProject; tasks: Task[] }) {
  const { t, locale } = useI18n();
  const { farm } = useSession();
  const money = useProjectMoney(p);
  const cur = farm?.currency ?? 'XOF';
  const next = openTasks(tasks)[0];
  const forecast = harvestForecast(p);
  const step = STAGES.indexOf(p.stage);
  const spent = money?.expense ?? 0;
  const net = (money?.income ?? 0) - spent;
  const date = (d: string) => new Date(d + 'T12:00').toLocaleDateString(locale, { day: 'numeric', month: 'short' });
  const use = p.budget ? spent / p.budget : 0;
  const late = next ? isLateTask(next) : false;
  const days = p.harvestOn && p.stage !== 'done' ? Math.ceil((new Date(p.harvestOn + 'T12:00').getTime() - Date.now()) / 864e5) : 0;
  return (
    <li>
      <Link to={`/projects/${p.id}`} className={`card flex flex-col overflow-hidden border-2 transition-transform duration-150 ease-out active:scale-[0.99] ${late ? 'border-expense' : 'border-transparent'}`}>
        <div className="flex flex-col gap-3 p-4 pb-3">
        <div className="flex items-center gap-3">
          <span className="grid h-[68px] w-[68px] shrink-0 place-items-center rounded-[20px] bg-harvest-soft"><Picto name={activityPicto(p.activity)} size={52} /></span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[19px] font-extrabold">{p.name}</span>
            <span className="mt-1 inline-flex max-w-full items-center gap-1 rounded-full bg-sunken py-0.5 pl-1 pr-2.5 text-[14px] font-bold">
              <Picto name={STAGE_PICTO[p.stage]} size={20} /><span className="truncate">{t(stageLabel(p.stage))}{p.activity ? ` · ${t(actLabel(p.activity))}` : ''}</span>
            </span>
          </span>
          <ChevronRight className="icon" />
        </div>
        <div className="flex gap-1" aria-hidden="true">
          {STAGES.slice(0, 5).map((s, i) => <span key={s} className={`h-2 flex-1 rounded-full ${i <= step ? 'bg-brand-2' : 'bg-sunken'}`} />)}
        </div>
        <div>
          <div className="flex items-baseline justify-between gap-3 text-[14px] font-bold text-muted">
            <span>{t('proj.spent')}</span>
            <span><span className={`num text-[16px] font-extrabold ${use > 1 ? 'text-expense' : 'text-ink'}`}>{formatMoney(spent, cur, locale)}</span>{p.budget ? <span className="num"> / {formatMoney(p.budget, cur, locale)}</span> : null}</span>
          </div>
          {p.budget ? (
            <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-sunken" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(use * 100)} aria-label={t('proj.spent')}>
              <div className={`h-full rounded-full ${use > 1 ? 'bg-expense' : use > 0.8 ? 'bg-marigold' : 'bg-income'}`} style={{ width: `${Math.min(100, use * 100)}%` }} />
            </div>
          ) : null}
          {use > 1 && <p className="mt-1 text-[14px] font-extrabold text-expense">⚠ {t('proj.overShort')}</p>}
          {(money?.income ?? 0) > 0 && <p className={`num mt-1 text-right text-[14px] font-bold ${net < 0 ? 'text-expense' : 'text-income'}`}>{t('proj.result')} {formatMoney(net, cur, locale, { sign: true })}</p>}
        </div>
        {forecast?.revenue != null && p.stage !== 'done' && (
          <p className="flex items-center gap-2 text-[14px] text-muted"><Picto name="basket" size={18} />{t('harvest.short')} <span className="num text-income">≈ {formatMoney(forecast.revenue, cur, locale)}</span></p>
        )}
        </div>
        {next && (
          <div className={`flex items-center gap-3 px-4 py-3 ${late ? 'bg-expense-soft' : 'bg-sunken'}`}>
            <Picto name={(next.picto || 'memo') as never} size={34} />
            <span className="min-w-0 flex-1">
              <span className={`block text-[12px] font-extrabold uppercase tracking-wide ${late ? 'text-expense' : 'text-muted'}`}>{late ? `⚠ ${t('proj.late')}` : t('proj.next')}{next.dueOn ? ` · ${date(next.dueOn)}` : ''}</span>
              <span className="block truncate text-[16px] font-extrabold">{next.title}</span>
            </span>
            {days > 0 && (
              <span className="flex shrink-0 items-center gap-1 rounded-full bg-surface px-2.5 py-1 text-[14px] font-bold">
                <Picto name="basket" size={20} /><span className="num">{t('proj.days', { n: days })}</span>
              </span>
            )}
          </div>
        )}
      </Link>
    </li>
  );
}
