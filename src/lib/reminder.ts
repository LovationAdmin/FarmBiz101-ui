import { api } from './api';

const KEY = 'fb.remindHour';
export const reminderHour = (): number | null => {
  try { const v = localStorage.getItem(KEY); return v ? Number(v) : null; } catch { return null; }
};

export const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

function b64ToBytes(b64: string) {
  const s = atob((b64 + '='.repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}

// Asks for notifications and registers this phone. hour 0: no evening
// reminder, only summaries, budget warnings and news.
export async function subscribePush(hour: number): Promise<'ok' | 'denied' | 'unavailable'> {
  if (!pushSupported()) return 'unavailable';
  const { key, enabled } = await api<{ key: string; enabled: boolean }>('GET', '/push/key');
  if (!enabled) return 'unavailable';
  if ((await Notification.requestPermission()) !== 'granted') return 'denied';
  const reg = await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription())
    ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(key) }));
  const json = sub.toJSON();
  await api('POST', '/push/subscribe', {
    endpoint: json.endpoint, keys: json.keys,
    time_zone: Intl.DateTimeFormat().resolvedOptions().timeZone, remind_hour: hour,
  });
  return 'ok';
}

export async function enableReminder(hour: number) {
  const r = await subscribePush(hour);
  if (r === 'ok') try { localStorage.setItem(KEY, String(hour)); } catch {}
  return r;
}

// Notifications this phone already allows (no question asked).
export const pushGranted = () => pushSupported() && Notification.permission === 'granted';

// keepPush: summaries or budget warnings still wanted, so the phone stays
// registered, only without the evening reminder.
export async function disableReminder(keepPush = false) {
  try { localStorage.removeItem(KEY); } catch {}
  if (!pushSupported()) return;
  if (keepPush && Notification.permission === 'granted') { await subscribePush(0).catch(() => {}); return; }
  const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
  if (!sub) return;
  await api('DELETE', '/push/subscribe', { endpoint: sub.endpoint }).catch(() => {});
  await sub.unsubscribe();
}
