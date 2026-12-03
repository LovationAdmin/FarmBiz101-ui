import { useState } from 'react';
import { useOnline } from '@/lib/hooks';
import { Check, CloudOff, LogOut, Plus, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { useI18n } from '@/i18n';
import type { ServerTask } from '@/lib/api';
import { today } from '@/lib/dates';
import { initials, STAGE_PICTO, stageLabel, TASK_PRESETS } from '@/lib/projects';
import { projectPicto } from '@/lib/crops';
import { useSession } from '@/lib/session';
import { useVoiceHelp } from '@/lib/speak';
import { newId } from '@/lib/sync';
import { useWork, type WorkData } from '@/lib/work';
import { enableReminder, pushSupported, reminderHour } from '@/lib/reminder';
import { Picto, type PictoName } from '@/components/Picto';
import { SpeakButton } from '@/components/SpeakButton';

const tomorrow = () => { const d = new Date(); d.setDate(d.getDate() + 1); return d.toISOString().slice(0, 10); };

// The farm's work for a team member: my tasks to tick, and for a team
// leader every task and a way to hand them out. No money here.
export default function Work() {
  const { t, locale } = useI18n();
  const say = useVoiceHelp();
  const { work, setWork, farm, signOut } = useSession();
  const { data, error, saveTask, pending } = useWork(work!.farmId);
  const online = useOnline();
  const [all, setAll] = useState(true);
  const [adding, setAdding] = useState(false);
  const [notified, setNotified] = useState(() => !pushSupported() || reminderHour() != null || (typeof Notification !== 'undefined' && Notification.permission === 'denied'));
  const date = (d: string) => new Date(d + 'T12:00').toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' });

  // Without a farm of their own, leaving means signing out: ask first, and
  // say if ticks are still waiting for the network.
  const leave = () => {
    if (farm) { setWork(null); return; }
    if (confirm(pending ? t('farm.logoutPending', { n: pending }) : t('farm.logoutConfirm'))) void signOut();
  };
  if (error === 404) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-4 p-6 text-center">
        <Picto name="locked" size={72} />
        <p className="text-[17px] font-bold">{t('work.noAccess')}</p>
        <button type="button" className="btn-primary" onClick={() => { setWork(null); if (!farm) void signOut(); }}>{t('common.back')}</button>
      </div>
    );
  }
  const me = data?.me;
  const manager = me?.role === 'manager';
  const tasks = (data?.tasks ?? []).filter((x) => !manager || all || x.member_id === me?.id);
  const open = tasks.filter((x) => !x.done_on).sort((a, b) => (a.due_on ?? '9999').localeCompare(b.due_on ?? '9999'));
  const done = tasks.filter((x) => x.done_on);
  const project = (id: string) => data?.projects.find((p) => p.id === id);
  const person = (id: string | null) => data?.team.find((m) => m.id === id);

  function toggle(x: ServerTask) {
    saveTask({ ...x, done_on: x.done_on ? null : today() });
    if (!x.done_on) { toast.success(t('task.doneToast')); say(t('task.doneToast')); }
  }

  return (
    <div className="min-h-[100dvh] pb-10">
      <header className="safe-top">
        <div className="pagne-strip pagne-kente-ewe" aria-hidden="true" />
        <div className="mx-auto flex max-w-xl items-center gap-3 px-4 pt-4">
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-bold text-muted">{data?.farm_name ?? work!.farmName}</p>
            <h1 className="text-[26px] font-extrabold leading-tight tracking-[-0.02em]">{me ? t('work.hello', { name: me.name }) : t('work.title2')}</h1>
            {me && <p className="text-[14px] text-muted">{t(manager ? 'team.manager' : 'team.worker')}</p>}
            <p className="mt-1 inline-flex items-center gap-1.5 text-[14px] font-bold text-muted" role="status">
              {!online ? <><CloudOff className="h-4 w-4" />{t('sync.offline')}{pending ? ` · ${t('sync.pending', { n: pending })}` : ''}</>
                : pending ? <><RefreshCw className="h-4 w-4 animate-spin" />{t('sync.syncing')}</>
                : <><Check className="h-4 w-4 text-income" />{t('sync.ok')}</>}
            </p>
          </div>
          <button type="button" onClick={leave} aria-label={farm ? t('work.backToFarm') : t('farm.logout')}
            className="grid h-11 w-11 place-items-center rounded-full text-muted active:bg-sunken"><LogOut className="h-5 w-5" strokeWidth={2} /></button>
        </div>
      </header>

      <main className="mx-auto flex max-w-xl flex-col gap-6 px-4 pt-5">
        {!notified && (
          <button type="button" className="card flex min-h-[72px] items-center gap-3 px-4 text-left transition-transform duration-150 ease-out active:scale-[0.98]"
            onClick={async () => {
              const r = await enableReminder(19).catch(() => 'unavailable' as const);
              setNotified(true);
              if (r === 'ok') toast.success(t('work.notifyOn'));
              else if (r === 'denied') toast.error(t('remind.denied'));
            }}>
            <Picto name="bell" size={34} />
            <span className="min-w-0 flex-1">
              <span className="block text-[16px] font-bold">{t('work.notify')}</span>
              <span className="block text-[14px] text-muted">{t('work.notifyHelp')}</span>
            </span>
          </button>
        )}

        {manager && (
          <div className="flex items-center gap-2">
            <div role="tablist" className="grid flex-1 grid-cols-2 gap-1 rounded-full bg-surface p-1 shadow-card">
              {[true, false].map((v) => (
                <button key={String(v)} role="tab" type="button" aria-selected={all === v} onClick={() => setAll(v)}
                  className={`min-h-[44px] rounded-full text-[14px] font-bold ${all === v ? 'bg-night text-white' : 'text-muted'}`}>
                  {v ? t('work.allTasks') : t('work.myTasks')}
                </button>
              ))}
            </div>
            <button type="button" className="btn-primary min-h-[48px] px-4" onClick={() => setAdding(!adding)} aria-expanded={adding} aria-label={t('task.add')}>
              <Plus className="h-5 w-5" strokeWidth={2.5} />
            </button>
          </div>
        )}
        {adding && data && <NewTask data={data} onSave={(x) => { saveTask(x); setAdding(false); toast.success(t('task.added')); }} />}

        <section aria-labelledby="todo">
          <h2 id="todo" className="section-title mb-3">{t('work.todo')}</h2>
          {!data && <p className="text-[15px] text-muted">{t('work.loading')}</p>}
          {data && open.length === 0 && (
            <div className="flex flex-col items-center gap-3 py-6 text-center">
              <Picto name="check-mark-button" size={64} />
              <p className="text-[16px] text-muted">{t('work.nothing')}</p>
            </div>
          )}
          <ul className="flex flex-col gap-3">
            {open.map((x) => {
              const p = project(x.project_id);
              const late = !!x.due_on && x.due_on < today();
              const who = person(x.member_id);
              const said = `${x.title}. ${x.due_on ? date(x.due_on) : ''}. ${p?.name ?? ''}`;
              return (
                <li key={x.id} className={`card flex items-center gap-3 p-3 ${late ? 'ring-2 ring-inset ring-expense' : ''}`}>
                  <button type="button" onClick={() => toggle(x)} aria-label={t('task.markDone')}
                    className="grid h-14 w-14 shrink-0 place-items-center rounded-full border-[3px] border-line/20 bg-surface active:bg-brand-soft" />
                  <Picto name={(x.picto || 'memo') as PictoName} size={40} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[18px] font-extrabold leading-tight">{x.title}</span>
                    <span className="block text-[14px] text-muted">
                      {x.due_on && <span className={late ? 'font-bold text-expense' : ''}>{late ? `${t('inst.overdue')} · ` : ''}{date(x.due_on)}</span>}
                    </span>
                    <span className="flex items-center gap-1.5 text-[14px] text-muted">
                      {p && <><Picto name={projectPicto(p)} size={16} />{p.name}</>}
                      {manager && who && <span className="ml-1 grid h-6 w-6 place-items-center rounded-full bg-sky text-[10px] font-extrabold text-white">{initials(who.name)}</span>}
                    </span>
                  </span>
                  <SpeakButton text={said} />
                </li>
              );
            })}
          </ul>
        </section>

        {done.length > 0 && (
          <section aria-labelledby="done">
            <h2 id="done" className="section-title mb-3">{t('work.done')}</h2>
            <ul className="list">
              {done.map((x) => (
                <li key={x.id} className="flex min-h-[60px] items-center gap-3 px-3 py-2">
                  <button type="button" onClick={() => toggle(x)} aria-label={t('task.undo')} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand text-white">
                    <Check className="h-5 w-5" strokeWidth={3} />
                  </button>
                  <span className="min-w-0 flex-1 truncate text-[16px] font-bold text-muted line-through decoration-2">{x.title}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {!!data?.projects.length && (
          <section aria-labelledby="wprojects">
            <h2 id="wprojects" className="section-title mb-3">{t('work.projects')}</h2>
            <ul className="list">
              {data.projects.map((p) => (
                <li key={p.id} className="flex min-h-[64px] items-center gap-3 px-4 py-2">
                  <Picto name={projectPicto(p)} size={34} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[16px] font-bold">{p.name}</span>
                    <span className="flex items-center gap-1 text-[14px] text-muted"><Picto name={STAGE_PICTO[p.stage]} size={16} />{t(stageLabel(p.stage))}</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </div>
  );
}

function NewTask({ data, onSave }: { data: WorkData; onSave: (t: ServerTask) => void }) {
  const { t } = useI18n();
  const [projectId, setProjectId] = useState(data.projects[0]?.id ?? '');
  const [title, setTitle] = useState('');
  const [picto, setPicto] = useState<PictoName>('memo');
  const [dueOn, setDueOn] = useState(today());
  const [memberId, setMemberId] = useState<string | null>(null);
  if (!data.projects.length) return <p className="card p-4 text-[15px] text-muted">{t('work.noProject')}</p>;
  return (
    <div className="card flex flex-col gap-4 p-4">
      {data.projects.length > 1 && (
        <div className="flex flex-wrap gap-2" role="group" aria-label={t('proj.title')}>
          {data.projects.map((p) => <button key={p.id} type="button" className="chip" aria-pressed={projectId === p.id} onClick={() => setProjectId(p.id)}>{p.name}</button>)}
        </div>
      )}
      <div className="grid grid-cols-4 gap-2">
        {TASK_PRESETS.map((x) => (
          <button key={x.key} type="button" className="tile min-h-[80px] px-1 text-[14px]" aria-pressed={title === t(x.key)} onClick={() => { setTitle(t(x.key)); setPicto(x.picto); }}>
            <Picto name={x.picto} size={30} /><span className="line-clamp-2">{t(x.key)}</span>
          </button>
        ))}
      </div>
      <input className="field" placeholder={t('task.placeholder')} value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} aria-label={t('task.what')} />
      <div className="flex flex-wrap gap-2" role="group" aria-label={t('task.when')}>
        <button type="button" className="chip" aria-pressed={dueOn === today()} onClick={() => setDueOn(today())}>{t('entry.today')}</button>
        <button type="button" className="chip" aria-pressed={dueOn === tomorrow()} onClick={() => setDueOn(tomorrow())}>{t('task.tomorrow')}</button>
        <label className="chip relative" aria-pressed={dueOn !== today() && dueOn !== tomorrow()}>
          {t('entry.otherDay')}<input type="date" value={dueOn} onChange={(e) => setDueOn(e.target.value)} className="absolute inset-0 opacity-0" aria-label={t('entry.otherDay')} />
        </label>
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label={t('task.who')}>
        <button type="button" className="chip" aria-pressed={memberId === null} onClick={() => setMemberId(null)}>{t('task.nobody')}</button>
        {data.team.map((m) => <button key={m.id} type="button" className="chip" aria-pressed={memberId === m.id} onClick={() => setMemberId(m.id)}>{m.name}</button>)}
      </div>
      <button type="button" className="btn-primary" disabled={!title.trim() || !projectId}
        onClick={() => onSave({ id: newId(), project_id: projectId, title: title.trim(), picto, due_on: dueOn, member_id: memberId, done_on: null, updated_at: new Date().toISOString() })}>
        {t('task.add')}
      </button>
    </div>
  );
}
