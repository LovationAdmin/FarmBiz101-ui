import { api } from './api';

export type AdvisorMessage = { question: string; answer: string; created_at: string };
export type AdvisorState = { enabled: boolean; per_day: number; left: number; history: AdvisorMessage[] };

// The last answers are kept on the phone, so they can be read again offline.
const key = (farmId: string) => `fb.advisor.${farmId}`;

export function cachedAdvisor(farmId: string): AdvisorState | null {
  try {
    const v = localStorage.getItem(key(farmId));
    return v ? (JSON.parse(v) as AdvisorState) : null;
  } catch {
    return null;
  }
}

function keep(farmId: string, s: AdvisorState) {
  try {
    localStorage.setItem(key(farmId), JSON.stringify(s));
  } catch {
    /* storage full or blocked: answers stay on screen only */
  }
}

export async function getAdvisor(farmId: string): Promise<AdvisorState> {
  const s = await api<AdvisorState>('GET', `/farms/${farmId}/advisor`);
  keep(farmId, s);
  return s;
}

// The model can take a while on a slow network: wait up to a minute.
export async function askAdvisor(farmId: string, question: string, prev: AdvisorState | null): Promise<AdvisorState> {
  const r = await api<{ answer: string; left: number }>('POST', `/farms/${farmId}/advisor`, { question }, 60000);
  const next: AdvisorState = {
    enabled: true,
    per_day: prev?.per_day ?? 10,
    left: r.left,
    history: [{ question, answer: r.answer, created_at: new Date().toISOString() }, ...(prev?.history ?? [])].slice(0, 20),
  };
  keep(farmId, next);
  return next;
}
