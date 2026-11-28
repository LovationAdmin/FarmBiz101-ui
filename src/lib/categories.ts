import {
  Apple, Beef, Bug, Coins, Droplets, Egg, Fuel, HandCoins, HandHelping, LandPlot, Package,
  Sprout, Syringe, Tractor, Truck, Users, Wheat, Wrench, FlaskConical, Fish, Bird, Carrot, Bean,
  Leaf, Coffee, Rabbit, Hexagon, PiggyBank, type LucideIcon,
} from 'lucide-react';
import type { TKey } from '@/i18n';

export type Kind = 'income' | 'expense';
export type Category = { id: string; kind: Kind; icon: LucideIcon };

export const CATEGORIES: Category[] = [
  { id: 'crop_sale', kind: 'income', icon: Wheat },
  { id: 'livestock_sale', kind: 'income', icon: Beef },
  { id: 'animal_products', kind: 'income', icon: Egg },
  { id: 'service', kind: 'income', icon: Tractor },
  { id: 'support', kind: 'income', icon: HandHelping },
  { id: 'other_income', kind: 'income', icon: Coins },
  { id: 'seeds', kind: 'expense', icon: Sprout },
  { id: 'fertilizer', kind: 'expense', icon: FlaskConical },
  { id: 'pesticide', kind: 'expense', icon: Bug },
  { id: 'feed', kind: 'expense', icon: Package },
  { id: 'veterinary', kind: 'expense', icon: Syringe },
  { id: 'labor', kind: 'expense', icon: Users },
  { id: 'fuel', kind: 'expense', icon: Fuel },
  { id: 'equipment', kind: 'expense', icon: Wrench },
  { id: 'transport', kind: 'expense', icon: Truck },
  { id: 'water', kind: 'expense', icon: Droplets },
  { id: 'land', kind: 'expense', icon: LandPlot },
  { id: 'other_expense', kind: 'expense', icon: HandCoins },
];

export function categoryOf(id: string, kind: Kind): Category {
  return CATEGORIES.find((c) => c.id === id) ?? CATEGORIES.find((c) => c.id === (kind === 'income' ? 'other_income' : 'other_expense'))!;
}
export const catLabel = (id: string) => `cat.${id}` as TKey;

export const ACTIVITIES: { id: string; icon: LucideIcon }[] = [
  { id: 'cereals', icon: Wheat },
  { id: 'vegetables', icon: Carrot },
  { id: 'fruits', icon: Apple },
  { id: 'tubers', icon: Bean },
  { id: 'cash_crops', icon: Coffee },
  { id: 'poultry', icon: Bird },
  { id: 'cattle', icon: Beef },
  { id: 'goats', icon: Rabbit },
  { id: 'pigs', icon: PiggyBank },
  { id: 'fish', icon: Fish },
  { id: 'bees', icon: Hexagon },
];
export const actLabel = (id: string) => `act.${id}` as TKey;
export const LeafIcon = Leaf;
