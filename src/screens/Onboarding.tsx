import { useState, type FormEvent } from 'react';
import { useI18n } from '@/i18n';
import { api, type Farm, type User } from '@/lib/api';
import { ACTIVITIES, actLabel } from '@/lib/categories';
import { CURRENCIES, findCountry, guessCountry } from '@/lib/countries';
import { errorMessage } from '@/lib/errors';
import { useSession } from '@/lib/session';
import { WheatMark } from '@/components/Logo';

export default function Onboarding() {
  const { t } = useI18n();
  const { user, setUser, setFarm } = useSession();
  const country = findCountry(user?.country) ?? guessCountry();
  const [name, setName] = useState(user?.name ?? '');
  const [farmName, setFarmName] = useState('');
  const [activities, setActivities] = useState<string[]>([]);
  const [currency, setCurrency] = useState(country.currency);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const toggle = (id: string) =>
    setActivities((a) => (a.includes(id) ? a.filter((x) => x !== id) : [...a, id]));

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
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
      <header className="safe-top bg-board">
        <div className="mx-auto flex max-w-xl items-end gap-3 px-5 pb-6 pt-6">
          <WheatMark className="h-12 w-auto text-chalk-income" />
          <div>
            <h1 className="text-[26px] font-bold leading-tight text-chalk">{t('onb.title')}</h1>
            <p className="text-[16px] text-chalk-dim">{t('onb.subtitle')}</p>
          </div>
        </div>
      </header>
      <form onSubmit={submit} className="mx-auto flex max-w-xl flex-col gap-6 px-5 py-6">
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
          <div className="flex flex-wrap gap-2">
            {ACTIVITIES.map(({ id, icon: Icon }) => (
              <button key={id} type="button" className="chip" aria-pressed={activities.includes(id)} onClick={() => toggle(id)}>
                <Icon className="h-[18px] w-[18px] text-brand" aria-hidden="true" />{t(actLabel(id))}
              </button>
            ))}
          </div>
        </fieldset>
        <div>
          <label className="label" htmlFor="currency">{t('onb.currency')}</label>
          <select id="currency" className="field" value={currency} onChange={(e) => setCurrency(e.target.value)}>
            {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        {error && <p role="alert" className="rounded-xl bg-expense-soft p-3 text-[15px] font-medium text-expense">{error}</p>}
        <button className="btn-primary safe-bottom w-full" disabled={busy || !farmName.trim()}>{t('onb.start')}</button>
      </form>
    </div>
  );
}
