const BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:8080/api/v1';

export class ApiError extends Error {
  constructor(public status: number, public code: string, public retryAfter?: number, public devCode?: string) {
    super(code);
  }
}

let token: string | null = null;
try { token = localStorage.getItem('fb.token'); } catch {}
let onUnauthorized: (() => void) | null = null;

export function setToken(t: string | null) {
  token = t;
  try {
    if (t) localStorage.setItem('fb.token', t);
    else localStorage.removeItem('fb.token');
  } catch {}
}
export const getToken = () => token;
export const onSessionExpired = (fn: () => void) => { onUnauthorized = fn; };

export async function api<T>(method: string, path: string, body?: unknown, timeoutMs = 15000): Promise<T> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  let res: Response;
  try {
    res = await fetch(BASE + path, {
      method,
      headers: {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: ctrl.signal,
    });
  } catch {
    throw new ApiError(0, 'network');
  } finally {
    clearTimeout(timer);
  }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token) onUnauthorized?.();
    throw new ApiError(res.status, data.code ?? 'generic', data.retry_after, data.dev_code);
  }
  return data as T;
}

export type User = { id: string; phone: string; name: string; country: string; language: string; report_every?: ReportEvery; budget_alert?: boolean };
export type ReportEvery = 'off' | 'month' | 'quarter' | 'half' | 'year';
export type PaymentAccount = { provider: string; account: string; name: string };
export type Farm = {
  id: string; name: string; currency: string; location: string;
  size_hectares: number | null; activities: string[]; payment_accounts: PaymentAccount[];
  lat: number | null; lon: number | null;
};
export type ServerTx = {
  id: string; farm_id: string; kind: 'income' | 'expense'; amount: number;
  category: string; note: string; occurred_on: string; updated_at: string;
  activity: string; quantity: number | null; unit: string; unit_price: number | null;
  payment_method: 'cash' | 'mobile_money' | 'bank' | 'other'; party: string; paid: boolean; paid_on: string | null;
  product_id: string; project_id?: string; has_receipt?: boolean; payment_provider: string;
  installments: { id: string; due_on: string; amount: number; paid_on: string; method: string }[];
};
export type ServerProduct = {
  id: string; name: string; picto: string; kind: 'produce' | 'animal' | 'input'; activity: string; unit: string;
  price: number | null; low_stock: number | null; for_sale: boolean; on_hand: number; updated_at: string;
};
export type ServerMove = {
  id: string; product_id: string; type: 'in' | 'loss' | 'use' | 'count'; quantity: number; occurred_on: string; note: string; updated_at: string;
};
export type ServerProject = {
  id: string; name: string; activity: string; stage: 'prepare' | 'sow' | 'grow' | 'harvest' | 'sell' | 'done';
  area: number | null; area_unit: 'ha' | 'm2' | 'acre'; started_on: string; harvest_on: string | null; ended_on: string | null;
  budget: number | null; note: string; expected_yield: number | null; yield_unit: string; expected_price: number | null; budget_lines?: Record<string, number>; crops?: string[]; activities?: string[]; updated_at: string;
};
export type ServerMember = { id: string; name: string; phone: string; role: 'manager' | 'worker'; daily_pay: number | null; app_access: boolean; updated_at: string };
export type ServerTask = {
  id: string; project_id: string; title: string; picto: string; due_on: string | null; member_id: string | null; done_on: string | null; updated_at: string;
};

// Send or fetch an image (a receipt photo) instead of JSON.
export async function apiBlob(method: 'PUT' | 'GET', path: string, body?: Blob, timeoutMs = 30000): Promise<Blob | undefined> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  let res: Response;
  try {
    res = await fetch(BASE + path, {
      method,
      headers: { ...(body ? { 'Content-Type': body.type || 'image/jpeg' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body, signal: ctrl.signal,
    });
  } catch {
    throw new ApiError(0, 'network');
  } finally {
    clearTimeout(timer);
  }
  if (!res.ok) {
    if (res.status === 401 && token) onUnauthorized?.();
    const data = await res.json().catch(() => ({}));
    throw new ApiError(res.status, data.code ?? 'generic');
  }
  return res.status === 204 ? undefined : res.blob();
}
