import { toast } from 'sonner';
import { useI18n } from '@/i18n';
import { useSyncStatus } from '@/lib/hooks';
import { syncNow } from '@/lib/sync';

// A small status dot: green when up to date, amber when entries wait for the network.
export function SyncBadge({ farmId }: { farmId?: string }) {
  const { t } = useI18n();
  const { online, pending, syncing } = useSyncStatus(farmId);
  const waiting = !online || pending > 0;
  const text = !online ? (pending ? t('sync.pending', { n: pending }) : t('sync.offline'))
    : syncing ? t('sync.syncing') : pending ? t('sync.pending', { n: pending }) : t('sync.ok');
  return (
    <button type="button" onClick={() => (online ? syncNow() : toast(t('sync.offlineHelp')))}
      className="inline-flex min-h-[40px] items-center gap-2 rounded-full px-3 text-[14px] text-muted transition-colors duration-150 active:bg-sunken"
      aria-live="polite">
      <span className={`h-2 w-2 rounded-full ${waiting ? 'bg-harvest' : 'bg-income'}`} aria-hidden="true" />
      {text}
    </button>
  );
}
