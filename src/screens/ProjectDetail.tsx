import { ProjectBudget } from '@/components/ProjectBudget';
import { ProjectForecast } from '@/components/ProjectForecast';
import { useEffect, useState } from 'react';
import { UNITS } from '@/lib/units';
import { currencySymbol } from '@/lib/money';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Check, ChevronDown, ChevronRight, MessageCircle, Pencil, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { useLiveQuery } from 'dexie-react-hooks';
import { useI18n, type TKey } from '@/i18n';
import { actLabel } from '@/lib/categories';
import { db, type CropProject, type Member, type Task } from '@/lib/db';
import { today } from '@/lib/dates';
import { formatMoney, parseAmount } from '@/lib/money';
import { harvestForecast, lastPrice, seasonForecast, initials, isLateTask, openTasks, STAGES, STAGE_PICTO, stageLabel, TASK_PRESETS, useProjectMoney, whatsappTo } from '@/lib/projects';
import { cropName, projectActs, projectPicto } from '@/lib/crops';
import { useSession } from '@/lib/session';
import { rainOn, useForecast } from '@/lib/weather';
import { shareText } from '@/lib/share';
import { useVoiceHelp } from '@/lib/speak';
import { deleteTask, newId, saveProject, saveTask, saveTx } from '@/lib/sync';
import { Picto, type PictoName } from '@/components/Picto';
import { ScreenHeader } from '@/components/ScreenHeader';
import { SpeakButton } from '@/components/SpeakButton';
import { TxRow } from '@/components/TxRow';

const tomorrow = () => { const d = new Date(); d.setDate(d.getDate() + 1); return d.toISOString().slice(0, 10); };

