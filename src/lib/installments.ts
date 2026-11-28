import type { Installment, Tx } from './db';
import { isoDay, today } from './dates';
import { newId } from './sync';

// Splits an amount into n payments, a week or a month apart. The last one
// absorbs the rounding so the total is exact. If `firstPaidOn` is set, the
// first payment is due and received that day.
export function planInstallments(total: number, n: number, everyDays: number, decimals: number, firstPaidOn: string): Installment[] {
  const unit = Math.floor((total / n) * 10 ** decimals) / 10 ** decimals;
  const start = new Date();
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(start);
    const step = firstPaidOn ? i : i + 1;
    if (everyDays) d.setDate(d.getDate() + everyDays * step);
    else d.setMonth(d.getMonth() + step);
    const amount = i === n - 1 ? Math.round((total - unit * (n - 1)) * 10 ** decimals) / 10 ** decimals : unit;
    return { id: newId(), dueOn: isoDay(d), amount, paidOn: i === 0 && firstPaidOn ? firstPaidOn : '', method: '' };
  });
}

export const received = (tx: Pick<Tx, 'installments'>) => tx.installments.filter((i) => i.paidOn).reduce((s, i) => s + i.amount, 0);
export const leftToPay = (tx: Pick<Tx, 'amount' | 'installments'>) => Math.max(0, Math.round((tx.amount - received(tx)) * 100) / 100);
export const nextDue = (tx: Pick<Tx, 'installments'>) =>
  tx.installments.filter((i) => !i.paidOn && i.dueOn).sort((a, b) => a.dueOn.localeCompare(b.dueOn))[0];
export const isOverdue = (tx: Pick<Tx, 'installments'>) => { const n = nextDue(tx); return !!n && n.dueOn < today(); };

// Records a payment: settles the next planned instalments it covers, the rest
// as an extra received line. Returns the new list and whether all is paid.
export function receive(tx: Pick<Tx, 'amount' | 'installments'>, amount: number, method: string, day: string) {
  let left = amount;
  const list = tx.installments.map((i) => ({ ...i }));
  for (const i of list.filter((x) => !x.paidOn).sort((a, b) => (a.dueOn || '9').localeCompare(b.dueOn || '9'))) {
    if (left + 1e-9 >= i.amount) { i.paidOn = day; i.method = method; left -= i.amount; }
  }
  if (left > 1e-9) {
    // A partial payment of the next instalment: split it.
    const next = list.filter((x) => !x.paidOn).sort((a, b) => (a.dueOn || '9').localeCompare(b.dueOn || '9'))[0];
    if (next) { next.amount = Math.round((next.amount - left) * 100) / 100; }
    list.push({ id: newId(), dueOn: day, amount: Math.round(left * 100) / 100, paidOn: day, method });
  }
  const done = list.filter((i) => i.paidOn).reduce((s, i) => s + i.amount, 0) + 1e-9 >= tx.amount;
  return { installments: list.filter((i) => i.amount > 0), done };
}
