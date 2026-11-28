import { useState } from 'react';
import { toast } from 'sonner';
import { useI18n } from '@/i18n';
import { api, type Farm, type PaymentAccount } from '@/lib/api';
import { errorMessage } from '@/lib/errors';
import { useOnline } from '@/lib/hooks';
import { PROVIDERS, providerName, providersFor } from '@/lib/payments';
import { useSession } from '@/lib/session';
import { Picto } from './Picto';

// « How to pay me »: the farm's Wave number, Pix key, UPI id…, shown in the shop.
export function PaymentAccountsCard() {
  const { t } = useI18n();
  const { farm, user, setFarm } = useSession();
  const online = useOnline();
  const list = farm?.payment_accounts ?? [];
  const choices = [...providersFor(user?.country), PROVIDERS.find((p) => p.id === 'bank_transfer')!];
  const [provider, setProvider] = useState(choices[0]?.id ?? 'bank_transfer');
  const [account, setAccount] = useState('');
  const [name, setName] = useState(user?.name ?? '');
  const [busy, setBusy] = useState(false);

  async function save(next: PaymentAccount[]) {
    if (!farm) return;
    setBusy(true);
    try {
      setFarm(await api<Farm>('PATCH', `/farms/${farm.id}`, { payment_accounts: next }));
      toast.success(t('accounts.saved'));
      setAccount('');
    } catch (e) {
      toast.error(errorMessage(e, t));
    } finally {
      setBusy(false);
    }
  }

  const kind = PROVIDERS.find((p) => p.id === provider)?.account;
  return (
    <section className="card flex flex-col gap-3 p-4">
      <h2 className="label"><Picto name="dollar-banknote" size={26} />{t('accounts.title')}</h2>
      <p className="-mt-2 text-[14px] text-muted">{t('accounts.help')}</p>
      {list.length > 0 && (
        <ul className="flex flex-col gap-2">
          {list.map((a, i) => (
            <li key={i} className="flex items-center gap-3 rounded-2xl bg-sunken/60 p-2.5">
              <Picto name={a.provider === 'bank_transfer' ? 'bank' : 'mobile-phone'} size={26} />
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-bold">{providerName(a.provider)}</p>
                <p className="num truncate text-[14px]">{a.account}{a.name ? ` · ${a.name}` : ''}</p>
              </div>
              <button type="button" disabled={busy || !online} onClick={() => save(list.filter((_, k) => k !== i))}
                className="grid h-10 w-10 place-items-center rounded-full active:bg-surface" aria-label={t('entry.delete')}>
                <Picto name="wastebasket" size={20} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {online ? (
        <>
          <div className="flex flex-wrap gap-1.5">
            {choices.map((p) => (
              <button key={p.id} type="button" className="chip min-h-[40px] px-3 text-[14px]" aria-pressed={provider === p.id} onClick={() => setProvider(p.id)}>{p.name}</button>
            ))}
          </div>
          <input className="field num" inputMode={kind === 'phone' ? 'tel' : 'text'} placeholder={t('accounts.account')} value={account}
            onChange={(e) => setAccount(e.target.value)} maxLength={80} aria-label={t('accounts.account')} />
          <input className="field" placeholder={t('accounts.name')} value={name} onChange={(e) => setName(e.target.value)} maxLength={80} aria-label={t('accounts.name')} />
          <button type="button" className="btn-primary w-full" disabled={busy || !account.trim() || list.length >= 8}
            onClick={() => save([...list, { provider, account: account.trim(), name: name.trim() }])}>
            <Picto name="plus" size={22} />{t('accounts.add')}
          </button>
        </>
      ) : (
        <p className="flex items-center gap-2 rounded-2xl bg-harvest-soft p-3 text-[14px]"><Picto name="cloud" size={22} />{t('shop.needNetwork')}</p>
      )}
    </section>
  );
}