// One season: its stage, its money, its tasks and who does them.
export default function ProjectDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, locale } = useI18n();
  const say = useVoiceHelp();
  const { farm } = useSession();
  const cur = farm?.currency ?? 'XOF';
  const p = useLiveQuery(() => (id ? db.projects.get(id) : undefined), [id]);
  const tasks = useLiveQuery(() => (id ? db.tasks.where('projectId').equals(id).filter((x) => !x.deleted).toArray() : []), [id]) ?? [];
  const team = useLiveQuery(() => (farm ? db.team.where('farmId').equals(farm.id).filter((x) => !x.deleted).sortBy('name') : []), [farm?.id]) ?? [];
  const money = useProjectMoney(p);
  const forecast = useForecast(farm);
  const [panel, setPanel] = useState<'task' | 'work' | null>(null);
  const [showDone, setShowDone] = useState(false);
  const [preset, setPreset] = useState<string | null>(null);
  if (!p || p.deleted) return null;

  const m = (n: number) => formatMoney(n, cur, locale);
  const date = (d: string) => new Date(d + 'T12:00').toLocaleDateString(locale, { day: 'numeric', month: 'long' });
  const daysLeft = p.harvestOn ? Math.round((Date.parse(p.harvestOn + 'T12:00') - Date.parse(today() + 'T12:00')) / 86_400_000) : null;
  const income = money?.income ?? 0, expense = money?.expense ?? 0;
  const open = openTasks(tasks);
  const done = tasks.filter((x) => x.doneOn).sort((a, b) => (b.doneOn ?? '').localeCompare(a.doneOn ?? ''));
  const memberOf = (mid: string | null) => team.find((x) => x.id === mid);

  async function setStage(stage: CropProject['stage']) {
    const { createdAt: _c, dirty: _d, deleted: _x, rev: _r, ...rest } = p!;
    await saveProject({ ...rest, stage, endedOn: stage === 'done' ? (p!.endedOn ?? today()) : null });
    say(t(stageLabel(stage)));
  }

  async function toggle(task: Task) {
    const { createdAt: _c, dirty: _d, deleted: _x, rev: _r, ...rest } = task;
    await saveTask({ ...rest, doneOn: task.doneOn ? null : today() });
    if (!task.doneOn) { toast.success(t('task.doneToast')); say(t('task.doneToast')); }
  }

  function send(task: Task) {
    const who = memberOf(task.memberId);
    const text = t('task.message', { name: who?.name ?? '', task: task.title, project: p!.name, date: task.dueOn ? date(task.dueOn) : t('entry.today').toLowerCase() });
    if (!(who && whatsappTo(who.phone, text))) shareText(text);
  }

  return (
    <div className="min-h-[100dvh] pb-10">
      <ScreenHeader motif="peul" title={p.name} back="/projects" actions={
        <Link to={`/projects/${p.id}/edit`} className="grid h-11 w-11 place-items-center rounded-full text-muted active:bg-sunken" aria-label={t('proj.edit')}>
          <Pencil className="h-5 w-5" strokeWidth={2} />
        </Link>} />
      <main className="mx-auto flex max-w-xl flex-col gap-6 px-4 pt-2">
        <section className="card flex flex-col gap-4 p-4">
          <div className="flex items-center gap-3">
            <span className="grid h-16 w-16 shrink-0 place-items-center rounded-[18px] bg-brand-soft"><Picto name={projectPicto(p)} size={46} /></span>
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-bold text-muted">{projectActs(p).map((x) => t(actLabel(x))).join(' + ')}{p.area ? ` · ${p.area.toLocaleString(locale)} ${t(`area.${p.areaUnit}` as TKey)}` : ''}</p>
              {!!p.crops?.length && <p className="line-clamp-2 text-[15px] font-bold">{p.crops.map((c) => cropName(c, t)).join(' · ')}</p>}
              <p className="text-[14px] text-muted">{t('proj.since', { date: date(p.startedOn) })}</p>
              {daysLeft != null && p.stage !== 'done' && (
                <p className="text-[15px] font-bold">{daysLeft >= 0 ? t('proj.harvestIn', { n: daysLeft }) : t('proj.harvestPassed', { date: date(p.harvestOn!) })}</p>
              )}
            </div>
            <SpeakButton text={`${p.name}. ${t(stageLabel(p.stage))}. ${t('proj.spent')} ${m(expense)}.`} />
          </div>
          <div role="group" aria-label={t('proj.stage')} className="grid grid-cols-2 gap-1.5">
            {STAGES.map((s, i) => {
              const on = p.stage === s, past = STAGES.indexOf(p.stage) > i;
              return (
                <button key={s} type="button" aria-pressed={on} onClick={() => setStage(s)}
                  className={`flex min-h-[48px] items-center gap-2 rounded-2xl px-3 text-left text-[15px] font-bold leading-tight transition-colors duration-150
                    ${on ? 'bg-night text-white' : past ? 'bg-brand-soft text-brand' : 'bg-sunken text-muted'}`}>
                  <Picto name={STAGE_PICTO[s]} size={26} /><span className="min-w-0 truncate">{t(stageLabel(s))}</span>
                </button>
              );
            })}
          </div>
        </section>

        <section aria-labelledby="ptasks" className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 id="ptasks" className="section-title">{t('task.title')}</h2>
            <button type="button" onClick={() => setPanel(panel === 'task' ? null : 'task')} aria-expanded={panel === 'task'}
              className="chip px-3 text-[14px]"><Plus className="h-4 w-4" strokeWidth={2.5} />{t('common.add')}</button>
          </div>
          {panel === 'task' && <NewTask project={p} team={team} preset={preset} onDone={() => { setPanel(null); setPreset(null); }} />}
          {open.length === 0 && panel !== 'task' && <p className="text-[15px] text-muted">{t('task.none')}</p>}
          {open.length > 0 && (
            <ul className="list">
              {open.map((x) => <TaskRow key={x.id} task={x} who={memberOf(x.memberId)} rain={rainOn(forecast?.days, x.dueOn)?.rain_mm} onToggle={() => toggle(x)} onSend={() => send(x)} date={date} />)}
            </ul>
          )}
          {panel !== 'task' && (
            // The usual jobs as drawings, one tap from a new task.
            <div className="grid grid-cols-4 gap-2" role="group" aria-label={t('task.what')}>
              {TASK_PRESETS.map((x) => (
                <button key={x.key} type="button" className="tile min-h-[84px] px-1 text-[14px]" onClick={() => { setPreset(x.key); setPanel('task'); say(t(x.key)); }}>
                  <Picto name={x.picto} size={30} /><span className="line-clamp-2">{t(x.key)}</span>
                </button>
              ))}
            </div>
          )}
          {done.length > 0 && (
            <div>
              <button type="button" onClick={() => setShowDone(!showDone)} aria-expanded={showDone} className="flex min-h-[44px] items-center gap-1 text-[15px] font-bold text-muted">
                {t('task.doneCount', { n: done.length })}<ChevronDown className={`h-4 w-4 transition-transform duration-200 ${showDone ? 'rotate-180' : ''}`} />
              </button>
              {showDone && (
                <ul className="list opacity-80">
                  {done.map((x) => <TaskRow key={x.id} task={x} who={memberOf(x.memberId)} onToggle={() => toggle(x)} onRemove={() => deleteTask(x.id)} date={date} />)}
                </ul>
              )}
            </div>
          )}
        </section>

        <section className="card flex flex-col gap-3 p-4" aria-labelledby="pmoney">
          <h2 id="pmoney" className="section-title">{t('proj.money')}</h2>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-2xl bg-income-soft p-3"><p className="text-[14px] text-muted">{t('home.earned')}</p><p className="num text-[18px] text-income">{m(income)}</p></div>
            <div className="rounded-2xl bg-expense-soft p-3"><p className="text-[14px] text-muted">{t('home.spent')}</p><p className="num text-[18px] text-expense">{m(expense)}</p></div>
          </div>
          <p className="flex items-baseline justify-between text-[15px] font-bold">{t('proj.result')}
            <span className={`num text-[22px] ${income - expense < 0 ? 'text-expense' : 'text-income'}`}>{formatMoney(income - expense, cur, locale, { sign: true })}</span>
          </p>
          <ProjectBudget p={p} txs={money?.txs ?? []} income={income} expense={expense} />
          {p.budget && !Object.keys(p.budgetLines ?? {}).length ? (
            <div>
              <div className="h-2.5 overflow-hidden rounded-full bg-sunken">
                <div className={`h-full rounded-full ${expense > p.budget ? 'bg-expense' : 'bg-marigold'}`} style={{ width: `${Math.min(100, (expense / p.budget) * 100)}%` }} />
              </div>
              <p className={`mt-1.5 text-[14px] ${expense > p.budget ? 'font-bold text-expense' : 'text-muted'}`}>
                {expense > p.budget ? t('proj.overBudget', { amount: m(expense - p.budget) }) : t('proj.budgetLeft', { amount: m(p.budget - expense), budget: m(p.budget) })}
              </p>
            </div>
          ) : null}
          <div className="grid grid-cols-2 gap-2">
            <Link to="/add/income" state={{ draft: { kind: 'income', activity: p.activity, projectId: p.id } }} className="btn min-h-[48px] bg-income-soft text-[15px] text-income">+ {t('home.addIncome')}</Link>
            <Link to="/add/expense" state={{ draft: { kind: 'expense', activity: p.activity, projectId: p.id } }} className="btn min-h-[48px] bg-expense-soft text-[15px] text-expense">− {t('home.addExpense')}</Link>
          </div>
          <button type="button" onClick={() => setPanel(panel === 'work' ? null : 'work')} aria-expanded={panel === 'work'} className="btn-quiet min-h-[52px] text-[15px]">
            <Picto name="man-farmer" size={26} />{t('work.title')}
          </button>
          {panel === 'work' && <WorkDay project={p} team={team} onDone={() => setPanel(null)} />}
        </section>

        <HarvestCard p={p} income={income} expense={expense} withForecast={p.stage !== 'done' && seasonForecast(p, income, expense).margin != null} />
        <ProjectForecast p={p} income={income} expense={expense} />


        {!!money?.txs.length && (
          <section aria-labelledby="pledger">
            <h2 id="pledger" className="section-title mb-3">{t('proj.ledger')}</h2>
            <div className="list">{money.txs.slice(0, 8).map((x) => <TxRow key={x.id} tx={x} currency={cur} />)}</div>
            {money.txs.length > 8 && <button type="button" onClick={() => navigate('/history')} className="mt-2 text-[15px] font-bold text-brand">{t('home.seeAll')}</button>}
          </section>
        )}
      </main>
    </div>
  );
}

