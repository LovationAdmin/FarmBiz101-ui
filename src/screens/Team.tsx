import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useI18n } from '@/i18n';
import { db, type Member } from '@/lib/db';
import { currencySymbol, formatMoney, parseAmount } from '@/lib/money';
import { whatsappTo } from '@/lib/projects';
import { findCountry, guessCountry, toE164 } from '@/lib/countries';
import { useSession } from '@/lib/session';
import { deleteMember, newId, saveMember } from '@/lib/sync';
import { Picto } from '@/components/Picto';
import { ScreenHeader } from '@/components/ScreenHeader';

// The people who work on the farm. They do not need the app: tasks reach
// them by WhatsApp, and their paid days go in the ledger.
export default function Team() {
  const { t, locale } = useI18n();
  const { farm } = useSession();
  const cur = farm?.currency ?? 'XOF';
  const team = useLiveQuery(() => (farm ? db.team.where('farmId').equals(farm.id).filter((x) => !x.deleted).sortBy('name') : []), [farm?.id]);
  const [editing, setEditing] = useState<Member | 'new' | null>(null);

  return (
    <div className="min-h-[100dvh] pb-10">
      <ScreenHeader motif="bogolan" title={t('team.title')} back="/projects" />
      <main className="mx-auto flex max-w-xl flex-col gap-5 px-4 pt-2">
        <p className="text-[15px] leading-relaxed text-muted">{t('team.help')}</p>
        {team && team.length > 0 && (
          <ul className="list">
            {team.map((m) => editing !== 'new' && editing?.id === m.id ? (
              <li key={m.id} className="p-3"><MemberForm member={m} onDone={() => setEditing(null)} /></li>
            ) : (
              <li key={m.id} className="flex min-h-[72px] items-center gap-3 py-2 pl-4 pr-1">
                <button type="button" onClick={() => setEditing(m)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                  <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-full ${m.role === 'manager' ? 'bg-harvest-soft' : 'bg-sunken'}`} aria-hidden="true"><Picto name={m.role === 'manager' ? 'farmer' : 'man-farmer'} size={34} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[17px] font-bold">{m.name}</span>
                    <span className="block truncate text-[14px] text-muted">
                      {t(m.role === 'manager' ? 'team.manager' : 'team.worker')}{m.appAccess ? ` · ${t('team.hasApp')}` : ''}{m.dailyPay ? ` · ${t('team.perDay', { amount: formatMoney(m.dailyPay, cur, locale) })}` : ''}
                    </span>
                  </span>
                </button>
                {m.phone && (
                  <>
                    <a href={`tel:${m.phone.replace(/\s/g, '')}`} aria-label={t('orders.call')} className="grid h-11 w-11 place-items-center rounded-full text-muted active:bg-sunken"><Picto name="telephone-receiver" size={26} /></a>
                    <button type="button" aria-label="WhatsApp" onClick={() => whatsappTo(m.phone, '')} className="grid h-11 w-11 place-items-center rounded-full text-brand active:bg-sunken"><Picto name="speech-balloon" size={26} /></button>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
        {team && team.length === 0 && editing !== 'new' && (
          <div className="flex flex-col items-center gap-3 pt-4 text-center">
            <Picto name="busts-in-silhouette" size={72} />
            <p className="text-[16px] text-muted">{t('team.empty')}</p>
          </div>
        )}
        {editing === 'new' ? (
          <div className="card p-4"><MemberForm onDone={() => setEditing(null)} /></div>
        ) : (
          <button type="button" className="btn-primary" onClick={() => setEditing('new')}><Plus className="h-5 w-5" strokeWidth={2.5} />{t('team.add')}</button>
        )}
      </main>
    </div>
  );
}

function MemberForm({ member, onDone }: { member?: Member; onDone: () => void }) {
  const { t, locale } = useI18n();
  const { farm } = useSession();
  const [name, setName] = useState(member?.name ?? '');
  const [phone, setPhone] = useState(member?.phone ?? '');
  const [role, setRole] = useState<Member['role']>(member?.role ?? 'worker');
  const [pay, setPay] = useState(member?.dailyPay != null ? String(member.dailyPay) : '');
  const [access, setAccess] = useState(!!member?.appAccess);
  const [error, setError] = useState('');
  const { user } = useSession();
  async function save() {
    if (!farm || !name.trim()) return;
    let tel = phone.replace(/[^\d+ ]/g, '').trim();
    // App access goes with the exact number the person signs in with.
    if (access) {
      if (tel.replace(/\D/g, '').length < 8) { setError(t('team.accessNeedsPhone')); return; }
      tel = toE164(findCountry(user?.country) ?? guessCountry(), tel);
    }
    await saveMember({ id: member?.id ?? newId(), farmId: farm.id, name: name.trim(), phone: tel.slice(0, 20), role, dailyPay: pay ? parseAmount(pay) : null, appAccess: access ? 1 : 0 });
    onDone();
  }
  async function remove() {
    if (!member || !confirm(t('team.deleteConfirm', { name: member.name }))) return;
    await deleteMember(member.id);
    onDone();
  }
  return (
    <div className="flex flex-col gap-4">
      <div>
        <label htmlFor="mname" className="label">{t('team.name')}</label>
        <input id="mname" className="field" autoFocus value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
      </div>
      <div>
        <label htmlFor="mphone" className="label">{t('team.phone')}</label>
        <input id="mphone" type="tel" inputMode="tel" className="field num" placeholder="+221 77 000 00 00" value={phone} onChange={(e) => setPhone(e.target.value)} />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className="tile min-h-[80px]" aria-pressed={role === 'worker'} onClick={() => setRole('worker')}><Picto name="man-farmer" size={32} />{t('team.worker')}</button>
        <button type="button" className="tile min-h-[80px]" aria-pressed={role === 'manager'} onClick={() => setRole('manager')}><Picto name="clipboard" size={32} />{t('team.manager')}</button>
      </div>
      <div>
        <label htmlFor="mpay" className="label">{t('team.dailyPay')}</label>
        <div className="flex items-baseline gap-2 rounded-2xl border-2 border-line/[0.1] bg-surface px-4 focus-within:border-brand">
          <input id="mpay" inputMode="decimal" className="num min-w-0 flex-1 bg-transparent py-3.5 text-[18px] focus:outline-none" placeholder="0" value={pay} onChange={(e) => setPay(e.target.value.replace(/[^\d\s.,]/g, ''))} />
          <span className="font-medium text-muted">{currencySymbol(farm?.currency ?? 'XOF', locale)}</span>
        </div>
      </div>
      <fieldset>
        <legend className="label">{t('team.access')}</legend>
        <p className="-mt-1 mb-2 text-[14px] text-muted">{t(role === 'manager' ? 'team.accessHelpManager' : 'team.accessHelpWorker')}</p>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" className="tile min-h-[72px]" aria-pressed={access} onClick={() => { setAccess(true); setError(''); }}><Picto name="mobile-phone" size={28} />{t('team.accessOn')}</button>
          <button type="button" className="tile min-h-[72px]" aria-pressed={!access} onClick={() => { setAccess(false); setError(''); }}><Picto name="locked" size={28} />{t('team.accessOff')}</button>
        </div>
      </fieldset>
      {error && <p role="alert" className="rounded-2xl bg-expense-soft p-3 text-[15px] font-medium text-expense">{error}</p>}
      <div className="flex gap-2">
        {member && <button type="button" onClick={remove} aria-label={t('entry.delete')} className="grid h-[54px] w-[54px] shrink-0 place-items-center rounded-2xl bg-expense-soft text-expense"><Trash2 className="h-5 w-5" /></button>}
        <button type="button" className="btn-ghost flex-1" onClick={onDone}>{t('common.cancel')}</button>
        <button type="button" className="btn-primary flex-1" disabled={!name.trim()} onClick={save}>{t('entry.save')}</button>
      </div>
    </div>
  );
}
