import { useEffect, useState } from 'react';
import { api, type ServerTask } from './api';

export type Team = { farm_id: string; farm_name: string; owner: string; role: 'manager' | 'worker' };
export type WorkData = {
  farm_name: string;
  me: { id: string; name: string; role: 'manager' | 'worker' };
  projects: { id: string; name: string; activity: string; stage: 'prepare' | 'sow' | 'grow' | 'harvest' | 'sell' | 'done'; harvest_on: string | null }[];
  tasks: ServerTask[];
  team: { id: string; name: string; role: 'manager' | 'worker' }[];
};

// The farms where I work, given by their owners. Empty offline.
export function useTeams() {
  const [teams, setTeams] = useState<Team[]>([]);
  useEffect(() => {
    if (navigator.onLine) api<Team[]>('GET', '/me/teams').then(setTeams).catch(() => {});
  }, []);
  return teams;
}

const dataKey = (fid: string) => `fb.work.data.${fid}`;
const queueKey = (fid: string) => `fb.work.queue.${fid}`;
type Pending = { id: string; body: Partial<ServerTask> };

function read<T>(k: string, d: T): T {
  try { const v = localStorage.getItem(k); return v ? (JSON.parse(v) as T) : d; } catch { return d; }
}
function write(k: string, v: unknown) {
  try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* full or blocked */ }
}

// Tasks changed offline wait here, then go out in order with the network.
async function flush(fid: string) {
  const q = read<Pending[]>(queueKey(fid), []);
  while (q.length && navigator.onLine) {
    try {
      await api('PUT', `/farms/${fid}/work/tasks/${q[0].id}`, q[0].body);
    } catch (e) {
      const status = (e as { status?: number }).status ?? 0;
      if (status === 0 || status >= 500) break; // try again later
    }
    q.shift();
    write(queueKey(fid), q);
  }
}

export function useWork(fid: string) {
  const [data, setData] = useState<WorkData | null>(() => read<WorkData | null>(dataKey(fid), null));
  const [error, setError] = useState<number | null>(null);
  // How many ticks still wait for the network, for the sync badge.
  const [pending, setPending] = useState(() => read<Pending[]>(queueKey(fid), []).length);
  const count = () => setPending(read<Pending[]>(queueKey(fid), []).length);
  async function refresh() {
    if (!navigator.onLine) return;
    await flush(fid);
    count();
    try {
      const d = await api<WorkData>('GET', `/farms/${fid}/work`);
      write(dataKey(fid), d);
      setData(d);
      setError(null);
    } catch (e) {
      setError((e as { status?: number }).status ?? 0);
    }
  }
  useEffect(() => {
    void refresh();
    const on = () => void refresh();
    window.addEventListener('online', on);
    return () => window.removeEventListener('online', on);
  }, [fid]); // eslint-disable-line react-hooks/exhaustive-deps

  // Shown at once, sent when possible.
  function saveTask(task: ServerTask) {
    const next = data ? { ...data, tasks: [...data.tasks.filter((x) => x.id !== task.id), task] } : data;
    if (next) { setData(next); write(dataKey(fid), next); }
    const q = read<Pending[]>(queueKey(fid), []);
    q.push({ id: task.id, body: task });
    write(queueKey(fid), q);
    count();
    void flush(fid).then(count);
  }
  return { data, error, refresh, saveTask, pending };
}
