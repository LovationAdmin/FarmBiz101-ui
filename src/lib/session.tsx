import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, getToken, onSessionExpired, setToken, type Farm, type User } from './api';
import { db } from './db';
import { startSync, stopSync } from './sync';

// The profile and farm are cached so the app opens with no network.
function load<T>(key: string): T | null {
  try { const v = localStorage.getItem(key); return v ? (JSON.parse(v) as T) : null; } catch { return null; }
}
function store(key: string, v: unknown) {
  try { v == null ? localStorage.removeItem(key) : localStorage.setItem(key, JSON.stringify(v)); } catch {}
}

// A farm where the user works as a team member (not the owner).
export type Work = { farmId: string; farmName: string; role: 'manager' | 'worker' };

type Session = {
  user: User | null;
  farm: Farm | null;
  work: Work | null;
  setWork: (w: Work | null) => void;
  signedIn: boolean;
  signIn: (token: string, user: User) => Promise<void>;
  setUser: (u: User) => void;
  setFarm: (f: Farm) => void;
  signOut: () => Promise<void>;
};
const Ctx = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [signedIn, setSignedIn] = useState(() => !!getToken());
  const [user, setUserState] = useState<User | null>(() => load('fb.user'));
  const [farm, setFarmState] = useState<Farm | null>(() => load('fb.farm'));
  const [work, setWorkState] = useState<Work | null>(() => load('fb.work'));
  const setWork = useCallback((w: Work | null) => { setWorkState(w); store('fb.work', w); }, []);

  const setUser = useCallback((u: User) => { setUserState(u); store('fb.user', u); }, []);
  const setFarm = useCallback((f: Farm) => { setFarmState(f); store('fb.farm', f); }, []);

  const signOut = useCallback(async () => {
    setToken(null);
    stopSync();
    store('fb.user', null);
    store('fb.farm', null);
    // Everything of this farm leaves the phone: it may be shared.
    await Promise.all(db.tables.map((t) => t.clear()));
    // The language and voice help stay: they belong to whoever holds the phone.
    try {
      for (const k of Object.keys(localStorage)) if (k.startsWith('fb.') && k !== 'fb.lang' && k !== 'fb.voice') localStorage.removeItem(k);
    } catch { /* storage blocked */ }
    setUserState(null);
    setFarmState(null);
    setWorkState(null);
    setSignedIn(false);
  }, []);

  const loadFarm = useCallback(async () => {
    const farms = await api<Farm[]>('GET', '/farms');
    if (farms[0]) setFarm(farms[0]);
    return farms[0] ?? null;
  }, [setFarm]);

  const signIn = useCallback(async (token: string, u: User) => {
    setToken(token);
    setUser(u);
    await loadFarm().catch(() => null);
    setSignedIn(true);
  }, [setUser, loadFarm]);

  useEffect(() => onSessionExpired(() => { void signOut(); }), [signOut]);

  // Sliding session: a fresh token on each opening with network.
  useEffect(() => {
    if (!signedIn) return;
    api<{ token: string; user: User }>('GET', '/auth/me')
      .then(({ token, user }) => { setToken(token); setUser(user); return loadFarm(); })
      .catch(() => {});
  }, [signedIn, setUser, loadFarm]);

  useEffect(() => { if (signedIn && farm) startSync(farm.id); }, [signedIn, farm]);

  const value = useMemo(
    () => ({ user, farm, work, setWork, signedIn, signIn, setUser, setFarm, signOut }),
    [user, farm, work, setWork, signedIn, signIn, setUser, setFarm, signOut],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useSession outside SessionProvider');
  return c;
}
