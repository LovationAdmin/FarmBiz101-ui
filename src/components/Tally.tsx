import type { Tx } from '@/lib/db';

const MAX = 40;

// One chalk stroke per entry of the month, bundled in fives the way farmers
// and traders count on a slate: four strokes and a fifth across them.
export function Tally({ txs, newestId }: { txs: Tx[]; newestId?: string }) {
  const ordered = [...txs].sort((a, b) => a.createdAt - b.createdAt);
  const shown = ordered.slice(0, MAX);
  const groups: Tx[][] = [];
  for (let i = 0; i < shown.length; i += 5) groups.push(shown.slice(i, i + 5));
  if (!txs.length) return null;

  return (
    <div className="flex flex-wrap items-end gap-x-3 gap-y-2" aria-hidden="true">
      {groups.map((g, gi) => (
        <svg key={gi} viewBox="0 0 34 28" className="h-7 w-[34px]">
          {g.slice(0, 4).map((t, i) => (
            <line
              key={t.id}
              pathLength={1}
              x1={5 + i * 7} y1={3 + (i % 2)} x2={4 + i * 7 + (i % 2)} y2={25}
              className={`${t.kind === 'income' ? 'stroke-chalk-income' : 'stroke-chalk-expense'} ${t.id === newestId ? 'chalk-new' : ''}`}
              strokeWidth={2.6} strokeLinecap="round"
              strokeDasharray={t.dirty ? '0.16 0.1' : undefined}
            />
          ))}
          {g[4] && (
            <line
              pathLength={1}
              x1={1} y1={21} x2={32} y2={6}
              className={`${g[4].kind === 'income' ? 'stroke-chalk-income' : 'stroke-chalk-expense'} ${g[4].id === newestId ? 'chalk-new' : ''}`}
              strokeWidth={2.6} strokeLinecap="round"
              strokeDasharray={g[4].dirty ? '0.12 0.08' : undefined}
            />
          )}
        </svg>
      ))}
      {txs.length > MAX && <span className="num text-[18px] leading-7 text-chalk-dim">+{txs.length - MAX}</span>}
    </div>
  );
}
