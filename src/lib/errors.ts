import type { TKey } from '@/i18n';
import type { ApiError } from './api';

export function errorMessage(e: unknown, t: (k: TKey, v?: Record<string, string | number>) => string) {
  const err = e as ApiError;
  const key = `err.${err?.code}` as TKey;
  const s = err?.retryAfter ?? 60;
  const known = ['invalid_phone', 'sms_cooldown', 'sms_daily_limit', 'sms_unavailable', 'rate_limited',
    'code_invalid', 'code_expired', 'code_locked', 'network',
    'advisor_limit', 'advisor_unavailable', 'advisor_busy', 'advisor_refused', 'advisor_error'];
  if (known.includes(err?.code)) return t(key, { s, h: Math.max(1, Math.ceil(s / 3600)) });
  return t('err.generic');
}
