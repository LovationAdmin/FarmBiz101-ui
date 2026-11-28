import { useEffect, useState, useSyncExternalStore } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Tx } from './db';
import { computeOnHand } from './stock';
import { subscribeSync, syncState } from './sync';

export function useOnline() {
  return useSyncExternalStore(
    (cb) => {
      window.addEventListener('online', cb);
      window.addEventListener('offline', cb);
      return () => { window.removeEventListener('online', cb); window.removeEventListener('offline', cb); };
    },
    () => navigator.onLine,
  );
}

export function useSyncStatus(farmId?: string) {
  const [state, setState] = useState(syncState);
  useEffect(() => subscribeSync(() => setState(syncState())), []);
  const pending = useLiveQuery(
    () => (farmId ? db.txs.where('[farmId+dirty]').equals([farmId, 1]).count() : 0),
    [farmId], 0,
  );
  return { ...state, pending, online: useOnline() };
}

export function useMonthTxs(farmId: string | undefined, month: string) {
  return useLiveQuery(
    async () => {
      if (!farmId) return [] as Tx[];
      const rows = await db.txs.where('[farmId+month]').equals([farmId, month]).toArray();
      return rows
        .filter((t) => !t.deleted)
        .sort((a, b) => (b.occurredOn.localeCompare(a.occurredOn)) || b.createdAt - a.createdAt);
    },
    [farmId, month],
  );
}

export function totals(txs: Tx[]) {
  let income = 0, expense = 0;
  for (const t of txs) t.kind === 'income' ? (income += t.amount) : (expense += t.amount);
  return { income, expense, net: Math.round((income - expense) * 100) / 100 };
}

// Credit sales and purchases not paid yet, from every month.
export function useOpenTxs(farmId?: string) {
  return useLiveQuery(
    async () => (farmId ? (await db.txs.where('[farmId+open]').equals([farmId, 1]).toArray()).filter((t) => !t.deleted) : []),
    [farmId],
  );
}

// Products with what is in stock, computed on the phone (works offline).
export function useStock(farmId?: string) {
  return useLiveQuery(async () => {
    if (!farmId) return [];
    const [products, moves, txs] = await Promise.all([
      db.products.where('farmId').equals(farmId).toArray(),
      db.moves.where('farmId').equals(farmId).toArray(),
      db.txs.where('[farmId+productId]').between([farmId, '0'], [farmId, '\uffff']).toArray(),
    ]);
    return products
      .filter((p) => !p.deleted)
      .map((p) => ({ ...p, onHand: computeOnHand(p.id, moves, txs) }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [farmId]);
}
