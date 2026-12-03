import { useEffect, useState, type ReactNode } from 'react';
import { Check, ChevronDown, X } from 'lucide-react';
import { useI18n } from '@/i18n';

// A panel that slides up from the bottom, within reach of the thumb.
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const { t } = useI18n();
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    addEventListener('keydown', esc);
    return () => removeEventListener('keydown', esc);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title}
        className="sheet-up max-h-[85dvh] w-full max-w-xl overflow-y-auto rounded-t-[28px] bg-surface p-4 pb-[calc(2rem+env(safe-area-inset-bottom))]"
        onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-sunken" aria-hidden="true" />
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-[20px] font-extrabold">{title}</h2>
          <button type="button" onClick={onClose} aria-label={t('common.cancel')} className="grid h-12 w-12 place-items-center rounded-full bg-sunken active:scale-95">
            <X className="h-6 w-6" strokeWidth={2.5} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

// A big button that opens a sheet of choices, instead of a tiny native select.
export function SheetSelect<T extends string>({ id, label, value, options, onChange }: {
  id: string; label: string; value: T; options: { value: T; label: string; side?: string }[]; onChange: (v: T) => void;
}) {
  const [open, setOpen] = useState(false);
  const cur = options.find((o) => o.value === value);
  return (
    <>
      <button type="button" id={id} aria-haspopup="dialog" onClick={() => setOpen(true)}
        className="flex h-16 w-full items-center gap-3 rounded-2xl border-2 border-line/[0.12] bg-surface px-4 text-left shadow-card active:scale-[0.99]">
        <span className="min-w-0 flex-1 truncate text-[18px] font-bold">{cur?.label ?? value}</span>
        {cur?.side && <span className="num text-[16px] text-muted">{cur.side}</span>}
        <ChevronDown className="h-6 w-6 text-muted" strokeWidth={2.5} />
      </button>
      {open && (
        <Sheet title={label} onClose={() => setOpen(false)}>
          <ul>
            {options.map((o) => (
              <li key={o.value}>
                <button type="button" aria-pressed={o.value === value} onClick={() => { onChange(o.value); setOpen(false); }}
                  className={`flex h-16 w-full items-center gap-4 rounded-2xl px-3 text-left active:scale-[0.99] ${o.value === value ? 'bg-income-soft ring-2 ring-income' : ''}`}>
                  <span className="min-w-0 flex-1 truncate text-[18px] font-bold">{o.label}</span>
                  {o.side && <span className="num text-[16px] text-muted">{o.side}</span>}
                  {o.value === value && <Check className="h-6 w-6 text-income" strokeWidth={3} />}
                </button>
              </li>
            ))}
          </ul>
        </Sheet>
      )}
    </>
  );
}
