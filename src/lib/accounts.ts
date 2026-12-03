import type { TKey } from '@/i18n';
import type { Tx } from './db';
import { catLabel, actLabel } from './categories';
import { isoMonth, shiftMonth, thisMonth } from './dates';

export type Period = 'month' | 'm3' | 'm12' | 'year' | 'lastYear';
export const PERIODS: Period[] = ['month', 'm3', 'm12', 'year', 'lastYear'];

// The months a period covers, oldest first.
export function periodMonths(p: Period): string[] {
  const now = thisMonth();
  const y = new Date().getFullYear();
  const range = (from: string, to: string) => {
    const out: string[] = [];
    for (let m = from; m <= to; m = shiftMonth(m, 1)) out.push(m);
    return out;
  };
  switch (p) {
    case 'month': return [now];
    case 'm3': return range(shiftMonth(now, -2), now);
    case 'm12': return range(shiftMonth(now, -11), now);
    case 'year': return range(isoMonth(new Date(y, 0, 1)), now);
    case 'lastYear': return range(`${y - 1}-01`, `${y - 1}-12`);
  }
}

// The spreadsheet a farmer keeps by hand: a line per category, a column per month.
export type Line = { key: string; kind: 'income' | 'expense'; label: TKey; byMonth: number[]; total: number };
export function monthlyTable(txs: Tx[], months: string[]) {
  const idx = new Map(months.map((m, i) => [m, i]));
  const lines = new Map<string, Line>();
  const inc = months.map(() => 0), exp = months.map(() => 0);
  for (const x of txs) {
    const i = idx.get(x.month);
    if (i == null || x.deleted) continue;
    const key = `${x.kind}:${x.category}`;
    let l = lines.get(key);
    if (!l) lines.set(key, (l = { key, kind: x.kind, label: catLabel(x.category), byMonth: months.map(() => 0), total: 0 }));
    l.byMonth[i] += x.amount;
    l.total += x.amount;
    (x.kind === 'income' ? inc : exp)[i] += x.amount;
  }
  const sorted = [...lines.values()].sort((a, b) => b.total - a.total);
  const net = months.map((_, i) => inc[i] - exp[i]);
  let run = 0;
  const cumul = net.map((n) => (run += n));
  const sum = (a: number[]) => a.reduce((s, n) => s + n, 0);
  return {
    income: sorted.filter((l) => l.kind === 'income'),
    expense: sorted.filter((l) => l.kind === 'expense'),
    inc, exp, net, cumul,
    totals: { income: sum(inc), expense: sum(exp), net: sum(net) },
  };
}

// The same table and the full journal, as an Excel workbook.
export async function exportWorkbook(opts: {
  txs: Tx[]; months: string[]; farm: string; currency: string; locale: string;
  t: (k: TKey) => string; monthShort: (m: string) => string;
}) {
  const { default: writeXlsxFile } = await import('write-excel-file/browser');
  const { txs, months, t } = opts;
  const tab = monthlyTable(txs, months);
  const bold = (value: string) => ({ value, fontWeight: 'bold' as const });
  const money = (value: number, b = false) => ({ value, type: Number, format: '#,##0', ...(b ? { fontWeight: 'bold' as const } : {}) });
  const row = (label: string, values: number[], total: number, b = false) => [b ? bold(label) : { value: label }, ...values.map((v) => money(v, b)), money(total, b)];
  const head = [bold(opts.currency), ...months.map((m) => bold(opts.monthShort(m))), bold(t('acc.total'))];
  const table = [
    head,
    [bold(t('acc.in'))],
    ...tab.income.map((l) => row(t(l.label), l.byMonth, l.total)),
    row(t('acc.totalIn'), tab.inc, tab.totals.income, true),
    [bold(t('acc.out'))],
    ...tab.expense.map((l) => row(t(l.label), l.byMonth, l.total)),
    row(t('acc.totalOut'), tab.exp, tab.totals.expense, true),
    row(t('acc.result'), tab.net, tab.totals.net, true),
    row(t('acc.cumul'), tab.cumul, tab.totals.net, true),
  ];
  const sorted = [...txs].filter((x) => !x.deleted).sort((a, b) => a.occurredOn.localeCompare(b.occurredOn));
  const journal = [
    ['acc.col.date', 'acc.col.kind', 'acc.col.category', 'acc.col.activity', 'acc.col.party', 'acc.col.qty', 'acc.col.unit', 'acc.col.unitPrice', 'acc.col.amount', 'acc.col.paid', 'acc.col.note']
      .map((k) => bold(t(k as TKey))),
    ...sorted.map((x) => [
      { value: new Date(x.occurredOn + 'T12:00'), type: Date, format: 'dd/mm/yyyy' },
      { value: t(x.kind === 'income' ? 'acc.in' : 'acc.out') },
      { value: t(catLabel(x.category)) },
      { value: x.activity ? t(actLabel(x.activity)) : '' },
      { value: x.party },
      x.quantity != null ? { value: x.quantity, type: Number } : { value: '' },
      { value: x.unit ? t(`unit.${x.unit}` as TKey) : '' },
      x.unitPrice != null ? money(x.unitPrice) : { value: '' },
      money(x.kind === 'income' ? x.amount : -x.amount),
      { value: x.open ? t('acc.no') : t('acc.yes') },
      { value: x.note },
    ]),
  ];
  const blob = await writeXlsxFile([
    { data: table as never, sheet: t('acc.sheetTable').slice(0, 31), stickyRowsCount: 1, stickyColumnsCount: 1, columns: [{ width: 26 }, ...months.map(() => ({ width: 12 })), { width: 14 }] },
    { data: journal as never, sheet: t('acc.sheetJournal').slice(0, 31), stickyRowsCount: 1, columns: [{ width: 12 }, { width: 10 }, { width: 22 }, { width: 16 }, { width: 18 }, { width: 8 }, { width: 8 }, { width: 12 }, { width: 14 }, { width: 8 }, { width: 30 }] },
  ]).toBlob();
  const name = `FarmBiz-${opts.farm.replace(/[^\p{L}\p{N}]+/gu, '-')}-${months[0]}_${months[months.length - 1]}.xlsx`;
  const file = new File([blob], name, { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  // On a phone, hand it to WhatsApp or e-mail; elsewhere, download it.
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: name }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
