import { useState } from 'react';
import { Pencil } from 'lucide-react';
import { useI18n } from '@/i18n';
import { CATEGORIES, catLabel, categoryOf } from '@/lib/categories';
import type { CropProject, Tx } from '@/lib/db';
import { formatMoney, parseAmount } from '@/lib/money';
import { saveProject } from '@/lib/sync';
import { useSession } from '@/lib/session';
import { Picto } from '@/components/Picto';
import { Sheet } from '@/components/Sheet';

// Planned against real, per expense category: the budget sheet of the season.
export function ProjectBudget({ p, txs, income, expense }: { p: CropProject; txs: Tx[]; income: number; expense: number }) {
  const { t, locale } = useI18n();
  const { farm } = useSession();
  const cur = farm?.currency ?? 'XOF';
  const m = (n: number) => formatMoney(n, cur, locale);
  const [edit, setEdit] = useState<string | null>(null);
  const [value, setValue] = useState('');
  const lines = p.budgetLines ?? {};
  const spent = new Map<string, number>();
  for (const x of txs) if (x.kind === 'expense') spent.set(x.category, (spent.get(x.category) ?? 0) + x.amount);
  const shown = CATEGORIES.filter((c) => c.kind === 'expense' && (lines[c.id] || spent.get(c.id)))
    .sort((a, b) => (lines[b.id] ?? spent.get(b.id) ?? 0) - (lines[a.id] ?? spent.get(a.id) ?? 0));
  const rest = CATEGORIES.filter((c) => c.kind === 'expense' && !shown.includes(c));
  const planned = Object.values(lines).reduce((s, v) => s + v, 0);
  const area = p.area ? (p.areaUnit === 'm2' ? p.area / 10000 : p.areaUnit === 'acre' ? p.area * 0.4047 : p.area) : 0;

  async function save(cat: string, v: number) {
    const { createdAt: _c, dirty: _d, deleted: _x, rev: _r, ...row } = p;
    const next = { ...lines };
    if (v > 0) next[cat] = v; else delete next[cat];
    const total = Object.values(next).reduce((s, n) => s + n, 0);
    await saveProject({ ...row, budgetLines: next, budget: total > 0 ? total : row.budget });
    setEdit(null);
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between">
        <h3 className="text-[16px] font-extrabold">{t('pbud.title')}</h3>
        {planned > 0 && <span className="num text-[14px] text-muted">{m(expense)} / {m(planned)}</span>}
      </div>
      {shown.length === 0 && <p className="text-[14px] text-muted">{t('pbud.empty')}</p>}
      <ul className="flex flex-col gap-3">
        {shown.map((c) => {
          const plan = lines[c.id] ?? 0, real = spent.get(c.id) ?? 0, use = plan ? real / plan : 0;
          return (
            <li key={c.id}>
              <button type="button" onClick={() => { setEdit(c.id); setValue(plan ? String(plan) : ''); }} className="flex w-full items-center gap-3 text-left active:scale-[0.99]">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[14px] bg-sunken"><Picto name={c.picto} size={26} /></span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-[15px] font-bold">{t(catLabel(c.id))}</span>
                    <span className="num shrink-0 text-[14px]"><span className={use > 1 ? 'text-expense' : ''}>{m(real)}</span>{plan ? <span className="text-muted"> / {m(plan)}</span> : <span className="font-bold text-brand"> · {t('pbud.plan')}</span>}</span>
                  </span>
                  {plan > 0 && (
                    <span className="mt-1.5 block h-2 overflow-hidden rounded-full bg-sunken">
                      <span className={`block h-full rounded-full ${use > 1 ? 'bg-expense' : use > 0.8 ? 'bg-marigold' : 'bg-income'}`} style={{ width: `${Math.min(100, use * 100)}%` }} />
                    </span>
                  )}
                  {use > 1 && <span className="mt-0.5 block text-[12px] font-extrabold text-expense">⚠ +{m(real - plan)}</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {rest.length > 0 && (
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
          {rest.map((c) => (
            <button key={c.id} type="button" onClick={() => { setEdit(c.id); setValue(''); }} className="chip shrink-0 whitespace-nowrap text-[14px]">
              <Picto name={c.picto} size={20} />+ {t(catLabel(c.id))}
            </button>
          ))}
        </div>
      )}
      {area > 0 && (
        <div className="grid grid-cols-2 gap-2">
          <p className="rounded-2xl bg-sunken p-3"><span className="block text-[12px] font-bold text-muted">{t('pbud.costHa')}</span><span className="num text-[16px]">{m(Math.round(expense / area))}</span></p>
          <p className="rounded-2xl bg-sunken p-3"><span className="block text-[12px] font-bold text-muted">{t('pbud.marginHa')}</span><span className={`num text-[16px] ${income - expense < 0 ? 'text-expense' : 'text-income'}`}>{m(Math.round((income - expense) / area))}</span></p>
        </div>
      )}
      {edit && (
        <Sheet title={t(catLabel(edit))} onClose={() => setEdit(null)}>
          <form onSubmit={(e) => { e.preventDefault(); void save(edit, parseAmount(value) || 0); }} className="flex flex-col gap-4 pt-2">
            <div className="flex items-center gap-3">
              <Picto name={categoryOf(edit, 'expense').picto} size={44} />
              <p className="text-[15px] text-muted">{t('pbud.howMuch')}</p>
            </div>
            <label htmlFor="pbline" className="sr-only">{t('pbud.howMuch')}</label>
            <div className="flex items-center gap-2 rounded-2xl border-2 border-line/[0.12] bg-surface px-4 focus-within:border-indigo">
              <Pencil className="h-5 w-5 text-muted" />
              <input id="pbline" autoFocus inputMode="decimal" className="num min-w-0 flex-1 bg-transparent py-4 text-[26px] focus:outline-none" placeholder="0" value={value} onChange={(e) => setValue(e.target.value)} />
              <span className="text-[15px] font-bold text-muted">{cur}</span>
            </div>
            <button className="btn-primary w-full">{t('pbud.save')}</button>
            {lines[edit] ? <button type="button" className="btn-ghost w-full text-expense" onClick={() => save(edit, 0)}>{t('pbud.remove')}</button> : null}
          </form>
        </Sheet>
      )}
    </div>
  );
}
