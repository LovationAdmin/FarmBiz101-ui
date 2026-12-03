import { SheetSelect } from '@/components/Sheet';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { ChevronDown, LogOut } from 'lucide-react';
import { toast } from 'sonner';
import { useI18n, type TKey } from '@/i18n';
import { api, type Farm as FarmT, type User } from '@/lib/api';
import { CURRENCIES, findCountry, formatPhone } from '@/lib/countries';
import { errorMessage } from '@/lib/errors';
import { useSyncStatus } from '@/lib/hooks';
import { useSession } from '@/lib/session';
import { LangSelect } from '@/components/LangSelect';
import { Picto, type PictoName } from '@/components/Picto';
import { DeleteAccount } from '@/components/DeleteAccount';
import { ActivityPicker } from '@/components/ActivityPicker';
import { VoiceChoice } from '@/components/VoiceChoice';
import { PinCard, ReminderCard } from '@/components/SecurityCards';
import { PaymentAccountsCard } from '@/components/PaymentAccountsCard';
import { ReportCard } from '@/components/ReportCard';
import { PhotoCredits } from '@/components/PhotoCredits';
import { locateFarm } from '@/lib/weather';
import { useTeams } from '@/lib/work';
import { PAGNES, pagneLabel, setHomePagne, useHomePagneChoice } from '@/lib/pagne';
import { canSpeak, setVoiceHelp, useVoiceHelpEnabled } from '@/lib/speak';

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
  const [openId, setOpenId] = useState<string | null>(null);
  const pagneChoice = useHomePagneChoice();
  const [locating, setLocating] = useState(false);
  const teams = useTeams();
  const { setWork } = useSession();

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
        <div className="pagne-strip pagne-peul" aria-hidden="true" />
        <div className="mx-auto flex max-w-xl items-center gap-3 px-4 pt-4">
          <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-maize"><Picto name="man-farmer" size={46} /></span>
          <div className="min-w-0">
            <h1 className="line-clamp-2 break-words text-[24px] font-extrabold leading-tight">{farm?.name ?? t('farm.title')}</h1>
            <p className="mt-0.5 text-[15px] text-muted">{user?.name ? <span className="font-bold text-ink">{user.name} · </span> : null}<span className="num font-medium">{user?.phone ? formatPhone(user.phone, findCountry(user.country)) : ''}</span></p>
          </div>
        </div>
      </header>

      <main className="mx-auto flex max-w-xl flex-col gap-6 px-4 pt-6">
        <ul className="list">
          <Row open={openId} onToggle={setOpenId} id="profile" picto="house" title={t('farm.section.profile')} value={currency}>
            <form onSubmit={save} className="flex flex-col gap-5">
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
                <ActivityPicker value={activities} onChange={setActivities} />
              </fieldset>
              <div>
                <span className="label">{t('onb.currency')}</span>
                <SheetSelect id="fcur" label={t('onb.currency')} value={currency} options={CURRENCIES.map((c) => ({ value: c, label: c }))} onChange={setCurrency} />
              </div>
              <button className="btn-primary w-full" disabled={busy || !online || !farmName.trim()}>{t('farm.save')}</button>
            </form>
          </Row>
          <Row open={openId} onToggle={setOpenId} id="position" picto="round-pushpin" title={t('wx.position')} value={farm?.lat != null ? t('wx.positionSet') : t('wx.positionNone')}>
            <p className="mb-3 text-[15px] text-muted">{t('wx.positionHelp')}</p>
            <button type="button" className="btn-quiet w-full" disabled={locating || !online}
              onClick={async () => {
                if (!farm) return;
                setLocating(true);
                try { setFarm(await locateFarm(farm)); toast.success(t('wx.located')); }
                catch (e) { toast.error(t((e as Error).message === 'gps_denied' ? 'wx.gpsDenied' : 'wx.gpsFailed')); }
                finally { setLocating(false); }
              }}>
              <Picto name="round-pushpin" size={24} />{farm?.lat != null ? t('wx.relocate') : t('wx.locateBtn')}
            </button>
          </Row>
          <Row open={openId} onToggle={setOpenId} id="accounts" picto="bank" title={t('accounts.title')}><PaymentAccountsCard /></Row>
        </ul>

        <ul className="list">
          {canSpeak() && <Row open={openId} onToggle={setOpenId} id="voice" picto="speaker-high-volume" title={t('voice.title')} value={voice ? t('common.yes') : t('common.off')}><VoiceChoice value={voice} onChange={setVoiceHelp} /></Row>}
          <Row open={openId} onToggle={setOpenId} id="remind" picto="bell" title={t('remind.title')}><ReminderCard /></Row>
          <Row open={openId} onToggle={setOpenId} id="report" picto="bar-chart" title={t('rep.title')} value={t(`rep.${user?.report_every ?? 'month'}` as TKey)}><ReportCard /></Row>
          <Row open={openId} onToggle={setOpenId} id="credits" picto="camera-with-flash" title={t('credits.title')}><PhotoCredits /></Row>
          <Row open={openId} onToggle={setOpenId} id="pin" picto="locked" title={t('pin.title')}><PinCard /></Row>
          <Row open={openId} onToggle={setOpenId} id="pagne" picto="artist-palette" title={t('pagne.title')} value={pagneChoice === 'daily' ? t('pagne.daily') : t(pagneLabel(pagneChoice))}>
            <p className="mb-3 text-[15px] text-muted">{t('pagne.help')}</p>
            <div className="grid grid-cols-2 gap-3">
              <button type="button" aria-pressed={pagneChoice === 'daily'} onClick={() => setHomePagne('daily')}
                className="flex flex-col overflow-hidden rounded-2xl bg-surface text-left shadow-card ring-inset transition-transform duration-150 active:scale-[0.97] aria-pressed:ring-[3px] aria-pressed:ring-night">
                <span className="grid h-16 grid-cols-3">{PAGNES.slice(0, 3).map((p) => <span key={p} className={`pagne-${p}`} />)}</span>
                <span className="px-3 py-2 text-[14px] font-bold">{t('pagne.daily')}</span>
              </button>
              {PAGNES.map((p) => (
                <button key={p} type="button" aria-pressed={pagneChoice === p} onClick={() => setHomePagne(p)}
                  className="flex flex-col overflow-hidden rounded-2xl bg-surface text-left shadow-card ring-inset transition-transform duration-150 active:scale-[0.97] aria-pressed:ring-[3px] aria-pressed:ring-night">
                  <span className={`h-16 pagne-${p}`} />
                  <span className="px-3 py-2 text-[14px] font-bold">{t(pagneLabel(p))}</span>
                </button>
              ))}
            </div>
          </Row>
          <li className="flex min-h-[60px] items-center gap-3 px-4">
            <Picto name="globe-with-meridians" size={30} />
            <span className="min-w-0 flex-1 text-[16px] font-medium">{t('lang.label')}</span>
            <LangSelect />
          </li>
        </ul>

        {teams.length > 0 && (
          <ul className="list" aria-label={t('work.teamsTitle')}>
            {teams.map((x) => (
              <li key={x.farm_id}>
                <button type="button" onClick={() => setWork({ farmId: x.farm_id, farmName: x.farm_name, role: x.role })}
                  className="flex min-h-[64px] w-full items-center gap-3 px-4 text-left active:bg-sunken">
                  <Picto name="busts-in-silhouette" size={28} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[16px] font-bold">{x.farm_name}</span>
                    <span className="block text-[14px] text-muted">{t('work.iWorkThere')}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}

        {install && (
          <button type="button" className="card flex min-h-[64px] items-center gap-3 px-4 text-left transition-colors duration-150 active:bg-sunken"
            onClick={async () => { await install.prompt(); setInstall(null); }}>
            <Picto name="mobile-phone" size={30} />
            <span className="min-w-0 flex-1">
              <span className="block text-[16px] font-medium">{t('farm.install')}</span>
              <span className="block text-[14px] text-muted">{t('farm.installHelp')}</span>
            </span>
          </button>
        )}

        <button type="button" onClick={logout} className="btn-quiet w-full text-expense">
          <LogOut className="h-[18px] w-[18px]" strokeWidth={1.75} />{t('farm.logout')}
        </button>
        <DeleteAccount />
        <p className="pb-2 text-center text-[14px] leading-relaxed text-faint">
          {t('pagne.credits')} : Warmglow (CC0), BluesyPete (CC BY-SA 3.0), R. S. Rattray, Wikipedia Loves Art (CC BY 2.5), The Met (CC0) ·{' '}
          <a href="/pagnes/CREDITS.md" target="_blank" rel="noopener" className="underline">Wikimedia Commons</a>
        </p>
      </main>
    </div>
  );
}

// One settings row; only one opens at a time so the screen stays short.
function Row({ id, picto, title, value, open, onToggle, children }: {
  id: string; picto: PictoName; title: string; value?: string; open: string | null; onToggle: (id: string | null) => void; children: ReactNode;
}) {
  const isOpen = open === id;
  return (
    <li>
      <button type="button" aria-expanded={isOpen} aria-controls={`s-${id}`} onClick={() => onToggle(isOpen ? null : id)}
        className="flex min-h-[60px] w-full items-center gap-3 px-4 text-left transition-colors duration-150 active:bg-sunken">
        <Picto name={picto} size={30} />
        <span className="min-w-0 flex-1 text-[16px] font-bold">{title}</span>
        {value && <span className="max-w-[40%] truncate text-[15px] text-muted">{value}</span>}
        <ChevronDown className={`icon transition-transform duration-200 ease-out ${isOpen ? 'rotate-180' : ''}`} />
      </button>
      {isOpen && <div id={`s-${id}`} className="px-4 pb-5 pt-1">{children}</div>}
    </li>
  );
}