function TaskRow({ task, who, rain, onToggle, onSend, onRemove, date }: {
  task: Task; who?: Member; rain?: number; onToggle: () => void; onSend?: () => void; onRemove?: () => void; date: (d: string) => string;
}) {
  const { t } = useI18n();
  const late = isLateTask(task);
  return (
    <li className={`flex min-h-[68px] items-center gap-3 py-2 pl-2 pr-1 ${late ? 'border-l-4 border-expense bg-expense-soft' : ''}`}>
      <button type="button" onClick={onToggle} aria-pressed={!!task.doneOn} aria-label={task.doneOn ? t('task.undo') : t('task.markDone')}
        className={`grid h-11 w-11 shrink-0 place-items-center rounded-full border-2 transition-colors duration-150 ${task.doneOn ? 'border-brand bg-brand text-white' : late ? 'border-expense bg-surface' : 'border-line/20 bg-surface'}`}>
        {task.doneOn && <Check className="h-5 w-5" strokeWidth={3} />}
      </button>
      <Picto name={(task.picto || 'memo') as PictoName} size={30} />
      <span className="min-w-0 flex-1">
        <span className={`block truncate text-[16px] font-bold ${task.doneOn ? 'line-through decoration-2' : ''}`}>{task.title}</span>
        <span className="block truncate text-[14px]">
          {task.dueOn && <span className={late ? 'font-bold text-expense' : 'text-muted'}>{late ? `${t('inst.overdue')} · ` : ''}{date(task.dueOn)}</span>}
          {who && <span className="text-muted">{task.dueOn ? ' · ' : ''}{who.name}</span>}
          {rain != null && rain >= 5 && <span className="font-bold text-sky"> · {t('wx.rainMm', { mm: String(Math.round(rain)) })}</span>}
        </span>
      </span>
      {who && <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-sky text-[12px] font-extrabold text-white" aria-hidden="true">{initials(who.name)}</span>}
      {onSend && (
        <button type="button" onClick={onSend} aria-label={t('task.send')} className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-brand active:bg-sunken">
          <MessageCircle className="h-5 w-5" strokeWidth={2} />
        </button>
      )}
      {onRemove && (
        <button type="button" onClick={onRemove} className="px-2 text-[14px] font-bold text-muted">{t('entry.delete')}</button>
      )}
    </li>
  );
}

function NewTask({ project, team, preset, onDone }: { project: CropProject; team: Member[]; preset?: string | null; onDone: () => void }) {
  const { t } = useI18n();
  const first = TASK_PRESETS.find((x) => x.key === preset);
  const [title, setTitle] = useState(first ? t(first.key) : '');
  const [picto, setPicto] = useState<PictoName>(first?.picto ?? 'memo');
  const [dueOn, setDueOn] = useState<string>(today());
  const [memberId, setMemberId] = useState<string | null>(null);
  async function add() {
    if (!title.trim()) return;
    await saveTask({ id: newId(), farmId: project.farmId, projectId: project.id, title: title.trim(), picto, dueOn: dueOn || null, memberId, doneOn: null });
    toast.success(t('task.added'));
    onDone();
  }
  return (
    <div className="card flex flex-col gap-4 p-4">
      <div className="grid grid-cols-4 gap-2">
        {TASK_PRESETS.map((x) => (
          <button key={x.key} type="button" className="tile min-h-[80px] px-1 text-[14px]" aria-pressed={title === t(x.key)}
            onClick={() => { setTitle(t(x.key)); setPicto(x.picto); }}>
            <Picto name={x.picto} size={30} /><span className="line-clamp-2">{t(x.key)}</span>
          </button>
        ))}
      </div>
      <input className="field" placeholder={t('task.placeholder')} value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} aria-label={t('task.what')} />
      <div className="flex flex-wrap gap-2" role="group" aria-label={t('task.when')}>
        <button type="button" className="chip" aria-pressed={dueOn === today()} onClick={() => setDueOn(today())}>{t('entry.today')}</button>
        <button type="button" className="chip" aria-pressed={dueOn === tomorrow()} onClick={() => setDueOn(tomorrow())}>{t('task.tomorrow')}</button>
        <label className="chip relative" aria-pressed={!!dueOn && dueOn !== today() && dueOn !== tomorrow()}>
          {t('entry.otherDay')}
          <input type="date" value={dueOn} onChange={(e) => setDueOn(e.target.value)} className="absolute inset-0 opacity-0" aria-label={t('entry.otherDay')} />
        </label>
      </div>
      {team.length > 0 && (
        <div className="flex flex-wrap gap-2" role="group" aria-label={t('task.who')}>
          <button type="button" className="chip" aria-pressed={memberId === null} onClick={() => setMemberId(null)}>{t('task.nobody')}</button>
          {team.map((x) => <button key={x.id} type="button" className="chip" aria-pressed={memberId === x.id} onClick={() => setMemberId(x.id)}>{x.name}</button>)}
        </div>
      )}
      <button type="button" className="btn-primary" disabled={!title.trim()} onClick={add}>{t('task.add')}</button>
    </div>
  );
}

