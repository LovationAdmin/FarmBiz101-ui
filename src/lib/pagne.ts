import { useSyncExternalStore } from 'react';
import type { TKey } from '@/i18n';

// Photographs of real cloths used as header bands (classes .pagne-<id>);
// Serer is drawn, as no free photograph of it exists.
export const PAGNES = ['kente', 'kente-ewe', 'bogolan', 'adinkra', 'peul', 'peul-indigo', 'serere'] as const;
export type Pagne = (typeof PAGNES)[number];
export const pagneLabel = (p: Pagne) => `pagne.${p}` as TKey;

// Home wears the cloth the farmer picked, or a different one each day.
const KEY = 'farmbiz.pagne';
const listeners = new Set<() => void>();
function read(): Pagne | 'daily' {
  try {
    const v = localStorage.getItem(KEY);
    return v && (PAGNES as readonly string[]).includes(v) ? (v as Pagne) : 'daily';
  } catch {
    return 'daily';
  }
}
export function setHomePagne(v: Pagne | 'daily') {
  try {
    if (v === 'daily') localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, v);
  } catch {
    /* private mode: the choice lasts for this visit only */
  }
  listeners.forEach((l) => l());
}
export function useHomePagneChoice() {
  return useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), read, () => 'daily' as const);
}
export function dailyPagne(d = new Date()): Pagne {
  const day = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);
  return PAGNES[day % PAGNES.length];
}
export function useHomePagne(): Pagne {
  const c = useHomePagneChoice();
  return c === 'daily' ? dailyPagne() : c;
}
