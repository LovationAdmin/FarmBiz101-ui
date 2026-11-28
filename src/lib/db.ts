import Dexie, { type Table } from 'dexie';
import type { Kind } from './categories';

export type PaymentMethod = 'cash' | 'mobile_money' | 'bank' | 'other';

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
  activity: string; // farm activity (cereals, poultry…) or '' for the whole farm
  quantity: number | null;
  unit: string;
  unitPrice: number | null;
  paymentMethod: PaymentMethod;
  party: string; // buyer, seller, worker
  open: 0 | 1; // 1 = credit sale or purchase not paid yet
  paidOn: string | null;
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
    this.version(2)
      .stores({ txs: 'id, [farmId+month], [farmId+dirty], [farmId+open], createdAt' })
      .upgrade((tr) =>
        tr.table('txs').toCollection().modify((t: Partial<Tx>) => {
          t.activity ??= '';
          t.quantity ??= null;
          t.unit ??= '';
          t.unitPrice ??= null;
          t.paymentMethod ??= 'cash';
          t.party ??= '';
          t.open ??= 0;
          t.paidOn ??= null;
        }),
      );
  }
}

export const db = new FarmDB();
