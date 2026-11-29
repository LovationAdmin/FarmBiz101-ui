import { Link } from 'react-router-dom';
import { ChevronRight, Plus } from 'lucide-react';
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

  return (
    <div className="pb-[96px]">
      <header className="safe-top">
        <div className="pagne-strip pagne-kente" aria-hidden="true" />
        <div className="mx-auto flex min-h-[60px] max-w-xl items-center justify-between gap-3 px-4 pt-2">
          <h1 className="min-w-0 truncate text-[26px] font-extrabold tracking-[-0.02em]">{t('proj.title')}</h1>
          <Link to="/projects/new" className="btn-primary min-h-[44px] shrink-0 whitespace-nowrap px-4 text-[15px]"><Plus className="h-5 w-5" strokeWidth={2.5} />{t('common.add')}</Link>
        </div>
      </header>
      <main className="mx-auto flex max-w-xl flex-col gap-6 px-4 pt-4">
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
  return (
    <li>
      <Link to={`/projects/${p.id}`} className="card flex flex-col gap-3 p-4 transition-transform duration-150 ease-out active:scale-[0.99]">
        <div className="flex items-center gap-3">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-brand-soft"><Picto name={activityPicto(p.activity)} size={40} /></span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[18px] font-extrabold">{p.name}</span>
            <span className="flex items-center gap-1.5 text-[14px] font-bold text-muted">
              <Picto name={STAGE_PICTO[p.stage]} size={18} />{t(stageLabel(p.stage))}{p.activity ? ` · ${t(actLabel(p.activity))}` : ''}
            </span>
          </span>
          <ChevronRight className="icon" />
        </div>
        <div className="flex gap-1" aria-hidden="true">
          {STAGES.slice(0, 5).map((s, i) => <span key={s} className={`h-1.5 flex-1 rounded-full ${i <= step ? 'bg-brand-2' : 'bg-sunken'}`} />)}
        </div>
        <div className="flex items-baseline justify-between gap-3 text-[14px]">
          <span className="text-muted">{t('proj.spent')} <span className="num text-ink">{formatMoney(spent, cur, locale)}</span>{p.budget ? <span className="text-faint"> / {formatMoney(p.budget, cur, locale)}</span> : null}</span>
          {(money?.income ?? 0) > 0 && <span className={`num ${net < 0 ? 'text-expense' : 'text-income'}`}>{formatMoney(net, cur, locale, { sign: true })}</span>}
        </div>
        {forecast?.revenue != null && p.stage !== 'done' && (
          <p className="flex items-center gap-2 text-[14px] text-muted"><Picto name="basket" size={18} />{t('harvest.short')} <span className="num text-income">≈ {formatMoney(forecast.revenue, cur, locale)}</span></p>
        )}
        {next && (
          <p className={`flex items-center gap-2 rounded-2xl px-3 py-2 text-[14px] font-bold ${isLateTask(next) ? 'bg-expense-soft text-expense' : 'bg-sunken'}`}>
            <Picto name={(next.picto || 'memo') as never} size={20} />
            <span className="min-w-0 flex-1 truncate">{next.title}</span>
            {next.dueOn && <span className="shrink-0 font-medium">{date(next.dueOn)}</span>}
          </p>
        )}
      </Link>
    </li>
  );
}
