import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useI18n } from '@/i18n';
import type { Pagne } from '@/lib/pagne';

// Back arrow, one title, at most one or two quiet actions.
export function ScreenHeader({ title, back = -1, actions, motif = 'kente' }: { title: ReactNode; back?: string | -1 | null; actions?: ReactNode; motif?: Pagne }) {
  const navigate = useNavigate();
  const { t } = useI18n();
  return (
    <header className="safe-top sticky top-0 z-10 bg-bg/95 backdrop-blur">
      <div className={`pagne-strip pagne-${motif}`} aria-hidden="true" />
      <div className="mx-auto flex min-h-[60px] max-w-xl items-center gap-1 px-2">
        {back !== null && (
          <button type="button" onClick={() => (back === -1 ? navigate(-1) : navigate(back))}
            className="grid h-11 w-11 place-items-center rounded-full transition-colors duration-150 active:bg-sunken" aria-label={t('common.back')}>
            <ArrowLeft className="h-6 w-6" strokeWidth={2.25} />
          </button>
        )}
        <h1 className={`min-w-0 flex-1 truncate text-[21px] font-extrabold ${back === null ? 'px-2' : ''}`}>{title}</h1>
        {actions}
      </div>
    </header>
  );
}
