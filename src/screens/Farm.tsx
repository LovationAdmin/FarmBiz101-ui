import { useEffect, useState, type FormEvent } from 'react';
import { Download, LogOut, Phone } from 'lucide-react';
import { toast } from 'sonner';
import { useI18n } from '@/i18n';
import { api, type Farm as FarmT, type User } from '@/lib/api';
import { ACTIVITIES, actLabel } from '@/lib/categories';
import { CURRENCIES } from '@/lib/countries';
import { errorMessage } from '@/lib/errors';
import { useSyncStatus } from '@/lib/hooks';
import { useSession } from '@/lib/session';
import { Board } from '@/components/Board';
import { LangSelect } from '@/components/LangSelect';
import { WheatMark } from '@/components/Logo';

type InstallEvent = Event & { prompt: () => Promise<void> };

export default function Farm() {
  const { t, lang } = useI18n();
  const { user, farm, setUser, setFarm, signOut } = useSession();
  const { pending, online } = useSyncStatus(farm?.id);
  const [name, setName] = useState(user?.name ?? '');
  const [farmName, setFarmName] = useState(farm?.name ?? '');
  const [currency, setCurrency] = useState(farm?.currency ?? 'XOF');
  const [activities, setActivities] = useState<string[]>(farm?.activities ?? []);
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

  const toggle = (id: string) => setActivities((a) => (a.includes(id) ? a.filter((x) => x !== id) : [...a, id]));

  return (
    <div className="pb-[96px]">
      <Board>
        <div className="flex items-end gap-2 pt-1">
          <WheatMark className="h-10 w-auto shrink-0 text-chalk-income" />
          <h1 className="line-clamp-2 min-w-0 break-words text-[22px] font-bold leading-tight text-chalk">{farm?.name ?? t('farm.title')}</h1>
        </div>
        <p className="mt-2 inline-flex items-center gap-1.5 text-[15px] text-chalk-dim">
          <Phone className="h-4 w-4" aria-hidden="true" /><span className="num text-[17px]">{user?.phone}</span>
        </p>
      </Board>

      <form onSubmit={save} className="mx-auto flex max-w-xl flex-col gap-6 px-4 pt-5">
        <div>
          <label className="label" htmlFor="pname">{t('onb.name')}</label>
          <input id="pname" className="field" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} />
        </div>
        <div>
          <label className="label" htmlFor="fname">{t('onb.farm')}</label>
          <input id="fname" className="field" value={farmName} onChange={(e) => setFarmName(e.target.value)} maxLength={120} required />
        </div>
        <fieldset>
          <legend className="label">{t('onb.activities')}</legend>
          <div className="flex flex-wrap gap-2">
            {ACTIVITIES.map(({ id, icon: Icon }) => (
              <button key={id} type="button" className="chip" aria-pressed={activities.includes(id)} onClick={() => toggle(id)}>
                <Icon className="h-[18px] w-[18px] text-brand" aria-hidden="true" />{t(actLabel(id))}
              </button>
            ))}
          </div>
        </fieldset>
        <div>
          <label className="label" htmlFor="fcur">{t('onb.currency')}</label>
          <select id="fcur" className="field" value={currency} onChange={(e) => setCurrency(e.target.value)}>
            {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <button className="btn-primary w-full" disabled={busy || !online || !farmName.trim()}>{t('farm.save')}</button>

        <div className="flex items-center justify-between gap-3 rounded-2xl bg-surface p-4">
          <span className="text-[16px] font-semibold">{t('lang.label')}</span>
          <LangSelect />
        </div>

        {install && (
          <section className="rounded-2xl bg-brand-soft p-4">
            <h2 className="text-[17px] font-bold">{t('farm.install')}</h2>
            <p className="mt-1 text-[15px] text-muted">{t('farm.installHelp')}</p>
            <button type="button" className="btn-primary mt-3 w-full" onClick={async () => { await install.prompt(); setInstall(null); }}>
              <Download className="h-5 w-5" aria-hidden="true" />{t('farm.install')}
            </button>
          </section>
        )}

        <button type="button" onClick={logout} className="btn-ghost w-full text-expense">
          <LogOut className="h-5 w-5" aria-hidden="true" />{t('farm.logout')}
        </button>
      </form>
    </div>
  );
}
