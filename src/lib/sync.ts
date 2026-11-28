import { api, ApiError, type ServerMove, type ServerProduct, type ServerTx } from './api';
import { db, type Product, type StockMove, type Tx } from './db';
import { isoMonth } from './dates';

type Listener = () => void;
const listeners = new Set<Listener>();
let syncing = false;
let lastError: string | null = null;
let farmId: string | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;

export const syncState = () => ({ syncing, lastError });
export function subscribeSync(fn: Listener) {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}
const emit = () => listeners.forEach((l) => l());

export function newId() {
  return crypto.randomUUID ? crypto.randomUUID() : fallbackUUID();
}
function fallbackUUID() {
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export type TxInput = Omit<Tx, 'month' | 'dirty' | 'deleted' | 'rev' | 'createdAt'> & { createdAt?: number };

export async function saveTx(input: TxInput) {
  const prev = await db.txs.get(input.id);
  await db.txs.put({
    ...input,
    month: input.occurredOn.slice(0, 7),
    createdAt: prev?.createdAt ?? input.createdAt ?? Date.now(),
    dirty: 1,
    deleted: 0,
    rev: (prev?.rev ?? 0) + 1,
  });
  scheduleSync();
}

export async function deleteTx(id: string) {
  const prev = await db.txs.get(id);
  if (!prev) return;
  await db.txs.update(id, { deleted: 1, dirty: 1, rev: prev.rev + 1 });
  scheduleSync();
}

export async function restoreTx(tx: Tx) {
  await db.txs.put({ ...tx, deleted: 0, dirty: 1, rev: tx.rev + 2 });
  scheduleSync();
}

export async function markPaid(tx: Tx, day: string) {
  const { month: _m, dirty: _d, deleted: _x, rev: _r, ...rest } = tx;
  await saveTx({ ...rest, open: 0, paidOn: day });
}

function toServer(tx: Tx) {
  return {
    kind: tx.kind, amount: tx.amount, category: tx.category, note: tx.note, occurred_on: tx.occurredOn,
    activity: tx.activity, quantity: tx.quantity, unit: tx.unit, unit_price: tx.unitPrice,
    payment_method: tx.paymentMethod, party: tx.party, paid: !tx.open, paid_on: tx.paidOn,
    product_id: tx.productId || undefined,
    recorded_at: tx.createdAt,
    payment_provider: tx.provider,
    installments: tx.installments.map((i) => ({ id: i.id, due_on: i.dueOn, amount: i.amount, paid_on: i.paidOn, method: i.method })),
  };
}

function fromServer(r: ServerTx, fid: string, l?: Tx): Tx {
  return {
    id: r.id, farmId: fid, kind: r.kind, amount: r.amount, category: r.category, note: r.note,
    occurredOn: r.occurred_on, month: r.occurred_on.slice(0, 7),
    activity: r.activity ?? '', quantity: r.quantity ?? null, unit: r.unit ?? '', unitPrice: r.unit_price ?? null,
    paymentMethod: r.payment_method ?? 'cash', party: r.party ?? '', open: r.paid === false ? 1 : 0, paidOn: r.paid_on ?? null,
    productId: r.product_id ?? '',
    provider: r.payment_provider ?? '',
    installments: (r.installments ?? []).map((i) => ({ id: i.id, dueOn: i.due_on, amount: i.amount, paidOn: i.paid_on, method: i.method })),
    createdAt: l?.createdAt ?? (Date.parse(r.updated_at) || Date.now()),
    dirty: 0, deleted: 0, rev: l?.rev ?? 0,
  };
}

async function push(fid: string) {
  const dirty = await db.txs.where('[farmId+dirty]').equals([fid, 1]).toArray();
  dirty.sort((a, b) => a.createdAt - b.createdAt);
  for (const tx of dirty) {
    try {
      if (tx.deleted) await api('DELETE', `/farms/${fid}/transactions/${tx.id}`);
      else await api('PUT', `/farms/${fid}/transactions/${tx.id}`, toServer(tx));
    } catch (e) {
      const err = e as ApiError;
      // A refused entry (validation) would block the queue forever: drop it.
      if (err.status === 400 || err.status === 409) {
        console.warn('sync: entry refused', tx.id, err.code);
      } else {
        throw err;
      }
    }
    await db.transaction('rw', db.txs, async () => {
      const now = await db.txs.get(tx.id);
      if (!now || now.rev !== tx.rev) return; // edited again meanwhile: next round
      if (now.deleted) await db.txs.delete(tx.id);
      else await db.txs.update(tx.id, { dirty: 0 });
    });
  }
}

// Brings one month from the server. Local entries waiting to be sent win.
export async function pullMonth(fid: string, month: string) {
  const rows = await api<ServerTx[]>('GET', `/farms/${fid}/transactions?month=${month}`);
  await db.transaction('rw', db.txs, async () => {
    const local = await db.txs.where('[farmId+month]').equals([fid, month]).toArray();
    const byId = new Map(local.map((t) => [t.id, t]));
    const seen = new Set<string>();
    for (const r of rows) {
      seen.add(r.id);
      const l = byId.get(r.id);
      if (l?.dirty) continue;
      await db.txs.put(fromServer(r, fid, l));
    }
    // Removed on another phone.
    for (const l of local) if (!l.dirty && !seen.has(l.id)) await db.txs.delete(l.id);
  });
}

// ---- Stock ----------------------------------------------------------------

type Fresh<T> = Omit<T, 'dirty' | 'deleted' | 'rev' | 'createdAt'> & { createdAt?: number };

export async function saveProduct(input: Fresh<Product>) {
  const prev = await db.products.get(input.id);
  await db.products.put({ ...input, createdAt: prev?.createdAt ?? Date.now(), dirty: 1, deleted: 0, rev: (prev?.rev ?? 0) + 1 });
  scheduleSync();
}
export async function deleteProduct(id: string) {
  const prev = await db.products.get(id);
  if (!prev) return;
  await db.products.update(id, { deleted: 1, dirty: 1, rev: prev.rev + 1 });
  scheduleSync();
}
export async function saveMove(input: Fresh<StockMove>) {
  const prev = await db.moves.get(input.id);
  await db.moves.put({ ...input, createdAt: prev?.createdAt ?? Date.now(), dirty: 1, deleted: 0, rev: (prev?.rev ?? 0) + 1 });
  scheduleSync();
}
export async function deleteMove(id: string) {
  const prev = await db.moves.get(id);
  if (!prev) return;
  await db.moves.update(id, { deleted: 1, dirty: 1, rev: prev.rev + 1 });
  scheduleSync();
}

async function pushTable<T extends { id: string; rev: number; deleted: 0 | 1 }>(
  table: import('dexie').Table<T, string>, fid: string, path: string, body: (x: T) => unknown,
) {
  const dirty = (await table.where('[farmId+dirty]').equals([fid, 1]).toArray()) as (T & { createdAt: number })[];
  dirty.sort((a, b) => a.createdAt - b.createdAt);
  for (const x of dirty) {
    try {
      if (x.deleted) await api('DELETE', `/farms/${fid}/${path}/${x.id}`);
      else await api('PUT', `/farms/${fid}/${path}/${x.id}`, body(x));
    } catch (e) {
      const err = e as ApiError;
      if (err.status === 400 || err.status === 409 || err.status === 404) console.warn('sync: refused', path, x.id, err.code);
      else throw err;
    }
    await db.transaction('rw', table, async () => {
      const now = await table.get(x.id);
      if (!now || now.rev !== x.rev) return;
      if (now.deleted) await table.delete(x.id);
      else await table.update(x.id, { dirty: 0 } as never);
    });
  }
}

async function pushStock(fid: string) {
  // Products first: moves and sales point to them.
  await pushTable(db.products, fid, 'products', (p) => ({
    name: p.name, picto: p.picto, kind: p.kind, activity: p.activity, unit: p.unit,
    price: p.price, low_stock: p.lowStock, for_sale: !!p.forSale,
  }));
  await pushTable(db.moves, fid, 'stock-moves', (m) => ({
    product_id: m.productId, type: m.type, quantity: m.quantity, occurred_on: m.occurredOn, note: m.note,
    recorded_at: m.createdAt,
  }));
}

async function pullStock(fid: string) {
  const [products, moves] = await Promise.all([
    api<ServerProduct[]>('GET', `/farms/${fid}/products`),
    api<ServerMove[]>('GET', `/farms/${fid}/stock-moves`),
  ]);
  await db.transaction('rw', db.products, db.moves, async () => {
    const lp = new Map((await db.products.where('farmId').equals(fid).toArray()).map((x) => [x.id, x]));
    for (const r of products) {
      const l = lp.get(r.id);
      lp.delete(r.id);
      if (l?.dirty) continue;
      await db.products.put({
        id: r.id, farmId: fid, name: r.name, picto: r.picto, kind: r.kind, activity: r.activity, unit: r.unit,
        price: r.price, lowStock: r.low_stock, forSale: r.for_sale ? 1 : 0,
        createdAt: l?.createdAt ?? (Date.parse(r.updated_at) || Date.now()), dirty: 0, deleted: 0, rev: l?.rev ?? 0,
      });
    }
    for (const l of lp.values()) if (!l.dirty) await db.products.delete(l.id);
    const lm = new Map((await db.moves.where('farmId').equals(fid).toArray()).map((x) => [x.id, x]));
    for (const r of moves) {
      const l = lm.get(r.id);
      lm.delete(r.id);
      if (l?.dirty) continue;
      await db.moves.put({
        id: r.id, farmId: fid, productId: r.product_id, type: r.type, quantity: r.quantity, occurredOn: r.occurred_on, note: r.note,
        createdAt: l?.createdAt ?? (Date.parse(r.updated_at) || Date.now()), dirty: 0, deleted: 0, rev: l?.rev ?? 0,
      });
    }
    for (const l of lm.values()) if (!l.dirty) await db.moves.delete(l.id);
  });
}

// Credit entries not settled yet, from every month.
export async function pullOpen(fid: string) {
  const rows = await api<ServerTx[]>('GET', `/farms/${fid}/transactions?open=1`);
  await db.transaction('rw', db.txs, async () => {
    const local = await db.txs.where('[farmId+open]').equals([fid, 1]).toArray();
    const seen = new Set(rows.map((r) => r.id));
    for (const r of rows) {
      const l = await db.txs.get(r.id);
      if (l?.dirty) continue;
      await db.txs.put(fromServer(r, fid, l));
    }
    // Settled on another phone: fetch the month again to get it right.
    for (const l of local) if (!l.dirty && !seen.has(l.id)) await db.txs.update(l.id, { open: 0 });
  });
}

const pulled = new Set<string>();

export async function syncNow(months: string[] = []) {
  const fid = farmId;
  if (!fid || syncing || !navigator.onLine) return;
  syncing = true;
  emit();
  try {
    await pushStock(fid);
    await push(fid);
    const current = isoMonth(new Date());
    for (const m of new Set([current, ...months])) {
      await pullMonth(fid, m);
      pulled.add(`${fid}:${m}`);
    }
    await pullOpen(fid);
    await pullStock(fid);
    lastError = null;
  } catch (e) {
    lastError = (e as ApiError).code ?? 'generic';
  } finally {
    syncing = false;
    emit();
  }
}

export function hasPulled(fid: string, month: string) {
  return pulled.has(`${fid}:${month}`);
}

export function scheduleSync(delay = 400, months?: string[]) {
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => syncNow(months), delay);
}

let started = false;
export function startSync(fid: string) {
  farmId = fid;
  if (!started) {
    started = true;
    window.addEventListener('online', () => { emit(); scheduleSync(0); });
    window.addEventListener('offline', emit);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') scheduleSync(0);
    });
    setInterval(() => document.visibilityState === 'visible' && syncNow(), 60_000);
  }
  scheduleSync(0);
}

export function stopSync() {
  farmId = null;
  pulled.clear();
}
