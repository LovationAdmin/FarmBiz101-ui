import { useState } from 'react';
import { useI18n } from '@/i18n';
import { removePin, unlock } from '@/lib/lock';
import { useSession } from '@/lib/session';
import { Logo } from './Logo';
import { PinPad } from './PinPad';

export function LockScreen() {
  const { t } = useI18n();
  const { signOut } = useSession();
  const [error, setError] = useState('');
  return (
    <div className="safe-top safe-bottom fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-bg px-6">
      <Logo className="h-12" />
      <PinPad title={t('pin.enter')} error={error} onDone={async (pin) => { if (!(await unlock(pin))) setError(t('pin.wrong')); }} />
      <button type="button" className="btn-ghost text-[15px] text-brand"
        onClick={async () => { if (confirm(t('farm.logoutConfirm'))) { removePin(); await signOut(); } }}>
        {t('pin.forgot')}
      </button>
    </div>
  );
}
