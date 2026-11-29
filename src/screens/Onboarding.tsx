import { useEffect, useState, type FormEvent } from 'react';
import { useI18n } from '@/i18n';
import { api, type Farm, type User } from '@/lib/api';
import { CURRENCIES, findCountry, guessCountry } from '@/lib/countries';
import { errorMessage } from '@/lib/errors';
import { useSession } from '@/lib/session';
import { Logo } from '@/components/Logo';
import { Picto } from '@/components/Picto';
import { ActivityPicker } from '@/components/ActivityPicker';
import { VoiceChoice } from '@/components/VoiceChoice';
import { setVoiceHelp, useSayOnArrival, useVoiceHelpEnabled, voiceHelpChosen } from '@/lib/speak';
import { SpeakButton } from '@/components/SpeakButton';
import { useTeams } from '@/lib/work';
import { setSetup } from '@/lib/setup';
import { useNavigate } from 'react-router-dom';

export default function Onboarding() {
  const { t } = useI18n();
  const { user, setUser, setFarm, setWork } = useSession();
  const teams = useTeams();
  const navigate = useNavigate();
  const country = findCountry(user?.country) ?? guessCountry();
  const [name, setName] = useState(user?.name ?? '');
  const [farmName, setFarmName] = useState('');
  const [activities, setActivities] = useState<string[]>([]);
  const [currency, setCurrency] = useState(country.currency);
  // The choice takes effect at once, so the rest of this screen can be heard.
  useEffect(() => { if (!voiceHelpChosen()) setVoiceHelp(true); }, []);
  const voice = useVoiceHelpEnabled();
  // A team member invited to someone's farm sees that first; creating a
  // farm of their own stays one tap away.
  const [ownFarm, setOwnFarm] = useState(false);
  const showForm = ownFarm || teams.length === 0;
  useSayOnArrival(`${t('onb.title')}. ${t('onb.subtitle')}`);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');


  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (name.trim() && name.trim() !== user?.name) {
        setUser(await api<User>('PATCH', '/auth/me', { name: name.trim() }));
      }
      const farm = await api<Farm>('POST', '/farms', { name: farmName.trim(), currency, activities });
      // Straight on to setting the farm up, step by step.
      setSetup(farm.id, { step: 0, done: false });
      navigate('/setup', { replace: true });
      setFarm(farm);
    } catch (err) {
      setError(errorMessage(err, t));
      setBusy(false);
    }
  }

  return (
    <div className="min-h-[100dvh]">
      <header className="safe-top">
        <div className="pagne-strip pagne-bogolan -mx-4" aria-hidden="true" />
        <div className="mx-auto flex max-w-xl flex-col items-center gap-2 px-5 pt-4 text-center">
          <Logo className="h-12" />
          <Picto name="man-farmer" size={64} />
          <div className="flex items-start gap-1">
            <div>
              <h1 className="text-[24px] font-semibold leading-tight">{t('onb.title')}</h1>
              <p className="text-[16px] text-muted">{t('onb.subtitle')}</p>
            </div>
            <SpeakButton text={`${t('onb.title')}. ${t('onb.subtitle')}`} />
          </div>
        </div>
      </header>
      <form onSubmit={submit} className="mx-auto flex max-w-xl flex-col gap-6 px-4 py-5">
        {teams.length > 0 && (
          <section className="flex flex-col gap-2" aria-label={t('work.teamsTitle')}>
            {teams.map((x) => (
              <button key={x.farm_id} type="button" onClick={() => setWork({ farmId: x.farm_id, farmName: x.farm_name, role: x.role })}
                className="card flex min-h-[72px] items-center gap-3 px-4 text-left transition-transform duration-150 ease-out active:scale-[0.98]">
                <Picto name="busts-in-silhouette" size={36} />
                <span className="min-w-0 flex-1">
                  <span className="block text-[16px] font-bold">{t('work.joinTitle', { farm: x.farm_name })}</span>
                  <span className="block text-[14px] text-muted">{t('work.joinHelp', { owner: x.owner || x.farm_name })}</span>
                </span>
              </button>
            ))}
            {!ownFarm && (
              <button type="button" onClick={() => setOwnFarm(true)} className="btn-ghost mt-2 w-full text-[16px] text-brand">
                <Picto name="house" size={26} />{t('work.createOwn')}
              </button>
            )}
            {ownFarm && <p className="pt-2 text-center text-[14px] text-muted">{t('work.orOwnFarm')}</p>}
          </section>
        )}
        {showForm && <>
        <VoiceChoice value={voice} onChange={setVoiceHelp} />
        <div>
          <label className="label" htmlFor="name">{t('onb.name')}</label>
          <input id="name" className="field text-[18px]" autoComplete="given-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} />
        </div>
        <div>
          <label className="label" htmlFor="farm">{t('onb.farm')}</label>
          <input id="farm" className="field text-[18px]" required placeholder={t('onb.farmPh')} value={farmName} onChange={(e) => setFarmName(e.target.value)} maxLength={120} />
        </div>
        <fieldset>
          <legend className="label">{t('onb.activities')}</legend>
          <ActivityPicker value={activities} onChange={setActivities} />
        </fieldset>
        <div>
          <label className="label" htmlFor="currency">{t('onb.currency')}</label>
          <select id="currency" className="field" value={currency} onChange={(e) => setCurrency(e.target.value)}>
            {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        {error && <p role="alert" className="rounded-2xl bg-expense-soft p-3 text-[15px] font-semibold text-expense">{error}</p>}
        <button className="btn-primary safe-bottom w-full" disabled={busy || !farmName.trim()}>{t('onb.start')}</button>
        </>}
      </form>
    </div>
  );
}
