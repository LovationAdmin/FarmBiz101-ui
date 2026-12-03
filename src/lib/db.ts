import Dexie, { type Table } from 'dexie';
import type { Kind } from './categories';

export type PaymentMethod = 'cash' | 'mobile_money' | 'bank' | 'other';
export type Installment = { id: string; dueOn: string; amount: number; paidOn: string; method: string };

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
  productId: string; // sale out of / purchase into this stock product, or ''
  projectId: string; // the crop project (season) it belongs to, or ''
  hasReceipt?: boolean; // a photo of the receipt is kept on the server
  provider: string; // real operator: wave, orange_money, mpesa, pix, upi…
  installments: Installment[]; // paid in several times
  createdAt: number;
  dirty: 0 | 1;
  rev: number; // bumped on each local change, so a sync never clears a newer edit
  deleted: 0 | 1;
};

// Same offline rules for the stock: phone-chosen ids, dirty until sent.
type Synced = { createdAt: number; dirty: 0 | 1; rev: number; deleted: 0 | 1 };

export type Product = Synced & {
  id: string;
  farmId: string;
  name: string;
  picto: string;
  kind: 'produce' | 'animal' | 'input';
  activity: string;
  unit: string;
  price: number | null; // selling price per unit
  lowStock: number | null;
  forSale: 0 | 1;
};

export type StockMove = Synced & {
  id: string;
  farmId: string;
  productId: string;
  type: 'in' | 'loss' | 'use' | 'count';
  quantity: number;
  occurredOn: string;
  note: string;
};

// A crop project: one season of one production. Its money is not stored:
// it is the ledger entries of the same activity between its dates.
export type CropProject = Synced & {
  id: string;
  farmId: string;
  name: string;
  activity: string;
  stage: 'prepare' | 'sow' | 'grow' | 'harvest' | 'sell' | 'done';
  area: number | null;
  areaUnit: 'ha' | 'm2' | 'acre';
  startedOn: string;
  harvestOn: string | null;
  endedOn: string | null;
  budget: number | null;
  note: string;
  // Harvest forecast: quantity per area unit, and price per quantity unit.
  expectedYield: number | null;
  yieldUnit: string;
  expectedPrice: number | null;
  budgetLines: Record<string, number>; // planned spending per expense category
  crops: string[]; // what exactly is grown or raised (tomato, onion, layers…) or the farmer's own words
  activities: string[]; // every production of the project; activity is the first
};

// Someone who works on the farm, with or without the app.
export type Member = Synced & {
  id: string;
  farmId: string;
  name: string;
  phone: string;
  role: 'manager' | 'worker';
  dailyPay: number | null;
  appAccess: 0 | 1; // may sign in and see the farm's work
};

// The photo of a receipt, waiting on the phone until it reaches the server.
export type Receipt = { txId: string; farmId: string; blob: Blob | null; dirty: 0 | 1 };

export type Task = Synced & {
  id: string;
  farmId: string;
  projectId: string;
  title: string;
  picto: string;
  dueOn: string | null;
  memberId: string | null;
  doneOn: string | null;
};

class FarmDB extends Dexie {
  txs!: Table<Tx, string>;
  receipts!: Table<Receipt, string>;
  products!: Table<Product, string>;
  moves!: Table<StockMove, string>;
  projects!: Table<CropProject, string>;
  team!: Table<Member, string>;
  tasks!: Table<Task, string>;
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
    this.version(3)
      .stores({
        txs: 'id, [farmId+month], [farmId+dirty], [farmId+open], [farmId+productId], createdAt',
        products: 'id, farmId, [farmId+dirty]',
        moves: 'id, farmId, productId, [farmId+dirty]',
      })
      .upgrade((tr) => tr.table('txs').toCollection().modify((t: Partial<Tx>) => { t.productId ??= ''; }));
    this.version(4).upgrade((tr) =>
      tr.table('txs').toCollection().modify((t: Partial<Tx>) => { t.provider ??= ''; t.installments ??= []; }));
    this.version(5).stores({
      projects: 'id, farmId, [farmId+dirty]',
      team: 'id, farmId, [farmId+dirty]',
      tasks: 'id, farmId, projectId, [farmId+dirty]',
    });
    this.version(6).upgrade((tr) =>
      tr.table('projects').toCollection().modify((p: Partial<CropProject>) => { p.expectedYield ??= null; p.yieldUnit ??= 'bag'; p.expectedPrice ??= null; }));
    this.version(7).upgrade((tr) =>
      tr.table('team').toCollection().modify((m: Partial<Member>) => { m.appAccess ??= 0; }));
    this.version(8).upgrade((tr) =>
      tr.table('txs').toCollection().modify((t: Partial<Tx>) => { t.projectId ??= ''; }));
    this.version(9).stores({ receipts: 'txId, farmId, [farmId+dirty]' }).upgrade((tr) =>
      tr.table('projects').toCollection().modify((p: Partial<CropProject>) => { p.budgetLines ??= {}; }));
    this.version(10).stores({}).upgrade((tr) =>
      tr.table('projects').toCollection().modify((p: Partial<CropProject>) => { p.crops ??= []; }));
    this.version(11).stores({}).upgrade((tr) =>
      tr.table('projects').toCollection().modify((p: Partial<CropProject>) => { p.activities ??= p.activity ? [p.activity] : []; }));
  }
}

export const db = new FarmDB();
