import { useState } from 'react';
import { Delete } from 'lucide-react';
import { useI18n } from '@/i18n';

// Big keypad: four dots, ten digits. Calls onDone with the 4 digits.
export function PinPad({ title, error, onDone }: { title: string; error?: string; onDone: (pin: string) => void | Promise<void> }) {
  const { t } = useI18n();
  const [pin, setPin] = useState('');
  async function press(d: string) {
    const next = (pin + d).slice(0, 4);
    setPin(next);
    if (next.length === 4) { await onDone(next); setPin(''); }
  }
  return (
    <div className="flex flex-col items-center gap-5">
      <p className="text-[19px] font-extrabold">{title}</p>
      <div className="flex gap-4" aria-label={`${pin.length} / 4`}>
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={`h-5 w-5 rounded-full border-2 border-brand ${i < pin.length ? 'bg-brand' : ''}`} />
        ))}
      </div>
      {error && <p role="alert" className="text-[15px] font-bold text-expense">{error}</p>}
      <div className="grid grid-cols-3 gap-3">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'].map((k) =>
          k === '' ? <span key="blank" /> : (
            <button key={k} type="button"
              onClick={() => (k === 'del' ? setPin(pin.slice(0, -1)) : press(k))}
              aria-label={k === 'del' ? t('pin.erase') : k}
              className="num grid h-[72px] w-[72px] place-items-center rounded-full bg-surface text-[28px] shadow-card active:scale-95 active:bg-brand-soft">
              {k === 'del' ? <Delete className="h-7 w-7" /> : k}
            </button>
          ))}
      </div>
    </div>
  );
}
