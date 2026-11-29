import type { TKey } from '@/i18n';
import { categoryOf, ACTIVITIES, type Kind } from './categories';
import type { Task, Tx } from './db';
import { isOverdue, leftToPay } from './installments';
import { totals } from './hooks';
import type { PictoName } from './pictos';

// Tips computed on the phone from the farm's own figures: they need no
// network and cost nothing. Amounts stay numbers; the screen formats them.
export type Insight = {
  id: string;
  picto: PictoName;
  tone: 'good' | 'warn' | 'info';
  key: TKey;
  vars: Record<string, string | number>;
  money?: Record<string, number>; // vars to format as money
  labels?: Record<string, TKey>; // vars to translate
  to?: string;
};

type Stock = { name: string; onHand: number; lowStock: number | null }[];

const sum = (l: Tx[], kind: Kind) => l.reduce((s, x) => s + (x.kind === kind ? x.amount : 0), 0);

export function computeInsights(args: { txs: Tx[]; open: Tx[]; stock: Stock; month: string; prevMonth: string; tasks?: Task[]; today?: string }): Insight[] {
  const { txs, open, stock, month, prevMonth, tasks = [] } = args;
  const today = args.today ?? new Date().toISOString().slice(0, 10);
  const live = txs.filter((x) => !x.deleted);
  const out: Insight[] = [];
  if (live.length === 0) {
    return [{ id: 'start', picto: 'memo', tone: 'info', key: 'tip.start', vars: {} }];
  }

  // 0. A habit worth keeping: write things down every day or two.
  const last = live.reduce((m, x) => (x.occurredOn > m ? x.occurredOn : m), '');
  const gap = Math.round((Date.parse(today + 'T12:00') - Date.parse(last + 'T12:00')) / 86_400_000);
  if (gap >= 3) out.push({ id: 'gap', picto: 'memo', tone: 'warn', key: 'tip.gap', vars: { n: gap } });

  // 1. This month against the last one.
  const cur = live.filter((x) => x.month === month);
  const prev = live.filter((x) => x.month === prevMonth);
  // Cash in hand, as on Home: credit not yet received does not count.
  const netCur = totals(cur).net;
  if (prev.length) {
    const netPrev = totals(prev).net;
    const diff = netCur - netPrev;
    out.push({
      id: 'trend', picto: diff >= 0 ? 'chart-increasing' : 'chart-decreasing', tone: diff >= 0 ? 'good' : 'warn',
      key: diff >= 0 ? 'tip.better' : 'tip.worse', vars: {}, money: { net: netCur, diff: Math.abs(diff) }, to: '/history',
    });
  }

  // 2. Credit: money owed to the farm, late payments first.
  const owed = open.filter((x) => x.kind === 'income' && !x.deleted);
  const late = owed.filter((x) => isOverdue(x)).length;
  const owedSum = owed.reduce((s, x) => s + leftToPay(x), 0);
  if (owedSum > 0) {
    out.push({
      id: 'owed', picto: 'handshake', tone: late ? 'warn' : 'info', key: late ? 'tip.late' : 'tip.owed',
      vars: { n: late }, money: { owed: owedSum }, to: '/debts',
    });
  }

  // 3. The biggest spending, over the last three months.
  const spent = sum(live, 'expense');
  if (spent > 0) {
    const byCat = new Map<string, number>();
    for (const x of live) if (x.kind === 'expense') byCat.set(x.category, (byCat.get(x.category) ?? 0) + x.amount);
    const [cat, amount] = [...byCat.entries()].sort((a, b) => b[1] - a[1])[0];
    const share = Math.round((amount / spent) * 100);
    if (byCat.size > 1 && share >= 30) {
      const c = categoryOf(cat, 'expense');
      out.push({ id: 'spend', picto: c.picto, tone: 'info', key: 'tip.bigSpend', vars: { share }, labels: { what: `cat.${c.id}` as TKey }, money: { amount } });
    }
  }

  // 4. Which production earns, and which costs more than it brings.
  const byAct = new Map<string, number>();
  for (const x of live) if (x.activity) byAct.set(x.activity, (byAct.get(x.activity) ?? 0) + (x.kind === 'income' ? x.amount : -x.amount));
  const acts = [...byAct.entries()].sort((a, b) => b[1] - a[1]);
  const pictoOf = (id: string) => ACTIVITIES.find((a) => a.id === id)?.picto ?? 'seedling';
  if (acts.length > 1 && acts[0][1] > 0) {
    out.push({ id: 'best', picto: pictoOf(acts[0][0]), tone: 'good', key: 'tip.bestAct', vars: {}, labels: { what: `act.${acts[0][0]}` as TKey }, money: { net: acts[0][1] } });
  }
  const loser = acts.find(([, v]) => v < 0);
  if (loser) {
    out.push({ id: 'loss', picto: pictoOf(loser[0]), tone: 'warn', key: 'tip.lossAct', vars: {}, labels: { what: `act.${loser[0]}` as TKey }, money: { net: -loser[1] } });
  }

  // 5. Selling price this month against the months before, same thing and unit.
  const priced = live.filter((x) => x.kind === 'income' && x.unitPrice && x.unit);
  const keyOf = (x: Tx) => `${x.category}|${x.unit}`;
  const avg = (l: Tx[]) => l.reduce((s, x) => s + (x.unitPrice ?? 0), 0) / l.length;
  for (const k of new Set(priced.filter((x) => x.month === month).map(keyOf))) {
    const now = priced.filter((x) => x.month === month && keyOf(x) === k);
    const before = priced.filter((x) => x.month < month && keyOf(x) === k);
    if (!before.length) continue;
    const a = avg(now), b = avg(before);
    if (Math.abs(a - b) / b < 0.1) continue;
    const [cat, unit] = k.split('|');
    out.push({
      id: 'price-' + k, picto: categoryOf(cat, 'income').picto, tone: a > b ? 'good' : 'warn', key: a > b ? 'tip.priceUp' : 'tip.priceDown',
      vars: {}, labels: { unit: `unit.${unit}` as TKey }, money: { now: a, before: b },
    });
    break;
  }

  // 6. What is still to spend this month, at the pace of the last three.
  const daysInMonth = new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0).getDate();
  const daysLeft = daysInMonth - Number(today.slice(8, 10));
  const span = new Set(live.map((x) => x.month)).size;
  if (daysLeft >= 3 && span >= 2) {
    const perDay = sum(live.filter((x) => x.month !== month), 'expense') / Math.max(1, (span - 1) * 30);
    const expected = Math.round((perDay * daysLeft) / 100) * 100;
    if (expected > 0) out.push({ id: 'forecast', picto: 'spiral-calendar', tone: 'info', key: 'tip.forecastSpend', vars: { n: daysLeft }, money: { amount: expected } });
  }

  // 7. Work running late in the projects.
  const lateTasks = tasks.filter((x) => !x.deleted && !x.doneOn && x.dueOn && x.dueOn < today).length;
  if (lateTasks) out.push({ id: 'tasks', picto: 'hourglass-not-done', tone: 'warn', key: 'tip.lateTasks', vars: { n: lateTasks }, to: '/projects' });

  // 8. Stock running low.
  const low = stock.filter((p) => p.lowStock != null && p.onHand <= p.lowStock);
  if (low.length) {
    out.push({ id: 'low', picto: 'package', tone: 'warn', key: 'tip.lowStock', vars: { names: low.slice(0, 3).map((p) => p.name).join(', ') }, to: '/stock' });
  }
  return out;
}
