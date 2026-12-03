import { useState } from 'react';
import { toast } from 'sonner';
import { useI18n } from '@/i18n';
import { removePin, setPin, usePinSet } from '@/lib/lock';
import { disableReminder, enableReminder, reminderHour } from '@/lib/reminder';
import { useSession } from '@/lib/session';
import { Picto } from './Picto';
import { PinPad } from './PinPad';

const HOURS = [18, 19, 20, 21];

export function ReminderCard() {
  const { t } = useI18n();
  const [hour, setHour] = useState<number | null>(reminderHour);
  const [busy, setBusy] = useState(false);
  const { user } = useSession();
  async function choose(h: number | null) {
    setBusy(true);
    try {
      if (h === null) { await disableReminder((user?.report_every ?? 'month') !== 'off' || user?.budget_alert !== false); setHour(null); return; }
      const r = await enableReminder(h);
      if (r === 'ok') { setHour(h); toast.success(t('remind.on', { h })); }
      else toast.error(t(r === 'denied' ? 'remind.denied' : 'remind.unavailable'));
    } catch {
      toast.error(t('err.network'));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section>
      <p className="mb-3 text-[15px] text-muted">{t('remind.help')}</p>
      <div className="grid grid-cols-5 gap-2">
        <button type="button" disabled={busy} className="tile min-h-[72px] px-1 text-[14px]" aria-pressed={hour === null} onClick={() => choose(null)}>
          <Picto name="muted-speaker" size={26} />{t('remind.off')}
        </button>
        {HOURS.map((h) => (
          <button key={h} type="button" disabled={busy} className="tile min-h-[72px] px-1" aria-pressed={hour === h} onClick={() => choose(h)}>
            <Picto name="bell" size={24} /><span className="num text-[17px]">{h} h</span>
          </button>
        ))}
      </div>
    </section>
  );
}

export function PinCard() {
  const { t } = useI18n();
  const on = usePinSet();
  const [step, setStep] = useState<'idle' | 'new' | 'confirm'>('idle');
  const [first, setFirst] = useState('');
  const [error, setError] = useState('');
  return (
    <section>
      <p className="mb-3 text-[15px] text-muted">{t('pin.help')}</p>
      {step === 'idle' ? (
        on ? (
          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 font-bold text-income"><Picto name="check-mark-button" size={24} />{t('pin.on')}</span>
            <button type="button" className="btn-ghost text-[15px] text-expense" onClick={removePin}>{t('pin.remove')}</button>
          </div>
        ) : (
          <button type="button" className="btn-primary w-full" onClick={() => { setStep('new'); setError(''); }}>
            <Picto name="locked" size={24} />{t('pin.set')}
          </button>
        )
      ) : (
        <PinPad
          title={step === 'new' ? t('pin.new') : t('pin.confirm')}
          error={error}
          onDone={async (pin) => {
            if (step === 'new') { setFirst(pin); setStep('confirm'); setError(''); return; }
            if (pin !== first) { setStep('new'); setError(t('pin.mismatch')); return; }
            await setPin(pin);
            setStep('idle');
            toast.success(t('pin.on'));
          }}
        />
      )}
    </section>
  );
}
