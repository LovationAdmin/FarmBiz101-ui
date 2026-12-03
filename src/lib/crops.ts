import type { TKey } from '@/i18n';
import type { PictoName } from './pictos';
import { activityPicto } from './projects';

// What exactly is grown or raised, under each production of the books.
export const CROPS: { id: string; act: string; picto: PictoName }[] = [
  { id: 'maize', act: 'cereals', picto: 'ear-of-corn' },
  { id: 'rice', act: 'cereals', picto: 'sheaf-of-rice' },
  { id: 'millet', act: 'cereals', picto: 'sheaf-of-rice' },
  { id: 'sorghum', act: 'cereals', picto: 'sheaf-of-rice' },
  { id: 'wheat', act: 'cereals', picto: 'bread' },
  { id: 'tomato', act: 'vegetables', picto: 'tomato' },
  { id: 'onion', act: 'vegetables', picto: 'onion' },
  { id: 'cabbage', act: 'vegetables', picto: 'leafy-green' },
  { id: 'lettuce', act: 'vegetables', picto: 'green-salad' },
  { id: 'carrot', act: 'vegetables', picto: 'carrot' },
  { id: 'okra', act: 'vegetables', picto: 'pea-pod' },
  { id: 'pepper', act: 'vegetables', picto: 'bell-pepper' },
  { id: 'chili', act: 'vegetables', picto: 'hot-pepper' },
  { id: 'eggplant', act: 'vegetables', picto: 'eggplant' },
  { id: 'cucumber', act: 'vegetables', picto: 'cucumber' },
  { id: 'garlic', act: 'vegetables', picto: 'garlic' },
  { id: 'beans', act: 'vegetables', picto: 'beans' },
  { id: 'broccoli', act: 'vegetables', picto: 'broccoli' },
  { id: 'mango', act: 'fruits', picto: 'mango' },
  { id: 'banana', act: 'fruits', picto: 'banana' },
  { id: 'pineapple', act: 'fruits', picto: 'pineapple' },
  { id: 'avocado', act: 'fruits', picto: 'avocado' },
  { id: 'orange', act: 'fruits', picto: 'tangerine' },
  { id: 'lemon', act: 'fruits', picto: 'lemon' },
  { id: 'watermelon', act: 'fruits', picto: 'watermelon' },
  { id: 'melon', act: 'fruits', picto: 'melon' },
  { id: 'coconut', act: 'fruits', picto: 'coconut' },
  { id: 'strawberry', act: 'fruits', picto: 'strawberry' },
  { id: 'grapes', act: 'fruits', picto: 'grapes' },
  { id: 'peach', act: 'fruits', picto: 'peach' },
  { id: 'cassava', act: 'tubers', picto: 'potato' },
  { id: 'yam', act: 'tubers', picto: 'potato' },
  { id: 'sweet_potato', act: 'tubers', picto: 'roasted-sweet-potato' },
  { id: 'potato', act: 'tubers', picto: 'potato' },
  { id: 'ginger', act: 'tubers', picto: 'ginger-root' },
  { id: 'peanut', act: 'cash_crops', picto: 'peanuts' },
  { id: 'cashew', act: 'cash_crops', picto: 'chestnut' },
  { id: 'cotton', act: 'cash_crops', picto: 'yarn' },
  { id: 'coffee', act: 'cash_crops', picto: 'hot-beverage' },
  { id: 'cocoa', act: 'cash_crops', picto: 'chocolate-bar' },
  { id: 'oil_palm', act: 'cash_crops', picto: 'palm-tree' },
  { id: 'sunflower', act: 'cash_crops', picto: 'sunflower' },
  { id: 'olive', act: 'cash_crops', picto: 'olive' },
  { id: 'broilers', act: 'poultry', picto: 'poultry-leg' },
  { id: 'layers', act: 'poultry', picto: 'egg' },
  { id: 'local_chicken', act: 'poultry', picto: 'rooster' },
  { id: 'chicks', act: 'poultry', picto: 'baby-chick' },
  { id: 'ducks', act: 'poultry', picto: 'duck' },
  { id: 'turkeys', act: 'poultry', picto: 'turkey' },
  { id: 'beef', act: 'cattle', picto: 'ox' },
  { id: 'dairy', act: 'cattle', picto: 'glass-of-milk' },
  { id: 'goat', act: 'goats', picto: 'goat' },
  { id: 'sheep', act: 'goats', picto: 'ewe' },
  { id: 'tilapia', act: 'fish', picto: 'fish' },
  { id: 'catfish', act: 'fish', picto: 'tropical-fish' },
  { id: 'shrimp', act: 'fish', picto: 'shrimp' },
];
export const cropLabel = (id: string) => `crop.${id}` as TKey;
const KNOWN = new Map(CROPS.map((c) => [c.id, c]));
export const isKnownCrop = (id: string) => KNOWN.has(id);
// A product the list lacks is kept as "<production>:<the farmer's words>".
const own = (id: string) => /^([a-z_]+):(.+)$/.exec(id);
export const ownCrop = (act: string, words: string) => `${act}:${words.trim().replace(/\s+/g, ' ').slice(0, 28)}`;
export const cropAct = (id: string) => KNOWN.get(id)?.act ?? own(id)?.[1];
// A crop of the list in the reader's language, or the farmer's own words.
export const cropName = (id: string, t: (k: TKey) => string) => (KNOWN.has(id) ? t(cropLabel(id)) : own(id)?.[2] ?? id);
// For search: lower case, no accents.
export const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
// Every production of a project (older ones have only the main one).
export const projectActs = (p: { activity: string; activities?: string[] }) =>
  p.activities?.length ? p.activities : p.activity ? [p.activity] : [];
export const cropsOf = (act: string) => CROPS.filter((c) => c.act === act);
export const cropPicto = (id: string) => KNOWN.get(id)?.picto;

// The drawing of a project: its first crop, else its production.
export const projectPicto = (p: { activity: string; crops?: string[] }): PictoName =>
  (p.crops ?? []).map(cropPicto).find(Boolean) || activityPicto(p.activity);

// "Tomato + Onion", "Okra + Broilers + 2 more"
export function cropsName(ids: string[], t: (k: TKey, v?: Record<string, string | number>) => string) {
  const names = ids.map((c) => cropName(c, t));
  return names.length > 3 ? `${names.slice(0, 2).join(' + ')} + ${t('proj.andMore', { n: names.length - 2 })}` : names.join(' + ');
}
