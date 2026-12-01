import { Delete } from 'lucide-react';
import { useI18n } from '@/i18n';

// Big keys on screen, so the amount is typed with one thumb, without the
// phone's small keyboard covering half of the screen. "000" for currencies
// without cents (FCFA, naira, shilling…), the decimal point for the others.
export function Keypad({ onKey, decimals }: { onKey: (k: string) => void; decimals: number }) {
  const { t } = useI18n();
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', decimals > 0 ? ',' : '000', '0', 'del'];
  return (
    <div className="grid grid-cols-3 gap-2" role="group" aria-label={t('entry.amount')}>
      {keys.map((k) => (
        <button key={k} type="button" onClick={() => onKey(k)}
          aria-label={k === 'del' ? t('entry.erase') : k}
          className="key num grid h-[54px] place-items-center rounded-2xl bg-surface text-[26px] font-extrabold text-ink">
          {k === 'del' ? <Delete className="h-7 w-7" strokeWidth={2} /> : k}
        </button>
      ))}
    </div>
  );
}
