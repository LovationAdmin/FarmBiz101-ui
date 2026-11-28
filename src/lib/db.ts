import Dexie, { type Table } from 'dexie';
import type { Kind } from './categories';

// Entries live on the phone first. `dirty` marks what still has to reach
// the server; `deleted` keeps a removal until the server has it too.
export type Tx = {
  id: string;
  farmId: string;
  kind: Kind;
  amount: number;
  category: string;
  note: string;
  occurredOn: string; // YYYY-MM-DD
  month: string; // YYYY-MM
  createdAt: number;
  dirty: 0 | 1;
  rev: number; // bumped on each local change, so a sync never clears a newer edit
  deleted: 0 | 1;
};

class FarmDB extends Dexie {
  txs!: Table<Tx, string>;
  meta!: Table<{ key: string; value: unknown }, string>;
  constructor() {
    super('farmbiz');
    this.version(1).stores({
      txs: 'id, [farmId+month], [farmId+dirty], createdAt',
      meta: 'key',
    });
  }
}

export const db = new FarmDB();

export async function getMeta<T>(key: string): Promise<T | undefined> {
  return (await db.meta.get(key))?.value as T | undefined;
}
export function setMeta(key: string, value: unknown) {
  return db.meta.put({ key, value });
}
