import { useEffect, useState } from 'react';
import { LoaderCircle } from 'lucide-react';
import { toast } from 'sonner';
import { useI18n } from '@/i18n';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';
import { useOnline } from '@/lib/hooks';
import { useSession } from '@/lib/session';
import { Picto, type PictoName } from './Picto';
import { SpeakButton } from './SpeakButton';

// Erasing the account, at the very bottom of the profile. It opens in two
// steps and the red button asks for a second tap, so it never happens by a
// slip of the thumb; everything is said aloud for those who do not read.
export function DeleteAccount() {
  const { t } = useI18n();
  const { farm, signOut } = useSession();
  const online = useOnline();
  const [open, setOpen] = useState(false);
  const [armed, setArmed] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const id = setTimeout(() => setArmed(false), 5000);
    return () => clearTimeout(id);
  }, [armed]);

  async function erase() {
    if (!armed) { setArmed(true); return; }
    setBusy(true);
    try {
      await api('DELETE', '/auth/me', { confirm: 'DELETE' });
      await signOut();
      toast.success(t('delete.done'));
    } catch (e) {
      toast.error(errorMessage(e, t));
      setBusy(false);
      setArmed(false);
    }
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="btn-ghost w-full text-[15px] text-muted">
        {t('delete.link')}
      </button>
    );
  }
  const gone: [PictoName, string][] = [
    ['ledger', t('delete.what1')], ['package', t('delete.what2')], ['seedling', t('delete.what3')], ['busts-in-silhouette', t('delete.what4')],
  ];
  const said = `${t('delete.title')}. ${t('delete.help', { farm: farm?.name ?? '' })} ${gone.map((g) => g[1]).join('. ')}. ${t('delete.final')}`;
  return (
    <section aria-labelledby="del" className="flex flex-col gap-4 rounded-3xl border-2 border-expense bg-expense-soft p-4">
      <div className="flex items-start gap-3">
        <Picto name="warning" size={40} />
        <div className="min-w-0 flex-1">
          <h2 id="del" className="text-[19px] font-extrabold leading-tight">{t('delete.title')}</h2>
          <p className="mt-1 text-[15px]">{t('delete.help', { farm: farm?.name ?? '' })}</p>
        </div>
        <SpeakButton text={said} />
      </div>
      <ul className="flex flex-col gap-2">
        {gone.map(([p, label]) => (
          <li key={p} className="flex items-center gap-3 text-[15px] font-bold"><Picto name={p} size={28} />{label}</li>
        ))}
      </ul>
      <p className="text-[15px] font-bold text-expense">{t('delete.final')}</p>
      {!online && <p className="rounded-2xl bg-surface p-3 text-[14px]">{t('delete.offline')}</p>}
      <button type="button" disabled={busy || !online} onClick={erase} aria-live="polite"
        className={`btn w-full text-white ${armed ? 'bg-night' : 'bg-expense'}`}>
        {busy ? <LoaderCircle className="h-5 w-5 animate-spin" /> : armed ? t('delete.again') : t('delete.button')}
      </button>
      <button type="button" disabled={busy} onClick={() => { setOpen(false); setArmed(false); }} className="btn-quiet w-full">{t('delete.keep')}</button>
    </section>
  );
}
