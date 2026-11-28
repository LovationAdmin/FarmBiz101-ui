import { useEffect, useState, type FormEvent } from 'react';
import { Download } from 'lucide-react';
import { toast } from 'sonner';
import { useI18n } from '@/i18n';
import { api, type Farm as FarmT, type User } from '@/lib/api';
import { CURRENCIES } from '@/lib/countries';
import { errorMessage } from '@/lib/errors';
import { useSyncStatus } from '@/lib/hooks';
import { useSession } from '@/lib/session';
import { LangSelect } from '@/components/LangSelect';
import { Picto } from '@/components/Picto';
import { ActivityPicker } from '@/components/ActivityPicker';
import { VoiceChoice } from '@/components/VoiceChoice';
import { PinCard, ReminderCard } from '@/components/SecurityCards';
import { PaymentAccountsCard } from '@/components/PaymentAccountsCard';
import { setVoiceHelp, useVoiceHelpEnabled } from '@/lib/speak';

type InstallEvent = Event & { prompt: () => Promise<void> };

export default function Farm() {
  const { t, lang } = useI18n();
  const { user, farm, setUser, setFarm, signOut } = useSession();
  const { pending, online } = useSyncStatus(farm?.id);
  const [name, setName] = useState(user?.name ?? '');
  const [farmName, setFarmName] = useState(farm?.name ?? '');
  const [currency, setCurrency] = useState(farm?.currency ?? 'XOF');
  const [activities, setActivities] = useState<string[]>(farm?.activities ?? []);
  const voice = useVoiceHelpEnabled();
  const [busy, setBusy] = useState(false);
  const [install, setInstall] = useState<InstallEvent | null>(null);

  useEffect(() => {
    const h = (e: Event) => { e.preventDefault(); setInstall(e as InstallEvent); };
    window.addEventListener('beforeinstallprompt', h);
    return () => window.removeEventListener('beforeinstallprompt', h);
  }, []);

  // Keep the profile language in step with the app, for the SMS texts.
  useEffect(() => {
    if (user && online && user.language !== lang) {
      api<User>('PATCH', '/auth/me', { language: lang }).then(setUser).catch(() => {});
    }
  }, [lang]); // eslint-disable-line react-hooks/exhaustive-deps

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!farm) return;
    setBusy(true);
    try {
      if (name.trim() !== user?.name) setUser(await api<User>('PATCH', '/auth/me', { name: name.trim() }));
      setFarm(await api<FarmT>('PATCH', `/farms/${farm.id}`, { name: farmName.trim(), currency, activities }));
      toast.success(t('farm.saved'));
    } catch (err) {
      toast.error(errorMessage(err, t));
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    if (pending > 0 && !confirm(t('farm.logoutPending', { n: pending }))) return;
    if (pending === 0 && !confirm(t('farm.logoutConfirm'))) return;
    await signOut();
  }


  return (
    <div className="pb-[96px]">
      <header className="safe-top">
        <div className="mx-auto max-w-xl px-4 pt-4">
          <div className="card flex items-center gap-3 p-4">
            <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-brand-soft"><Picto name="man-farmer" size={44} /></span>
            <div className="min-w-0">
              <h1 className="line-clamp-2 break-words text-[20px] font-extrabold leading-tight">{farm?.name ?? t('farm.title')}</h1>
              <p className="num mt-1 flex items-center gap-1.5 text-[15px] text-muted"><Picto name="mobile-phone" size={18} />{user?.phone}</p>
            </div>
          </div>
        </div>
      </header>

      <form onSubmit={save} className="mx-auto flex max-w-xl flex-col gap-6 px-4 pt-5">
        <div>
          <label className="label" htmlFor="pname"><Picto name="waving-hand" size={24} />{t('onb.name')}</label>
          <input id="pname" className="field" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} />
        </div>
        <div>
          <label className="label" htmlFor="fname"><Picto name="house" size={24} />{t('onb.farm')}</label>
          <input id="fname" className="field" value={farmName} onChange={(e) => setFarmName(e.target.value)} maxLength={120} required />
        </div>
        <fieldset>
          <legend className="label"><Picto name="seedling" size={24} />{t('onb.activities')}</legend>
          <ActivityPicker value={activities} onChange={setActivities} />
        </fieldset>
        <div>
          <label className="label" htmlFor="fcur"><Picto name="money-bag" size={24} />{t('onb.currency')}</label>
          <select id="fcur" className="field" value={currency} onChange={(e) => setCurrency(e.target.value)}>
            {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <button className="btn-primary w-full" disabled={busy || !online || !farmName.trim()}>{t('farm.save')}</button>

        <div className="card p-4"><VoiceChoice value={voice} onChange={setVoiceHelp} /></div>
        <PaymentAccountsCard />
        <ReminderCard />
        <PinCard />

        <div className="card flex items-center justify-between gap-3 p-4">
          <span className="flex items-center gap-2 text-[16px] font-bold"><Picto name="globe-with-meridians" size={26} />{t('lang.label')}</span>
          <LangSelect />
        </div>

        {install && (
          <section className="card bg-brand-soft p-4">
            <h2 className="flex items-center gap-2 text-[17px] font-extrabold"><Picto name="mobile-phone" size={28} />{t('farm.install')}</h2>
            <p className="mt-1 text-[15px] text-muted">{t('farm.installHelp')}</p>
            <button type="button" className="btn-primary mt-3 w-full" onClick={async () => { await install.prompt(); setInstall(null); }}>
              <Download className="h-5 w-5" aria-hidden="true" />{t('farm.install')}
            </button>
          </section>
        )}

        <button type="button" onClick={logout} className="btn-ghost w-full text-expense">
          <Picto name="door" size={26} />{t('farm.logout')}
        </button>
      </form>
    </div>
  );
}
