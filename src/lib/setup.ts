import { useSyncExternalStore } from 'react';

// Where the farmer is in setting up the farm, kept per farm on the phone.
export type SetupState = { step: number; done: boolean };
const key = (fid: string) => `fb.setup.${fid}`;
const listeners = new Set<() => void>();
const cache = new Map<string, SetupState | null>();

function read(fid: string): SetupState | null {
  if (cache.has(fid)) return cache.get(fid)!;
  let v: SetupState | null = null;
  try { const s = localStorage.getItem(key(fid)); v = s ? (JSON.parse(s) as SetupState) : null; } catch { /* blocked */ }
  cache.set(fid, v);
  return v;
}

export function setSetup(fid: string, s: SetupState) {
  cache.set(fid, s);
  try { localStorage.setItem(key(fid), JSON.stringify(s)); } catch { /* blocked */ }
  listeners.forEach((l) => l());
}

export function useSetup(fid: string | undefined) {
  return useSyncExternalStore(
    (l) => { listeners.add(l); return () => listeners.delete(l); },
    () => (fid ? read(fid) : null),
  );
}
