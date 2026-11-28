import { useState, type FormEvent } from 'react';
import { useI18n } from '@/i18n';
import { api, type Farm, type User } from '@/lib/api';
import { CURRENCIES, findCountry, guessCountry } from '@/lib/countries';
import { errorMessage } from '@/lib/errors';
import { useSession } from '@/lib/session';
import { Logo } from '@/components/Logo';
import { Picto } from '@/components/Picto';
import { ActivityPicker } from '@/components/ActivityPicker';
import { VoiceChoice } from '@/components/VoiceChoice';
import { setVoiceHelp } from '@/lib/speak';

export default function Onboarding() {
  const { t } = useI18n();
  const { user, setUser, setFarm } = useSession();
  const country = findCountry(user?.country) ?? guessCountry();
  const [name, setName] = useState(user?.name ?? '');
  const [farmName, setFarmName] = useState('');
  const [activities, setActivities] = useState<string[]>([]);
  const [currency, setCurrency] = useState(country.currency);
  const [voice, setVoice] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');


  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setVoiceHelp(voice);
    try {
      if (name.trim() && name.trim() !== user?.name) {
        setUser(await api<User>('PATCH', '/auth/me', { name: name.trim() }));
      }
      const farm = await api<Farm>('POST', '/farms', { name: farmName.trim(), currency, activities });
      setFarm(farm);
    } catch (err) {
      setError(errorMessage(err, t));
      setBusy(false);
    }
  }

  return (
    <div className="min-h-[100dvh]">
      <header className="safe-top">
        <div className="mx-auto flex max-w-xl flex-col items-center gap-2 px-5 pt-4 text-center">
          <Logo className="h-12" />
          <Picto name="man-farmer" size={64} />
          <h1 className="text-[24px] font-extrabold leading-tight">{t('onb.title')}</h1>
          <p className="text-[16px] text-muted">{t('onb.subtitle')}</p>
        </div>
      </header>
      <form onSubmit={submit} className="mx-auto flex max-w-xl flex-col gap-6 px-4 py-5">
        <VoiceChoice value={voice} onChange={setVoice} />
        <div>
          <label className="label" htmlFor="name"><Picto name="waving-hand" size={24} />{t('onb.name')}</label>
          <input id="name" className="field text-[18px]" autoComplete="given-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} />
        </div>
        <div>
          <label className="label" htmlFor="farm"><Picto name="house" size={24} />{t('onb.farm')}</label>
          <input id="farm" className="field text-[18px]" required placeholder={t('onb.farmPh')} value={farmName} onChange={(e) => setFarmName(e.target.value)} maxLength={120} />
        </div>
        <fieldset>
          <legend className="label"><Picto name="seedling" size={24} />{t('onb.activities')}</legend>
          <ActivityPicker value={activities} onChange={setActivities} />
        </fieldset>
        <div>
          <label className="label" htmlFor="currency"><Picto name="money-bag" size={24} />{t('onb.currency')}</label>
          <select id="currency" className="field" value={currency} onChange={(e) => setCurrency(e.target.value)}>
            {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        {error && <p role="alert" className="rounded-2xl bg-expense-soft p-3 text-[15px] font-semibold text-expense">{error}</p>}
        <button className="btn-primary safe-bottom w-full" disabled={busy || !farmName.trim()}>{t('onb.start')}</button>
      </form>
    </div>
  );
}
