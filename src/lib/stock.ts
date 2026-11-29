import type { TKey } from '@/i18n';
import type { PictoName } from './pictos';
import type { StockMove, Product, Tx } from './db';

export type ProductKind = 'produce' | 'animal' | 'input';
// tint: a cloth-colour dot on the disc, for the few things that share a
// drawing with another (sorghum and millet), so they never look the same.
export type CatalogItem = { id: string; picto: PictoName; kind: ProductKind; activity: string; unit: string; tint?: string };

// What a farmer can keep in stock, one thing per entry (no « maize, rice »):
// several may share a drawing, the name tells them apart. The name comes
// from the translations (prod.<id>) and can be changed.
export const CATALOG: CatalogItem[] = [
  { id: 'maize', picto: 'ear-of-corn', kind: 'produce', activity: 'cereals', unit: 'bag' },
  { id: 'rice', picto: 'cooked-rice', kind: 'produce', activity: 'cereals', unit: 'bag' },
  { id: 'millet', picto: 'sheaf-of-rice', kind: 'produce', activity: 'cereals', unit: 'bag' },
  { id: 'sorghum', picto: 'sheaf-of-rice', kind: 'produce', activity: 'cereals', unit: 'bag', tint: 'bg-earth' },
  { id: 'fonio', picto: 'herb', kind: 'produce', activity: 'cereals', unit: 'bag' },
  { id: 'beans', picto: 'beans', kind: 'produce', activity: 'cereals', unit: 'bag' },
  { id: 'cowpea', picto: 'pea-pod', kind: 'produce', activity: 'cereals', unit: 'bag' },
  { id: 'peanuts', picto: 'peanuts', kind: 'produce', activity: 'cash_crops', unit: 'bag' },
  { id: 'sesame', picto: 'sunflower', kind: 'produce', activity: 'cash_crops', unit: 'bag', tint: 'bg-indigo' },
  { id: 'sunflower', picto: 'sunflower', kind: 'produce', activity: 'cash_crops', unit: 'bag' },
  { id: 'coffee', picto: 'hot-beverage', kind: 'produce', activity: 'cash_crops', unit: 'bag' },
  { id: 'cocoa', picto: 'chocolate-bar', kind: 'produce', activity: 'cash_crops', unit: 'bag' },
  { id: 'cashew', picto: 'chestnut', kind: 'produce', activity: 'cash_crops', unit: 'bag' },
  { id: 'shea', picto: 'jar', kind: 'produce', activity: 'cash_crops', unit: 'bag' },
  { id: 'cotton', picto: 'yarn', kind: 'produce', activity: 'cash_crops', unit: 'bag' },
  { id: 'palm-oil', picto: 'olive', kind: 'produce', activity: 'cash_crops', unit: 'l' },
  { id: 'tomato', picto: 'tomato', kind: 'produce', activity: 'vegetables', unit: 'basket' },
  { id: 'onion', picto: 'onion', kind: 'produce', activity: 'vegetables', unit: 'bag' },
  { id: 'garlic', picto: 'garlic', kind: 'produce', activity: 'vegetables', unit: 'kg' },
  { id: 'chili', picto: 'hot-pepper', kind: 'produce', activity: 'vegetables', unit: 'kg' },
  { id: 'pepper', picto: 'bell-pepper', kind: 'produce', activity: 'vegetables', unit: 'kg' },
  { id: 'okra', picto: 'cucumber', kind: 'produce', activity: 'vegetables', unit: 'kg', tint: 'bg-sky' },
  { id: 'cabbage', picto: 'broccoli', kind: 'produce', activity: 'vegetables', unit: 'piece' },
  { id: 'leafy', picto: 'leafy-green', kind: 'produce', activity: 'vegetables', unit: 'bunch' },
  { id: 'carrot', picto: 'carrot', kind: 'produce', activity: 'vegetables', unit: 'kg' },
  { id: 'eggplant', picto: 'eggplant', kind: 'produce', activity: 'vegetables', unit: 'kg' },
  { id: 'cucumber', picto: 'cucumber', kind: 'produce', activity: 'vegetables', unit: 'kg' },
  { id: 'cassava', picto: 'ginger-root', kind: 'produce', activity: 'tubers', unit: 'bag' },
  { id: 'yam', picto: 'potato', kind: 'produce', activity: 'tubers', unit: 'bag', tint: 'bg-earth' },
  { id: 'sweet-potato', picto: 'roasted-sweet-potato', kind: 'produce', activity: 'tubers', unit: 'bag' },
  { id: 'potato', picto: 'potato', kind: 'produce', activity: 'tubers', unit: 'bag' },
  { id: 'mango', picto: 'mango', kind: 'produce', activity: 'fruits', unit: 'basket' },
  { id: 'banana', picto: 'banana', kind: 'produce', activity: 'fruits', unit: 'bunch' },
  { id: 'plantain', picto: 'banana', kind: 'produce', activity: 'fruits', unit: 'bunch', tint: 'bg-indigo' },
  { id: 'pineapple', picto: 'pineapple', kind: 'produce', activity: 'fruits', unit: 'piece' },
  { id: 'avocado', picto: 'avocado', kind: 'produce', activity: 'fruits', unit: 'basket' },
  { id: 'orange', picto: 'tangerine', kind: 'produce', activity: 'fruits', unit: 'basket' },
  { id: 'lemon', picto: 'lemon', kind: 'produce', activity: 'fruits', unit: 'basket' },
  { id: 'coconut', picto: 'coconut', kind: 'produce', activity: 'fruits', unit: 'piece' },
  { id: 'watermelon', picto: 'watermelon', kind: 'produce', activity: 'fruits', unit: 'piece' },
  { id: 'egg', picto: 'egg', kind: 'produce', activity: 'poultry', unit: 'tray' },
  { id: 'milk', picto: 'glass-of-milk', kind: 'produce', activity: 'cattle', unit: 'l' },
  { id: 'cheese', picto: 'cheese-wedge', kind: 'produce', activity: 'cattle', unit: 'kg' },
  { id: 'honey', picto: 'honey-pot', kind: 'produce', activity: 'bees', unit: 'l' },
  { id: 'hen', picto: 'chicken', kind: 'animal', activity: 'poultry', unit: 'head' },
  { id: 'broiler', picto: 'poultry-leg', kind: 'animal', activity: 'poultry', unit: 'head' },
  { id: 'rooster', picto: 'rooster', kind: 'animal', activity: 'poultry', unit: 'head' },
  { id: 'chick', picto: 'baby-chick', kind: 'animal', activity: 'poultry', unit: 'head' },
  { id: 'guinea-fowl', picto: 'bird', kind: 'animal', activity: 'poultry', unit: 'head' },
  { id: 'turkey', picto: 'turkey', kind: 'animal', activity: 'poultry', unit: 'head' },
  { id: 'duck', picto: 'duck', kind: 'animal', activity: 'poultry', unit: 'head' },
  { id: 'cow', picto: 'cow-face', kind: 'animal', activity: 'cattle', unit: 'head' },
  { id: 'ox', picto: 'ox', kind: 'animal', activity: 'cattle', unit: 'head' },
  { id: 'goat', picto: 'goat', kind: 'animal', activity: 'goats', unit: 'head' },
  { id: 'sheep', picto: 'ewe', kind: 'animal', activity: 'goats', unit: 'head' },
  { id: 'pig', picto: 'pig', kind: 'animal', activity: 'pigs', unit: 'head' },
  { id: 'rabbit', picto: 'rabbit', kind: 'animal', activity: '', unit: 'head' },
  { id: 'donkey', picto: 'donkey', kind: 'animal', activity: '', unit: 'head' },
  { id: 'horse', picto: 'horse', kind: 'animal', activity: '', unit: 'head' },
  { id: 'fish', picto: 'tropical-fish', kind: 'animal', activity: 'fish', unit: 'kg' },
  { id: 'shrimp', picto: 'shrimp', kind: 'animal', activity: 'fish', unit: 'kg' },
  { id: 'seeds', picto: 'seedling', kind: 'input', activity: '', unit: 'kg' },
  { id: 'fertilizer', picto: 'bucket', kind: 'input', activity: '', unit: 'bag' },
  { id: 'pesticide', picto: 'lady-beetle', kind: 'input', activity: '', unit: 'l' },
  { id: 'feed', picto: 'package', kind: 'input', activity: '', unit: 'bag' },
  { id: 'vet', picto: 'pill', kind: 'input', activity: '', unit: 'piece' },
  { id: 'fuel', picto: 'fuel-pump', kind: 'input', activity: '', unit: 'l' },
  { id: 'wood', picto: 'wood', kind: 'input', activity: '', unit: 'piece' },
];

export const prodLabel = (id: string) => `prod.${id}` as TKey;
export const catalogItem = (id: string) => CATALOG.find((c) => c.id === id);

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
