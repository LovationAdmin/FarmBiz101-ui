import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useI18n } from '@/i18n';
import { api, type User } from '@/lib/api';
import { COUNTRIES, flag, guessCountry, toE164, type Country } from '@/lib/countries';
import { errorMessage } from '@/lib/errors';
import { useOnline } from '@/lib/hooks';
import { useSession } from '@/lib/session';
import { Logo } from '@/components/Logo';
import { Picto } from '@/components/Picto';
import { LangSelect } from '@/components/LangSelect';
import { SpeakButton } from '@/components/SpeakButton';

const RESEND_AFTER = 60;

export default function Login() {
  const { t, lang, setLang } = useI18n();
  const online = useOnline();
  const [country, setCountry] = useState<Country>(guessCountry);
  const [local, setLocal] = useState('');
  const [phone, setPhone] = useState<string | null>(null); // set once the code is sent
  const [devCode, setDevCode] = useState<string>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function pickCountry(code: string) {
    const c = COUNTRIES.find((x) => x.code === code)!;
    setCountry(c);
    // A farmer who changes country to Brazil most likely reads Portuguese.
    try { if (!localStorage.getItem('fb.lang')) setLang(c.lang); } catch {}
  }

  async function sendCode(e?: FormEvent) {
    e?.preventDefault();
    setError('');
    const e164 = toE164(country, local);
    setBusy(true);
    try {
      const r = await api<{ phone: string; dev_code?: string }>('POST', '/auth/request-code', { phone: e164, language: lang });
      setPhone(r.phone);
      setDevCode(r.dev_code);
    } catch (err) {
      setError(errorMessage(err, t));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-[100dvh] flex-col">
      <header className="safe-top">
        <div className="pagne-strip pagne-kente -mx-4" aria-hidden="true" />
        <div className="mx-auto flex max-w-xl flex-col items-center gap-4 px-5 pb-2 pt-3">
          <div className="flex w-full justify-end"><LangSelect /></div>
          <Logo className="h-16" />
          <div className="flex items-end gap-1" aria-hidden="true">
            <Picto name="woman-farmer" size={64} />
            <Picto name="ear-of-corn" size={44} />
            <Picto name="mobile-phone" size={52} />
          </div>
          <div className="flex items-center gap-1">
            <p className="max-w-[24ch] text-center text-[19px] font-bold leading-snug">{t('app.tagline')}</p>
            <SpeakButton text={`${t('app.tagline')}. ${t('login.phone')}. ${t('login.phoneHint')}`} />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-xl flex-1 px-4 py-4">
        {!online && (
          <p className="mb-4 flex items-center gap-3 rounded-2xl bg-harvest-soft p-3 text-[15px]">
            <Picto name="cloud" size={32} />{t('login.offline')}
          </p>
        )}
        {phone ? (
          <>
            <Code
              phone={phone} country={country.code} devCode={devCode}
              onBack={() => { setPhone(null); setError(''); }}
              onResend={() => sendCode()}
            />
            {error && <p role="alert" className="mt-4 rounded-2xl bg-expense-soft p-3 text-[15px] font-medium text-expense">{error}</p>}
          </>
        ) : (
          <form onSubmit={sendCode} className="card flex flex-col gap-5 p-5" noValidate>
            <div>
              <label className="label" htmlFor="country">{t('login.country')}</label>
              <select id="country" className="field" value={country.code} onChange={(e) => pickCountry(e.target.value)}>
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>{flag(c.code)} {c.name} (+{c.dial})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="phone">{t('login.phone')}</label>
              <div className="flex items-stretch overflow-hidden rounded-2xl border-2 border-line bg-surface focus-within:border-brand-2">
                <span className="num grid place-items-center bg-sunken px-3 text-[19px] text-muted">+{country.dial}</span>
                <input
                  id="phone" type="tel" inputMode="tel" autoComplete="tel-national" enterKeyHint="send"
                  className="num min-w-0 flex-1 bg-transparent px-3 py-3.5 text-[21px] tracking-wide focus:outline-none"
                  placeholder={country.sample}
                  value={local}
                  onChange={(e) => setLocal(e.target.value)}
                  aria-describedby="phone-hint"
                />
              </div>
              <p id="phone-hint" className="mt-2 text-[14px] text-muted">{t('login.phoneHint')}</p>
            </div>
            {error && <p role="alert" className="rounded-2xl bg-expense-soft p-3 text-[15px] font-semibold text-expense">{error}</p>}
            <button className="btn-primary w-full" disabled={busy || !online || local.replace(/\D/g, '').length < 6}>
              <Picto name="speech-balloon" size={26} />
              {t('login.send')}
            </button>
          </form>
        )}
      </main>
    </div>
  );
}

function Code({ phone, country, devCode, onBack, onResend }: {
  phone: string; country: string; devCode?: string; onBack: () => void; onResend: () => Promise<void> | void;
}) {
  const { t, lang } = useI18n();
  const { signIn } = useSession();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [left, setLeft] = useState(RESEND_AFTER);
  const submitted = useRef('');

  useEffect(() => {
    const id = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, []);

  // Android Chrome reads the code from the SMS by itself (WebOTP).
  useEffect(() => {
    if (!('OTPCredential' in window)) return;
    const ac = new AbortController();
    (navigator.credentials as any)
      .get({ otp: { transport: ['sms'] }, signal: ac.signal })
      .then((c: { code?: string } | null) => c?.code && setCode(c.code))
      .catch(() => {});
    return () => ac.abort();
  }, []);

  async function verify(value: string) {
    if (value.length !== 6 || busy || submitted.current === value) return;
    submitted.current = value;
    setBusy(true);
    setError('');
    try {
      const r = await api<{ token: string; user: User }>('POST', '/auth/verify-code', { phone, code: value, language: lang, country });
      await signIn(r.token, r.user);
    } catch (err) {
      setError(errorMessage(err, t));
      submitted.current = '';
      setBusy(false);
    }
  }

  useEffect(() => { if (code.length === 6) void verify(code); }, [code]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <form onSubmit={(e) => { e.preventDefault(); void verify(code); }} className="card flex flex-col gap-5 p-5" noValidate>
      <button type="button" onClick={onBack} className="btn-ghost -ml-3 self-start px-3 text-[15px]">
        <ArrowLeft className="h-5 w-5" aria-hidden="true" />{t('code.change')}
      </button>
      <div className="flex items-center gap-3">
        <Picto name="speech-balloon" size={48} />
        <div className="min-w-0 flex-1">
          <h1 className="text-[21px] font-semibold leading-tight">{t('code.title')}</h1>
          <p className="mt-1 text-[15px] text-muted">{t('code.sentTo', { phone })}</p>
        </div>
        <SpeakButton text={`${t('code.title')}. ${t('code.sentTo', { phone: phone.replace(/\D/g, '').split('').join(' ') })}`} />
      </div>
      {devCode && <p className="rounded-2xl bg-harvest-soft p-3 text-[15px] font-semibold">{t('code.dev', { code: devCode })}</p>}
      <input
        aria-label={t('code.title')}
        autoFocus type="text" inputMode="numeric" autoComplete="one-time-code" enterKeyHint="done"
        maxLength={6} pattern="[0-9]*"
        className="num field text-center text-[34px] tracking-[0.35em]"
        placeholder="••••••"
        value={code}
        onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
      />
      {error && <p role="alert" className="rounded-2xl bg-expense-soft p-3 text-[15px] font-semibold text-expense">{error}</p>}
      <button className="btn-primary w-full" disabled={busy || code.length !== 6}>{t('code.verify')}</button>
      <button
        type="button" disabled={left > 0}
        onClick={async () => { setLeft(RESEND_AFTER); setCode(''); await onResend(); }}
        className="btn-ghost w-full text-[15px] text-brand disabled:text-muted disabled:opacity-100"
      >
        {left > 0 ? t('code.resendIn', { s: left }) : t('code.resend')}
      </button>
    </form>
  );
}
