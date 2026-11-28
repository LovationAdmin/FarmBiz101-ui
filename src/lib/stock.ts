import type { TKey } from '@/i18n';
import type { PictoName } from './pictos.gen';
import type { StockMove, Product, Tx } from './db';

export type ProductKind = 'produce' | 'animal' | 'input';
export type CatalogItem = { picto: PictoName; kind: ProductKind; activity: string; unit: string };

// What a farmer can keep in stock, as pictures. The name comes from the
// translations (prod.<picto>) and can be changed.
export const CATALOG: CatalogItem[] = [
  { picto: 'ear-of-corn', kind: 'produce', activity: 'cereals', unit: 'bag' },
  { picto: 'sheaf-of-rice', kind: 'produce', activity: 'cereals', unit: 'bag' },
  { picto: 'beans', kind: 'produce', activity: 'cereals', unit: 'bag' },
  { picto: 'peanuts', kind: 'produce', activity: 'cash_crops', unit: 'bag' },
  { picto: 'hot-beverage', kind: 'produce', activity: 'cash_crops', unit: 'bag' },
  { picto: 'sunflower', kind: 'produce', activity: 'cash_crops', unit: 'bag' },
  { picto: 'tomato', kind: 'produce', activity: 'vegetables', unit: 'basket' },
  { picto: 'onion', kind: 'produce', activity: 'vegetables', unit: 'bag' },
  { picto: 'hot-pepper', kind: 'produce', activity: 'vegetables', unit: 'kg' },
  { picto: 'leafy-green', kind: 'produce', activity: 'vegetables', unit: 'bunch' },
  { picto: 'carrot', kind: 'produce', activity: 'vegetables', unit: 'kg' },
  { picto: 'eggplant', kind: 'produce', activity: 'vegetables', unit: 'kg' },
  { picto: 'cucumber', kind: 'produce', activity: 'vegetables', unit: 'kg' },
  { picto: 'potato', kind: 'produce', activity: 'tubers', unit: 'bag' },
  { picto: 'mango', kind: 'produce', activity: 'fruits', unit: 'basket' },
  { picto: 'banana', kind: 'produce', activity: 'fruits', unit: 'bunch' },
  { picto: 'pineapple', kind: 'produce', activity: 'fruits', unit: 'piece' },
  { picto: 'avocado', kind: 'produce', activity: 'fruits', unit: 'basket' },
  { picto: 'coconut', kind: 'produce', activity: 'fruits', unit: 'piece' },
  { picto: 'watermelon', kind: 'produce', activity: 'fruits', unit: 'piece' },
  { picto: 'egg', kind: 'produce', activity: 'poultry', unit: 'tray' },
  { picto: 'glass-of-milk', kind: 'produce', activity: 'cattle', unit: 'l' },
  { picto: 'cheese-wedge', kind: 'produce', activity: 'cattle', unit: 'kg' },
  { picto: 'honey-pot', kind: 'produce', activity: 'bees', unit: 'l' },
  { picto: 'chicken', kind: 'animal', activity: 'poultry', unit: 'head' },
  { picto: 'rooster', kind: 'animal', activity: 'poultry', unit: 'head' },
  { picto: 'duck', kind: 'animal', activity: 'poultry', unit: 'head' },
  { picto: 'turkey', kind: 'animal', activity: 'poultry', unit: 'head' },
  { picto: 'cow-face', kind: 'animal', activity: 'cattle', unit: 'head' },
  { picto: 'ox', kind: 'animal', activity: 'cattle', unit: 'head' },
  { picto: 'goat', kind: 'animal', activity: 'goats', unit: 'head' },
  { picto: 'ewe', kind: 'animal', activity: 'goats', unit: 'head' },
  { picto: 'pig', kind: 'animal', activity: 'pigs', unit: 'head' },
  { picto: 'rabbit', kind: 'animal', activity: '', unit: 'head' },
  { picto: 'tropical-fish', kind: 'animal', activity: 'fish', unit: 'kg' },
  { picto: 'shrimp', kind: 'animal', activity: 'fish', unit: 'kg' },
  { picto: 'seedling', kind: 'input', activity: '', unit: 'kg' },
  { picto: 'bucket', kind: 'input', activity: '', unit: 'bag' },
  { picto: 'lady-beetle', kind: 'input', activity: '', unit: 'l' },
  { picto: 'package', kind: 'input', activity: '', unit: 'bag' },
  { picto: 'pill', kind: 'input', activity: '', unit: 'piece' },
  { picto: 'fuel-pump', kind: 'input', activity: '', unit: 'l' },
  { picto: 'wood', kind: 'input', activity: '', unit: 'piece' },
];

export const prodLabel = (picto: string) => `prod.${picto}` as TKey;
export const catalogItem = (picto: string) => CATALOG.find((c) => c.picto === picto);

// Category of the sale when selling from the stock.
export function saleCategory(p: Pick<Product, 'kind' | 'activity' | 'picto'>) {
  if (p.kind === 'animal') return 'livestock_sale';
  if (['egg', 'glass-of-milk', 'cheese-wedge', 'honey-pot'].includes(p.picto)) return 'animal_products';
  return 'crop_sale';
}
export function purchaseCategory(p: Pick<Product, 'picto'>) {
  return ({ seedling: 'seeds', bucket: 'fertilizer', 'lady-beetle': 'pesticide', package: 'feed', pill: 'veterinary', 'fuel-pump': 'fuel', wood: 'equipment' } as Record<string, string>)[p.picto] ?? 'other_expense';
}

// Replays what happened to a product, in date order (same rule as the API):
// harvests and purchases add, sales, losses and use take away, a count sets it.
export function computeOnHand(productId: string, moves: StockMove[], txs: Tx[]) {
  type E = { day: string; at: number; kind: string; qty: number };
  const ev: E[] = [];
  for (const m of moves) if (m.productId === productId && !m.deleted) ev.push({ day: m.occurredOn, at: m.createdAt, kind: m.type, qty: m.quantity });
  for (const t of txs) {
    if (t.productId === productId && !t.deleted && t.quantity) ev.push({ day: t.occurredOn, at: t.createdAt, kind: t.kind === 'income' ? 'sale' : 'purchase', qty: t.quantity });
  }
  ev.sort((a, b) => (a.day === b.day ? a.at - b.at : a.day < b.day ? -1 : 1));
  let q = 0;
  for (const e of ev) {
    if (e.kind === 'in' || e.kind === 'purchase') q += e.qty;
    else if (e.kind === 'count') q = e.qty;
    else q -= e.qty;
  }
  return Math.round(q * 1000) / 1000;
}
