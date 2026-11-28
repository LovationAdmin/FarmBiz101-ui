import { toast } from 'sonner';
import { useI18n } from '@/i18n';
import { useSyncStatus } from '@/lib/hooks';
import { syncNow } from '@/lib/sync';
import { Picto } from './Picto';

export function SyncBadge({ farmId }: { farmId?: string }) {
  const { t } = useI18n();
  const { online, pending, syncing } = useSyncStatus(farmId);

  let picto: 'check-mark-button' | 'cloud' | 'hourglass-not-done' | 'counterclockwise-arrows-button' = 'check-mark-button';
  let text = t('sync.ok');
  let tone = 'bg-surface text-muted';
  if (!online) { picto = 'cloud'; text = pending ? t('sync.pending', { n: pending }) : t('sync.offline'); tone = 'bg-harvest-soft text-ink'; }
  else if (syncing) { picto = 'counterclockwise-arrows-button'; text = t('sync.syncing'); }
  else if (pending) { picto = 'hourglass-not-done'; text = t('sync.pending', { n: pending }); tone = 'bg-harvest-soft text-ink'; }

  return (
    <button
      type="button"
      onClick={() => (online ? syncNow() : toast(t('sync.offlineHelp')))}
      className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3 text-[13px] font-bold shadow-card ${tone}`}
      aria-live="polite"
    >
      <Picto name={picto} size={20} className={syncing ? 'animate-spin' : ''} />
      {text}
    </button>
  );
}
