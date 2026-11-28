import { Check, CloudOff, LoaderCircle, UploadCloud } from 'lucide-react';
import { useI18n } from '@/i18n';
import { useSyncStatus } from '@/lib/hooks';
import { syncNow } from '@/lib/sync';
import { toast } from 'sonner';

export function SyncBadge({ farmId }: { farmId?: string }) {
  const { t } = useI18n();
  const { online, pending, syncing } = useSyncStatus(farmId);

  let icon = <Check className="h-4 w-4" />;
  let text = t('sync.ok');
  if (!online) { icon = <CloudOff className="h-4 w-4" />; text = pending ? t('sync.pending', { n: pending }) : t('sync.offline'); }
  else if (syncing) { icon = <LoaderCircle className="h-4 w-4 animate-spin" />; text = t('sync.syncing'); }
  else if (pending) { icon = <UploadCloud className="h-4 w-4" />; text = t('sync.pending', { n: pending }); }

  return (
    <button
      type="button"
      onClick={() => (online ? syncNow() : toast(t('sync.offlineHelp')))}
      className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 text-[13px] font-semibold
        ${!online || pending ? 'border-dashed border-harvest text-harvest' : 'border-board-line text-chalk-dim'}`}
      aria-live="polite"
    >
      {icon}
      {text}
    </button>
  );
}
