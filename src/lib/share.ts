import type { TKey } from '@/i18n';
import type { Tx } from './db';
import { actLabel } from './categories';
import { formatMoney } from './money';
import { totals } from './hooks';
import { leftToPay } from './installments';

type T = (k: TKey, v?: Record<string, string | number>) => string;

// The month in a few lines, ready for WhatsApp (where farmers share with a
// partner, a cooperative or a lender).
export function monthReport(txs: Tx[], open: Tx[], farm: string, monthText: string, currency: string, locale: string, t: T) {
  const m = (n: number) => formatMoney(n, currency, locale);
  const { income, expense, net } = totals(txs);
  const lines = [
    `*${t('share.title', { farm, month: monthText })}*`,
    `💰 ${t('home.earned')} : ${m(income)}`,
    `💸 ${t('home.spent')} : ${m(expense)}`,
    `${net < 0 ? '🔻' : '✅'} ${net < 0 ? t('home.lost') : t('home.left')} : ${m(net)}`,
  ];
  const byAct = new Map<string, number>();
  for (const x of txs) byAct.set(x.activity, (byAct.get(x.activity) ?? 0) + (x.kind === 'income' ? x.amount : -x.amount));
  if ([...byAct.keys()].some(Boolean)) {
    lines.push('', `*${t('history.byActivity')}*`);
    for (const [a, v] of [...byAct.entries()].sort((x, y) => y[1] - x[1])) {
      lines.push(`• ${a ? t(actLabel(a)) : t('entry.wholeFarm')} : ${formatMoney(v, currency, locale, { sign: true })}`);
    }
  }
  const owed = open.filter((x) => x.kind === 'income').reduce((s, x) => s + leftToPay(x), 0);
  const owe = open.filter((x) => x.kind === 'expense').reduce((s, x) => s + leftToPay(x), 0);
  if (owed || owe) lines.push('', `⏳ ${t('debts.owedToMe')} : ${m(owed)} · ${t('debts.iOwe')} : ${m(owe)}`);
  return lines.join('\n');
}

export async function shareText(text: string) {
  if (navigator.share) {
    try { await navigator.share({ text }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; }
  }
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
}
