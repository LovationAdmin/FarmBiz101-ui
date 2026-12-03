import type { TKey } from '@/i18n';
import type { PictoName } from './pictos';
import { activityPicto } from './projects';
import { CROP_RANK } from './cropRank';

// What exactly is grown or raised, under each production of the books, with
// the regions where it is common (af Africa, as Asia, la Latin America, eu
// Europe): those of the farmer's region come first in the list.
export type Region = 'af' | 'as' | 'la' | 'eu';
export const CROPS: { id: string; act: string; picto: PictoName; r: string }[] = [
  { id: 'maize', act: 'cereals', picto: 'ear-of-corn', r: 'af as la eu' },
  { id: 'rice', act: 'cereals', picto: 'sheaf-of-rice', r: 'af as la eu' },
  { id: 'millet', act: 'cereals', picto: 'sheaf-of-rice', r: 'af as' },
  { id: 'sorghum', act: 'cereals', picto: 'sheaf-of-rice', r: 'af as la' },
  { id: 'wheat', act: 'cereals', picto: 'bread', r: 'eu as af la' },
  { id: 'fonio', act: 'cereals', picto: 'sheaf-of-rice', r: 'af' },
  { id: 'barley', act: 'cereals', picto: 'sheaf-of-rice', r: 'eu as af' },
  { id: 'teff', act: 'cereals', picto: 'sheaf-of-rice', r: 'ET' },
  { id: 'quinoa', act: 'cereals', picto: 'sheaf-of-rice', r: 'la' },
  { id: 'oats', act: 'cereals', picto: 'sheaf-of-rice', r: 'eu la' },
  { id: 'tomato', act: 'vegetables', picto: 'tomato', r: 'af as la eu' },
  { id: 'onion', act: 'vegetables', picto: 'onion', r: 'af as la eu' },
  { id: 'shallot', act: 'vegetables', picto: 'onion', r: 'af eu as' },
  { id: 'cabbage', act: 'vegetables', picto: 'leafy-green', r: 'af as la eu' },
  { id: 'lettuce', act: 'vegetables', picto: 'green-salad', r: 'af as la eu' },
  { id: 'carrot', act: 'vegetables', picto: 'carrot', r: 'af as la eu' },
  { id: 'okra', act: 'vegetables', picto: 'pea-pod', r: 'af as la' },
  { id: 'pepper', act: 'vegetables', picto: 'bell-pepper', r: 'af as la eu' },
  { id: 'chili', act: 'vegetables', picto: 'hot-pepper', r: 'af as la eu' },
  { id: 'eggplant', act: 'vegetables', picto: 'eggplant', r: 'af as la eu' },
  { id: 'garden_egg', act: 'vegetables', picto: 'eggplant', r: 'af' },
  { id: 'cucumber', act: 'vegetables', picto: 'cucumber', r: 'af as la eu' },
  { id: 'zucchini', act: 'vegetables', picto: 'cucumber', r: 'eu la' },
  { id: 'pumpkin', act: 'vegetables', picto: 'melon', r: 'af as la eu' },
  { id: 'garlic', act: 'vegetables', picto: 'garlic', r: 'af as la eu' },
  { id: 'beans', act: 'vegetables', picto: 'beans', r: 'af as la eu' },
  { id: 'green_beans', act: 'vegetables', picto: 'pea-pod', r: 'eu af la' },
  { id: 'peas', act: 'vegetables', picto: 'pea-pod', r: 'eu as' },
  { id: 'spinach', act: 'vegetables', picto: 'leafy-green', r: 'af as la eu' },
  { id: 'amaranth', act: 'vegetables', picto: 'leafy-green', r: 'af IN BD MX GT' },
  { id: 'moringa', act: 'vegetables', picto: 'herb', r: 'af IN PH' },
  { id: 'bok_choy', act: 'vegetables', picto: 'leafy-green', r: 'as' },
  { id: 'leek', act: 'vegetables', picto: 'leafy-green', r: 'eu' },
  { id: 'broccoli', act: 'vegetables', picto: 'broccoli', r: 'eu as la' },
  { id: 'mushroom', act: 'vegetables', picto: 'mushroom', r: 'af as la eu' },
  { id: 'cowpea', act: 'vegetables', picto: 'beans', r: 'af as la' },
  { id: 'chickpea', act: 'vegetables', picto: 'beans', r: 'as af' },
  { id: 'lentil', act: 'vegetables', picto: 'beans', r: 'as af eu' },
  { id: 'mango', act: 'fruits', picto: 'mango', r: 'af as la' },
  { id: 'banana', act: 'fruits', picto: 'banana', r: 'af as la eu' },
  { id: 'plantain', act: 'fruits', picto: 'banana', r: 'af la as' },
  { id: 'pineapple', act: 'fruits', picto: 'pineapple', r: 'af as la' },
  { id: 'avocado', act: 'fruits', picto: 'avocado', r: 'af la' },
  { id: 'papaya', act: 'fruits', picto: 'melon', r: 'af as la' },
  { id: 'orange', act: 'fruits', picto: 'tangerine', r: 'af as la eu' },
  { id: 'lemon', act: 'fruits', picto: 'lemon', r: 'af as la eu' },
  { id: 'guava', act: 'fruits', picto: 'green-apple', r: 'af as la' },
  { id: 'passion_fruit', act: 'fruits', picto: 'grapes', r: 'la KE UG CM CI ZA' },
  { id: 'watermelon', act: 'fruits', picto: 'watermelon', r: 'af as la eu' },
  { id: 'melon', act: 'fruits', picto: 'melon', r: 'af as la eu' },
  { id: 'coconut', act: 'fruits', picto: 'coconut', r: 'af as la' },
  { id: 'dates', act: 'fruits', picto: 'palm-tree', r: 'af as' },
  { id: 'lychee', act: 'fruits', picto: 'cherries', r: 'as MG ZA' },
  { id: 'apple', act: 'fruits', picto: 'red-apple', r: 'eu as la' },
  { id: 'pear', act: 'fruits', picto: 'pear', r: 'eu as' },
  { id: 'cherry', act: 'fruits', picto: 'cherries', r: 'eu' },
  { id: 'kiwi', act: 'fruits', picto: 'kiwi-fruit', r: 'eu' },
  { id: 'blueberry', act: 'fruits', picto: 'blueberries', r: 'eu la' },
  { id: 'strawberry', act: 'fruits', picto: 'strawberry', r: 'eu la' },
  { id: 'grapes', act: 'fruits', picto: 'grapes', r: 'eu la' },
  { id: 'peach', act: 'fruits', picto: 'peach', r: 'eu as la' },
  { id: 'maad', act: 'fruits', picto: 'tangerine', r: 'SN ML BF GN CI GM' },
  { id: 'baobab', act: 'fruits', picto: 'deciduous-tree', r: 'SN ML BF NE TG BJ' },
  { id: 'tamarind', act: 'fruits', picto: 'pea-pod', r: 'af as la' },
  { id: 'cassava', act: 'tubers', picto: 'potato', r: 'af la as' },
  { id: 'yam', act: 'tubers', picto: 'potato', r: 'af' },
  { id: 'sweet_potato', act: 'tubers', picto: 'roasted-sweet-potato', r: 'af as la eu' },
  { id: 'potato', act: 'tubers', picto: 'potato', r: 'af as la eu' },
  { id: 'taro', act: 'tubers', picto: 'potato', r: 'af as' },
  { id: 'ginger', act: 'tubers', picto: 'ginger-root', r: 'af as' },
  { id: 'turmeric', act: 'tubers', picto: 'ginger-root', r: 'as' },
  { id: 'peanut', act: 'cash_crops', picto: 'peanuts', r: 'af as' },
  { id: 'cashew', act: 'cash_crops', picto: 'chestnut', r: 'af as' },
  { id: 'cotton', act: 'cash_crops', picto: 'yarn', r: 'af as' },
  { id: 'coffee', act: 'cash_crops', picto: 'hot-beverage', r: 'af la as' },
  { id: 'cocoa', act: 'cash_crops', picto: 'chocolate-bar', r: 'af la' },
  { id: 'oil_palm', act: 'cash_crops', picto: 'palm-tree', r: 'af as' },
  { id: 'sugarcane', act: 'cash_crops', picto: 'herb', r: 'af as la' },
  { id: 'tea', act: 'cash_crops', picto: 'teacup-without-handle', r: 'as af' },
  { id: 'soybean', act: 'cash_crops', picto: 'beans', r: 'la as' },
  { id: 'sesame', act: 'cash_crops', picto: 'seedling', r: 'af as' },
  { id: 'shea', act: 'cash_crops', picto: 'chestnut', r: 'af' },
  { id: 'hibiscus', act: 'cash_crops', picto: 'hibiscus', r: 'SN ML BF NE NG MX GT' },
  { id: 'vanilla', act: 'cash_crops', picto: 'herb', r: 'af la' },
  { id: 'rubber', act: 'cash_crops', picto: 'deciduous-tree', r: 'af as' },
  { id: 'rapeseed', act: 'cash_crops', picto: 'blossom', r: 'eu' },
  { id: 'flowers', act: 'cash_crops', picto: 'rose', r: 'KE ET UG CO EC ZA FR' },
  { id: 'sunflower', act: 'cash_crops', picto: 'sunflower', r: 'eu af la' },
  { id: 'olive', act: 'cash_crops', picto: 'olive', r: 'eu af' },
  { id: 'kola', act: 'cash_crops', picto: 'chestnut', r: 'CI NG GH CM GN SN' },
  { id: 'tobacco', act: 'cash_crops', picto: 'leafy-green', r: 'af as la' },
  { id: 'broilers', act: 'poultry', picto: 'poultry-leg', r: 'af as la eu' },
  { id: 'layers', act: 'poultry', picto: 'egg', r: 'af as la eu' },
  { id: 'local_chicken', act: 'poultry', picto: 'rooster', r: 'af as la eu' },
  { id: 'chicks', act: 'poultry', picto: 'baby-chick', r: 'af as la eu' },
  { id: 'guinea_fowl', act: 'poultry', picto: 'bird', r: 'af' },
  { id: 'ducks', act: 'poultry', picto: 'duck', r: 'af as la eu' },
  { id: 'turkeys', act: 'poultry', picto: 'turkey', r: 'af as la eu' },
  { id: 'geese', act: 'poultry', picto: 'goose', r: 'eu as' },
  { id: 'quail', act: 'poultry', picto: 'bird', r: 'af as la eu' },
  { id: 'pigeons', act: 'poultry', picto: 'dove', r: 'af as' },
  { id: 'beef', act: 'cattle', picto: 'ox', r: 'af as la eu' },
  { id: 'dairy', act: 'cattle', picto: 'glass-of-milk', r: 'af as la eu' },
  { id: 'buffalo', act: 'cattle', picto: 'water-buffalo', r: 'as' },
  { id: 'goat', act: 'goats', picto: 'goat', r: 'af as la eu' },
  { id: 'sheep', act: 'goats', picto: 'ewe', r: 'af as la eu' },
  { id: 'camel', act: 'goats', picto: 'camel', r: 'af as' },
  { id: 'llama', act: 'goats', picto: 'llama', r: 'la' },
  { id: 'pig', act: 'pigs', picto: 'pig', r: 'af as la eu' },
  { id: 'tilapia', act: 'fish', picto: 'fish', r: 'af as la' },
  { id: 'catfish', act: 'fish', picto: 'tropical-fish', r: 'af as la' },
  { id: 'carp', act: 'fish', picto: 'fish', r: 'as eu' },
  { id: 'trout', act: 'fish', picto: 'fish', r: 'eu la' },
  { id: 'shrimp', act: 'fish', picto: 'shrimp', r: 'as la' },
  { id: 'crab', act: 'fish', picto: 'crab', r: 'as' },
  { id: 'oysters', act: 'fish', picto: 'oyster', r: 'eu as' },
  { id: 'honey', act: 'bees', picto: 'honey-pot', r: 'af as la eu' },
  { id: 'rabbits', act: 'small_livestock', picto: 'rabbit', r: 'af as la eu' },
  { id: 'snails', act: 'small_livestock', picto: 'snail', r: 'NG GH CI CM FR MA' },
  { id: 'guinea_pigs', act: 'small_livestock', picto: 'hamster', r: 'PE BO EC CO' },
  { id: 'grasscutter', act: 'small_livestock', picto: 'hamster', r: 'GH NG BJ TG CI CM' },
  { id: 'insects', act: 'small_livestock', picto: 'cricket', r: 'af TH VN KH' },
  { id: 'horses', act: 'small_livestock', picto: 'horse', r: 'af as la eu' },
  { id: 'donkeys', act: 'small_livestock', picto: 'donkey', r: 'af as la' },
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
const REGIONS: Record<Region, string> = {
  af: 'SN CI ML BF BJ TG NE GN CM CD MG MA NG GH KE UG TZ RW ET ZM ZA MZ AO',
  as: 'IN BD PK NP PH ID VN KH',
  la: 'HT MX GT HN NI CO PE BO EC PY BR',
  eu: 'FR BE CH ES PT IT DE GB',
};
const regionOf = (country: string): Region | null =>
  (Object.keys(REGIONS) as Region[]).find((r) => REGIONS[r].split(' ').includes(country)) ?? null;

// The products of a production in the order a farmer of this country expects:
// those grown there first, most grown first (FAOSTAT), then the rest. Without
// figures for the country, the region tags decide.
export function cropsFor(act: string, country: string) {
  const all = cropsOf(act);
  const rank = CROP_RANK[country]?.split(' ');
  const region = regionOf(country);
  const here = rank
    ? rank.map((id) => all.find((c) => c.id === id)).filter((c): c is (typeof all)[number] => !!c)
    : all.filter((c) => !!region && (c.r.split(' ').includes(region) || c.r.split(' ').includes(country)));
  return { here, others: all.filter((c) => !here.includes(c)) };
}
export const cropPicto = (id: string) => KNOWN.get(id)?.picto;

// The drawing of a project: its first crop, else its production.
export const projectPicto = (p: { activity: string; crops?: string[] }): PictoName =>
  (p.crops ?? []).map(cropPicto).find(Boolean) || activityPicto(p.activity);

// "Tomato + Onion", "Okra + Broilers + 2 more"
export function cropsName(ids: string[], t: (k: TKey, v?: Record<string, string | number>) => string) {
  const names = ids.map((c) => cropName(c, t));
  return names.length > 3 ? `${names.slice(0, 2).join(' + ')} + ${t('proj.andMore', { n: names.length - 2 })}` : names.join(' + ');
}
