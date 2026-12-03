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
export const cropsOf = (act: string) => CROPS.filter((c) => c.act === act);
export const cropPicto = (id: string) => CROPS.find((c) => c.id === id)?.picto;

// The drawing of a project: its first crop, else its production.
export const projectPicto = (p: { activity: string; crops?: string[] }): PictoName =>
  (p.crops?.length && cropPicto(p.crops[0])) || activityPicto(p.activity);

// "Tomato + Onion", "Tomato + Onion + 2"
export function cropsName(ids: string[], t: (k: TKey) => string) {
  const names = ids.map((c) => t(cropLabel(c)));
  return names.length > 3 ? `${names.slice(0, 2).join(' + ')} + ${names.length - 2}` : names.join(' + ');
}