// Days worked by team members become labour expenses of this production.
function WorkDay({ project, team, onDone }: { project: CropProject; team: Member[]; onDone: () => void }) {
  const { t, locale } = useI18n();
  const { farm } = useSession();
  const [picked, setPicked] = useState<Record<string, string>>({});
  const [days, setDays] = useState(1);
  const [paid, setPaid] = useState(true);
  const cur = farm?.currency ?? 'XOF';
  if (team.length === 0) {
    return (
      <p className="rounded-2xl bg-sunken p-3 text-[15px]">
        {t('work.noTeam')} <Link to="/team" className="font-bold text-brand underline">{t('team.add')}</Link>
      </p>
    );
  }
  const amountFor = (mbr: Member, d = days) => (mbr.dailyPay ? String(mbr.dailyPay * d) : '');
  function toggle(mbr: Member) {
    const next = { ...picked };
    if (mbr.id in next) delete next[mbr.id]; else next[mbr.id] = amountFor(mbr);
    setPicked(next);
  }
  function changeDays(d: number) {
    setDays(d);
    setPicked(Object.fromEntries(Object.keys(picked).map((mid) => {
      const mbr = team.find((x) => x.id === mid)!;
      return [mid, mbr.dailyPay ? amountFor(mbr, d) : picked[mid]];
    })));
  }
  const total = Object.values(picked).reduce((s, v) => s + (parseAmount(v) || 0), 0);
  async function save() {
    if (!farm) return;
    for (const [mid, v] of Object.entries(picked)) {
      const mbr = team.find((x) => x.id === mid)!;
      const amount = parseAmount(v);
      if (!(amount > 0)) continue;
      await saveTx({
        id: newId(), farmId: farm.id, kind: 'expense', amount, category: 'labor', note: t('work.note', { n: days, project: project.name }),
        occurredOn: today(), activity: project.activity, quantity: days, unit: 'day', unitPrice: mbr.dailyPay, paymentMethod: 'cash',
        party: mbr.name, open: paid ? 0 : 1, paidOn: paid ? today() : null, productId: '', projectId: project.id, provider: '', installments: [],
      });
    }
    toast.success(t('work.saved'));
    onDone();
  }
  return (
    <div className="flex flex-col gap-4 rounded-2xl bg-sunken/70 p-3">
      <div>
        <p className="label">{t('work.who')}</p>
        <ul className="flex flex-col gap-2">
          {team.map((mbr) => {
            const on = mbr.id in picked;
            return (
              <li key={mbr.id} className={`flex items-center gap-2 rounded-2xl bg-surface p-2 ${on ? 'ring-[3px] ring-inset ring-brand' : ''}`}>
                <button type="button" aria-pressed={on} onClick={() => toggle(mbr)} className="flex min-h-[44px] min-w-0 flex-1 items-center gap-2 text-left">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-sky text-[14px] font-extrabold text-white">{initials(mbr.name)}</span>
                  <span className="truncate text-[16px] font-bold">{mbr.name}</span>
                </button>
                {on && (
                  <input inputMode="decimal" aria-label={t('entry.amount')} className="field num w-[120px] py-2 text-right" placeholder="0" value={picked[mbr.id]}
                    onChange={(e) => setPicked({ ...picked, [mbr.id]: e.target.value.replace(/[^\d\s.,]/g, '') })} />
                )}
              </li>
            );
          })}
        </ul>
      </div>
      <div className="flex items-center gap-3">
        <span className="label mb-0 flex-1">{t('work.days')}</span>
        <button type="button" className="chip h-11 w-11 justify-center px-0 text-[20px]" onClick={() => changeDays(Math.max(1, days - 1))} aria-label="−">−</button>
        <span className="num w-8 text-center text-[20px]">{days}</span>
        <button type="button" className="chip h-11 w-11 justify-center px-0 text-[20px]" onClick={() => changeDays(Math.min(31, days + 1))} aria-label="+">+</button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className="tile min-h-[72px]" aria-pressed={paid} onClick={() => setPaid(true)}><Picto name="dollar-banknote" size={28} />{t('work.paidNow')}</button>
        <button type="button" className="tile min-h-[72px]" aria-pressed={!paid} onClick={() => setPaid(false)}><Picto name="hourglass-not-done" size={28} />{t('pay.unpaid')}</button>
      </div>
      <button type="button" className="btn-primary" disabled={total <= 0} onClick={save}>{t('entry.save')}{total > 0 ? ` · ${formatMoney(total, cur, locale)}` : ''}</button>
    </div>
  );
}

