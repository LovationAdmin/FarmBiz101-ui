import { useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { TKey } from '@/i18n';
import { ACTIVITIES } from './categories';
import { db, type CropProject, type Task } from './db';
import { isoMonth, today } from './dates';
import { hasPulled, pullMonth } from './sync';
import type { PictoName } from './pictos';

export const STAGES = ['prepare', 'sow', 'grow', 'harvest', 'sell', 'done'] as const;
export const STAGE_PICTO: Record<CropProject['stage'], PictoName> = {
  prepare: 'tractor', sow: 'seedling', grow: 'droplet', harvest: 'basket', sell: 'money-bag', done: 'check-mark-button',
};
export const stageLabel = (s: CropProject['stage']) => `stage.${s}` as TKey;

// Ready-made tasks: a drawing and a word, so nobody has to type.
export const TASK_PRESETS: { key: TKey; picto: PictoName }[] = [
  { key: 'task.preset.prepare', picto: 'tractor' },
  { key: 'task.preset.sow', picto: 'seedling' },
  { key: 'task.preset.water', picto: 'droplet' },
  { key: 'task.preset.weed', picto: 'herb' },
  { key: 'task.preset.fertilize', picto: 'bucket' },
  { key: 'task.preset.treat', picto: 'lady-beetle' },
  { key: 'task.preset.harvest', picto: 'basket' },
  { key: 'task.preset.sell', picto: 'delivery-truck' },
];

export const activityPicto = (id: string): PictoName => ACTIVITIES.find((a) => a.id === id)?.picto ?? 'seedling';

// The ledger entries of the project's production between its dates.
// Older months are fetched from the server the first time, when online.
export function useProjectMoney(p: CropProject | undefined) {
  useEffect(() => {
    if (!p || !navigator.onLine) return;
    const months: string[] = [];
    const d = new Date(p.startedOn + 'T12:00');
    const end = isoMonth(new Date());
    for (let m = isoMonth(d); m <= end && months.length < 24; d.setMonth(d.getMonth() + 1), m = isoMonth(d)) months.push(m);
    (async () => {
      for (const m of months) if (!hasPulled(p.farmId, m)) await pullMonth(p.farmId, m).catch(() => {});
    })();
  }, [p?.id, p?.startedOn]); // eslint-disable-line react-hooks/exhaustive-deps
  return useLiveQuery(async () => {
    if (!p) return { income: 0, expense: 0, txs: [] };
    // An entry linked to the project counts; an unlinked one counts when its
    // production and date fall in the season (entries made before the link existed).
    const txs = (await db.txs.where('[farmId+month]').between([p.farmId, p.startedOn.slice(0, 7)], [p.farmId, '9999-99'], true, true).toArray())
      .filter((x) => !x.deleted && (x.projectId ? x.projectId === p.id
        : !!x.activity && (p.activities?.length ? p.activities : [p.activity]).includes(x.activity) && x.occurredOn >= p.startedOn && (!p.endedOn || x.occurredOn <= p.endedOn)))
      .sort((a, b) => b.occurredOn.localeCompare(a.occurredOn) || b.createdAt - a.createdAt);
    let income = 0, expense = 0;
    for (const x of txs) x.kind === 'income' ? (income += x.amount) : (expense += x.amount);
    return { income, expense, txs };
  }, [p?.id, p?.activity, p?.activities?.join(), p?.startedOn, p?.endedOn, p?.farmId]);
}

export const openTasks = (tasks: Task[]) =>
  tasks.filter((t) => !t.doneOn).sort((a, b) => (a.dueOn ?? '9999').localeCompare(b.dueOn ?? '9999'));
export const isLateTask = (t: Task) => !t.doneOn && !!t.dueOn && t.dueOn < today();

export const initials = (name: string) =>
  name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('') || '?';

// WhatsApp straight to the person when the phone is known, else the share sheet.
export function whatsappTo(phone: string, text: string) {
  const digits = phone.replace(/\D/g, '');
  if (digits.length >= 8) {
    window.open(`https://wa.me/${digits}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
    return true;
  }
  return false;
}

// The harvest the farmer expects, and what it should bring.
export function harvestForecast(p: CropProject) {
  if (!p.area || !p.expectedYield) return null;
  const quantity = Math.round(p.area * p.expectedYield * 10) / 10;
  const revenue = p.expectedPrice ? Math.round(quantity * p.expectedPrice) : null;
  return { quantity, revenue };
}

// The farmer's own last selling price for this production and unit.
export async function lastPrice(farmId: string, activity: string, unit: string) {
  const rows = await db.txs.where('[farmId+month]').between([farmId, ''], [farmId, '9999-99'], true, true)
    .filter((x) => !x.deleted && x.kind === 'income' && x.activity === activity && x.unit === unit && !!x.unitPrice).toArray();
  rows.sort((a, b) => b.occurredOn.localeCompare(a.occurredOn) || b.createdAt - a.createdAt);
  return rows[0]?.unitPrice ?? null;
}

export const hectares = (p: Pick<CropProject, 'area' | 'areaUnit'>) =>
  p.area ? (p.areaUnit === 'm2' ? p.area / 10000 : p.areaUnit === 'acre' ? p.area * 0.4047 : p.area) : 0;

// Where the season is heading. Costs: the budget when there is one, raised to
// the pace of spending when that pace would pass it; without a budget, the pace
// alone once a quarter of the season has gone (farm costs come early, so the
// pace overstates; it only ever warns). Sales: the harvest forecast, or what
// is already sold.
export function seasonForecast(p: CropProject, income: number, expense: number, now = today()) {
  const day = (d: string) => new Date(d + 'T12:00').getTime();
  const start = day(p.startedOn), end = p.harvestOn ? day(p.harvestOn) : null;
  const frac = end && end > start ? Math.min(1, Math.max(0, (day(now) - start) / (end - start))) : null;
  const daysLeft = end ? Math.round((end - day(now)) / 864e5) : null;
  // An estimate: shown to the thousand, not to the franc.
  const round = (n: number) => (n >= 10000 ? Math.round(n / 1000) * 1000 : Math.round(n));
  const pace = frac != null && frac >= 0.25 && frac < 1 ? round(expense / frac) : null;
  const budget = p.budget || null;
  const over = budget && pace != null && pace > budget * 1.05 ? pace : null;
  const cost = over ?? (budget ? Math.max(expense, budget) : pace != null ? Math.max(expense, pace) : null);
  const h = harvestForecast(p);
  const sales = h?.revenue != null ? Math.max(h.revenue, income) : income > 0 ? income : null;
  const margin = cost != null && sales != null ? sales - cost : null;
  const ha = hectares(p);
  return { frac, daysLeft, budget, over, cost, sales, margin, perHa: margin != null && ha ? round(Math.abs(margin / ha)) * Math.sign(margin) : null, fromHarvest: h?.revenue != null };
}
