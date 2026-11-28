import { useSyncExternalStore } from 'react';

// A 4-digit code that guards the app on a shared phone. Only a salted hash
// is kept, on the phone; forgetting it means signing in again by SMS.
const KEY = 'fb.pin';
const AWAY_MS = 60_000;
let locked = !!read();
let hiddenAt = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function read(): { salt: string; hash: string } | null {
  try { const v = localStorage.getItem(KEY); return v ? JSON.parse(v) : null; } catch { return null; }
}
async function digest(pin: string, salt: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${salt}:${pin}`));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export const hasPin = () => !!read();
export async function setPin(pin: string) {
  const salt = [...crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(16).padStart(2, '0')).join('');
  localStorage.setItem(KEY, JSON.stringify({ salt, hash: await digest(pin, salt) }));
  emit();
}
export function removePin() {
  try { localStorage.removeItem(KEY); } catch {}
  locked = false;
  emit();
}
export async function unlock(pin: string) {
  const p = read();
  if (!p || (await digest(pin, p.salt)) === p.hash) { locked = false; emit(); return true; }
  return false;
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') hiddenAt = Date.now();
    else if (read() && hiddenAt && Date.now() - hiddenAt > AWAY_MS) { locked = true; emit(); }
  });
}

const subscribe = (cb: () => void) => { listeners.add(cb); return () => { listeners.delete(cb); }; };
export const useLocked = () => useSyncExternalStore(subscribe, () => locked);
export const usePinSet = () => useSyncExternalStore(subscribe, hasPin);

// Amounts hidden (blurred) when showing the phone to someone.
const PKEY = 'fb.hideAmounts';
function applyPrivacy(on: boolean) { document.documentElement.classList.toggle('hide-amounts', on); }
let hidden = (() => { try { return localStorage.getItem(PKEY) === '1'; } catch { return false; } })();
if (typeof document !== 'undefined') applyPrivacy(hidden);
export function setHideAmounts(on: boolean) {
  hidden = on;
  try { localStorage.setItem(PKEY, on ? '1' : '0'); } catch {}
  applyPrivacy(on);
  emit();
}
export const useHideAmounts = () => useSyncExternalStore(subscribe, () => hidden);