// What the harvest should bring: area × expected yield × expected price.
// With the season forecast below, its margin (future costs included) replaces
// the simpler "expected result" here, so the screen shows one number.
function HarvestCard({ p, income, expense, withForecast }: { p: CropProject; income: number; expense: number; withForecast: boolean }) {
  const { t, locale } = useI18n();
  const navigate = useNavigate();
  const { farm } = useSession();
  const cur = farm?.currency ?? 'XOF';
  const m = (n: number) => formatMoney(n, cur, locale);
  const [editing, setEditing] = useState(false);
  const [yieldText, setYield] = useState(p.expectedYield != null ? String(p.expectedYield) : '');
  const [unit, setUnit] = useState(p.yieldUnit || 'bag');
  const [price, setPrice] = useState(p.expectedPrice != null ? String(p.expectedPrice) : '');
  const [suggested, setSuggested] = useState<number | null>(null);
  useEffect(() => { lastPrice(p.farmId, p.activity, unit).then(setSuggested); }, [p.farmId, p.activity, unit]);
  const f = harvestForecast(p);
  const unitName = (u: string) => t(`unit.${u}` as TKey);
  const areaName = t(`area.${p.areaUnit}` as TKey);

  async function save() {
    const { createdAt: _c, dirty: _d, deleted: _x, rev: _r, ...rest } = p;
    await saveProject({ ...rest, expectedYield: yieldText ? parseAmount(yieldText) : null, yieldUnit: unit, expectedPrice: price ? parseAmount(price) : null });
    setEditing(false);
    toast.success(t('harvest.saved'));
  }

  // Folded to one line until there is a forecast: the tasks come first.
  if (!p.expectedYield && !editing) {
    return (
      <button type="button" onClick={() => (p.area ? setEditing(true) : navigate(`/projects/${p.id}/edit`))}
        className="card flex min-h-[72px] items-center gap-3 px-4 text-left transition-transform duration-150 ease-out active:scale-[0.98]">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[18px] bg-harvest-soft"><Picto name="basket" size={32} /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-[16px] font-bold">{t('harvest.plan')}</span>
          <span className="block text-[14px] text-muted">{p.area ? t('harvest.planHelp') : t('harvest.needArea')}</span>
        </span>
        <ChevronRight className="h-5 w-5 shrink-0 text-muted" strokeWidth={2.25} />
      </button>
    );
  }
  return (
    <section aria-labelledby="pharvestf" className="card flex flex-col gap-4 p-4">
      <div className="flex items-center gap-3">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[18px] bg-harvest-soft"><Picto name="basket" size={32} /></span>
        <h2 id="pharvestf" className="section-title flex-1">{t('harvest.title')}</h2>
        {!editing && p.area ? <button type="button" onClick={() => setEditing(true)} className="chip px-3 text-[14px]">{t('entry.change')}</button> : null}
      </div>
      {!p.area ? (
        <p className="text-[15px] text-muted">{t('harvest.needArea')} <Link to={`/projects/${p.id}/edit`} className="font-bold text-brand underline">{t('proj.edit')}</Link></p>
      ) : editing ? (
        <div className="flex flex-col gap-4">
          <div>
            <label htmlFor="hyield" className="label">{t('harvest.yield', { area: areaName })}</label>
            <input id="hyield" inputMode="decimal" className="field num text-[18px]" placeholder="0" value={yieldText} onChange={(e) => setYield(e.target.value.replace(/[^\d\s.,]/g, ''))} />
            <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label={t('stock.unit')}>
              {UNITS.filter((u) => u !== 'l').map((u) => (
                <button key={u} type="button" className="chip px-3 text-[14px]" aria-pressed={unit === u} onClick={() => setUnit(u)}>{unitName(u)}</button>
              ))}
            </div>
          </div>
          <div>
            <label htmlFor="hprice" className="label">{t('harvest.price', { unit: unitName(unit) })}</label>
            <div className="flex items-baseline gap-2 rounded-2xl border-2 border-line/[0.1] bg-surface px-4 focus-within:border-brand">
              <input id="hprice" inputMode="decimal" className="num min-w-0 flex-1 bg-transparent py-3.5 text-[18px] focus:outline-none" placeholder="0" value={price}
                onChange={(e) => setPrice(e.target.value.replace(/[^\d\s.,]/g, ''))} />
              <span className="font-medium text-muted">{currencySymbol(cur, locale)}</span>
            </div>
            {suggested != null && String(suggested) !== price && (
              <button type="button" className="chip mt-2 px-3 text-[14px]" onClick={() => setPrice(String(suggested))}>
                {t('harvest.lastPrice', { price: m(suggested) })}
              </button>
            )}
          </div>
          <button type="button" className="btn-primary" disabled={!yieldText} onClick={save}>{t('entry.save')}</button>
        </div>
      ) : f ? (
        <div className="flex flex-col gap-2">
          <p className="num text-[26px] leading-tight">≈ {f.quantity.toLocaleString(locale)} {unitName(p.yieldUnit)}</p>
          <p className="text-[14px] text-muted">{t('harvest.how', { area: p.area.toLocaleString(locale), areaUnit: areaName, yield: (p.expectedYield ?? 0).toLocaleString(locale), unit: unitName(p.yieldUnit) })}</p>
          {f.revenue != null && (
            <>
              <div className="flex items-baseline justify-between gap-3 rounded-2xl bg-income-soft p-3">
                <span className="min-w-0 text-[15px] font-bold">{t('harvest.revenue')}</span>
                <span className="num shrink-0 whitespace-nowrap text-[20px] text-income">≈ {m(f.revenue)}</span>
              </div>
              {income > 0 && <p className="text-[14px] text-muted">{t('harvest.sold', { sold: m(income), left: m(Math.max(0, f.revenue - income)) })}</p>}
{!withForecast && (
                <>
              <p className="flex items-baseline justify-between text-[15px] font-bold">{t('harvest.result')}
                <span className={`num text-[20px] ${Math.max(f.revenue, income) - expense < 0 ? 'text-expense' : 'text-income'}`}>{formatMoney(Math.max(f.revenue, income) - expense, cur, locale, { sign: true })}</span>
              </p>
              <p className="text-[14px] text-faint">{t('harvest.note')}</p>
                </>
              )}
            </>
          )}
        </div>
      ) : null}
    </section>
  );
}
