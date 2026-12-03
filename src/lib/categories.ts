import type { TKey } from '@/i18n';
import type { PictoName } from './pictos';

export type Kind = 'income' | 'expense';
export type Category = { id: string; kind: Kind; picto: PictoName };

export const CATEGORIES: Category[] = [
  { id: 'crop_sale', kind: 'income', picto: 'ear-of-corn' },
  { id: 'livestock_sale', kind: 'income', picto: 'cow-face' },
  { id: 'animal_products', kind: 'income', picto: 'egg' },
  { id: 'service', kind: 'income', picto: 'tractor' },
  { id: 'support', kind: 'income', picto: 'handshake' },
  { id: 'other_income', kind: 'income', picto: 'money-bag' },
  { id: 'seeds', kind: 'expense', picto: 'seedling' },
  { id: 'fertilizer', kind: 'expense', picto: 'bucket' },
  { id: 'pesticide', kind: 'expense', picto: 'lady-beetle' },
  { id: 'feed', kind: 'expense', picto: 'sheaf-of-rice' },
  { id: 'veterinary', kind: 'expense', picto: 'syringe' },
  { id: 'labor', kind: 'expense', picto: 'man-farmer' },
  { id: 'fuel', kind: 'expense', picto: 'fuel-pump' },
  { id: 'equipment', kind: 'expense', picto: 'hammer-and-wrench' },
  { id: 'transport', kind: 'expense', picto: 'delivery-truck' },
  { id: 'water', kind: 'expense', picto: 'droplet' },
  { id: 'land', kind: 'expense', picto: 'national-park' },
  { id: 'other_expense', kind: 'expense', picto: 'money-with-wings' },
];

export function categoryOf(id: string, kind: Kind): Category {
  return CATEGORIES.find((c) => c.id === id) ?? CATEGORIES.find((c) => c.id === (kind === 'income' ? 'other_income' : 'other_expense'))!;
}
export const catLabel = (id: string) => `cat.${id}` as TKey;

export const ACTIVITIES: { id: string; picto: PictoName }[] = [
  { id: 'cereals', picto: 'ear-of-corn' },
  { id: 'vegetables', picto: 'carrot' },
  { id: 'fruits', picto: 'mango' },
  { id: 'tubers', picto: 'potato' },
  { id: 'cash_crops', picto: 'hot-beverage' },
  { id: 'poultry', picto: 'chicken' },
  { id: 'cattle', picto: 'cow-face' },
  { id: 'goats', picto: 'goat' },
  { id: 'pigs', picto: 'pig' },
  { id: 'fish', picto: 'fish' },
  { id: 'bees', picto: 'honeybee' },
  { id: 'small_livestock', picto: 'rabbit' },
];
export const actLabel = (id: string) => `act.${id}` as TKey;

// Colours of the cloth, one per choice in a grid, so neighbours never match.
// Maize is light, so its words are dark; the others carry white words.
// Green and red mean money in and out, so the cloth colours of the cases
// never use them.
export const SWATCHES = ['bg-maize text-ink', 'bg-earth', 'bg-sky', 'bg-indigo', 'bg-night'] as const;
export const swatch = (i: number) => SWATCHES[i % SWATCHES.length];
