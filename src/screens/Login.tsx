import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, ChevronDown, Lock, RotateCw, X } from 'lucide-react';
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
const TOP = 6; // the countries FarmBiz serves first, shown before the others

// A national number grouped like the country's sample: "77 123 45 67".
const groupsOf = (c: Country) => c.sample.split(/\s+/).map((g) => g.replace(/\D/g, '').length);
const lengthOf = (c: Country) => groupsOf(c).reduce((a, b) => a + b, 0);
function group(d: string, c: Country) {
  const out: string[] = [];
  let i = 0;
  for (const n of groupsOf(c)) { if (i >= d.length) break; out.push(d.slice(i, i + n)); i += n; }
  if (i < d.length) out.push(d.slice(i));
  return out.join(' ');
}

export default function Login() {
  const { t, lang, setLang } = useI18n();
  const online = useOnline();
  const [country, setCountry] = useState<Country>(guessCountry);
  const [local, setLocal] = useState('');
  const [picker, setPicker] = useState(false);
  const [phone, setPhone] = useState<string | null>(null); // set once the code is sent
  const [devCode, setDevCode] = useState<string>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const len = lengthOf(country);
  const full = local.length >= len;

  function pickCountry(c: Country) {
    setCountry(c);
    setLocal((d) => d.slice(0, lengthOf(c) + 1));
    setPicker(false);
    // A farmer who changes country to Brazil most likely reads Portuguese.
    try { if (!localStorage.getItem('fb.lang')) setLang(c.lang); } catch {}
  }

  async function sendCode(e?: FormEvent) {
    e?.preventDefault();
    setError('');
    setBusy(true);
    try {
      const r = await api<{ phone: string; dev_code?: string }>('POST', '/auth/request-code', { phone: toE164(country, local), language: lang });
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
      <div className="pagne-strip pagne-kente safe-top" aria-hidden="true" />
      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col px-5 pb-6 pt-3">
        <header className="flex min-h-12 items-center justify-between">
          {phone ? (
            <button type="button" onClick={() => { setPhone(null); setError(''); }} aria-label={t('code.change')}
              className="grid h-12 w-12 place-items-center rounded-full border-2 border-line bg-surface active:scale-95">
              <ArrowLeft className="h-6 w-6" strokeWidth={2.5} />
            </button>
          ) : <Logo className="h-11" />}
          <LangSelect />
        </header>

        <Steps current={phone ? 1 : 0} />

        {!online && (
          <p className="mt-4 flex items-center gap-3 rounded-2xl bg-harvest-soft p-3 text-[15px] font-semibold">
            <Picto name="cloud" size={32} />{t('login.offline')}
          </p>
        )}

        {phone ? (
          <Code phone={phone} country={country.code} devCode={devCode} error={error} onResend={() => sendCode()} />
        ) : (
          <form onSubmit={sendCode} className="flex flex-1 flex-col" noValidate>
            <div className="mt-6 flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <h1 className="text-[28px] font-extrabold leading-tight tracking-[-0.02em]">{t('login.welcome')}</h1>
                <p className="mt-1 text-[16px] font-bold text-muted">{t('app.tagline')}</p>
              </div>
              <SpeakButton text={`${t('login.welcome')}. ${t('login.phone')}. ${t('login.phoneHint')}`} />
            </div>

            <span className="label mt-6" id="cc-label">{t('login.country')}</span>
            <button type="button" aria-labelledby="cc-label" aria-haspopup="dialog" onClick={() => setPicker(true)}
              className="flex h-16 w-full items-center gap-3 rounded-2xl border-2 border-line bg-surface px-4 text-left shadow-card active:scale-[0.99]">
              <span className="text-[32px] leading-none" aria-hidden="true">{flag(country.code)}</span>
              <span className="min-w-0 flex-1 truncate text-[18px] font-bold">{country.name}</span>
              <span className="num text-[18px] font-extrabold text-muted">+{country.dial}</span>
              <ChevronDown className="h-6 w-6 text-muted" strokeWidth={2.5} />
            </button>

            <label htmlFor="phone" className="label mt-5">{t('login.phone')}</label>
            <div className={`flex h-[76px] items-center gap-3 rounded-2xl border-2 bg-surface px-4 shadow-card transition-colors focus-within:border-indigo ${full ? 'border-income' : 'border-line'}`}>
              <Picto name="mobile-phone" size={36} />
              <span className="num text-[20px] font-extrabold text-muted">+{country.dial}</span>
              <input
                id="phone" type="tel" inputMode="numeric" autoComplete="tel-national" enterKeyHint="send"
                className="num min-w-0 flex-1 bg-transparent text-[28px] font-extrabold tracking-wide placeholder:text-faint focus:outline-none"
                placeholder={group('0'.repeat(len), country).replace(/0/g, '•')}
                value={group(local, country)}
                onChange={(e) => setLocal(e.target.value.replace(/\D/g, '').slice(0, len + 1))}
                aria-describedby="phone-hint"
              />
            </div>
            <div className="mt-3 flex items-center gap-1.5" aria-hidden="true">
              {Array.from({ length: len }, (_, i) => (
                <span key={i} className={`h-2.5 flex-1 rounded-full transition-colors ${i < local.length ? (full ? 'bg-income' : 'bg-indigo') : 'bg-sunken'}`} />
              ))}
            </div>

            <p id="phone-hint" className="mt-6 flex items-center gap-3 rounded-2xl bg-indigo/10 p-4 text-[15px] font-bold text-indigo">
              <Lock className="h-6 w-6 shrink-0" strokeWidth={2.5} aria-hidden="true" />{t('login.phoneHint')}
            </p>
            {error && <p role="alert" className="mt-4 rounded-2xl bg-expense-soft p-3 text-[15px] font-semibold text-expense">{error}</p>}

            <div className="mt-auto pt-6">
              <button className="btn-primary h-16 w-full text-[20px]" disabled={busy || !online || local.length < 6}>
                <Picto name="speech-balloon" size={32} />{t('login.send')}
              </button>
            </div>
          </form>
        )}
      </div>

      {picker && <CountrySheet current={country.code} onPick={pickCountry} onClose={() => setPicker(false)} />}
    </div>
  );
}

function Steps({ current }: { current: number }) {
  const { t } = useI18n();
  const steps = [
    { label: t('login.stepPhone'), picto: 'mobile-phone' },
    { label: t('login.stepCode'), picto: 'speech-balloon' },
    { label: t('login.stepIn'), picto: 'house' },
  ] as const;
  return (
    <ol className="mt-4 flex items-center gap-2">
      {steps.map((st, i) => (
        <li key={st.label} className="min-w-0 flex-1" aria-current={i === current ? 'step' : undefined}>
          <span className={`flex items-center gap-1.5 rounded-full py-1.5 pl-1.5 pr-3 text-[14px] font-bold ${i === current ? 'bg-ink text-bg' : i < current ? 'bg-income-soft text-income' : 'bg-sunken text-muted'}`}>
            <Picto name={st.picto} size={24} /><span className="truncate">{st.label}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

function Code({ phone, country, devCode, error: sendError, onResend }: {
  phone: string; country: string; devCode?: string; error: string; onResend: () => Promise<void> | void;
}) {
  const { t, lang } = useI18n();
  const { signIn } = useSession();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [left, setLeft] = useState(RESEND_AFTER);
  const submitted = useRef('');
  const boxes = useRef<(HTMLInputElement | null)[]>([]);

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
      .then((c: { code?: string } | null) => c?.code && setCode(c.code.slice(0, 6)))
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
      setOk(true);
      await signIn(r.token, r.user);
    } catch (err) {
      setError(errorMessage(err, t));
      navigator.vibrate?.(200);
      submitted.current = '';
      setBusy(false);
    }
  }

  useEffect(() => { if (code.length === 6) void verify(code); }, [code]); // eslint-disable-line react-hooks/exhaustive-deps

  // Typing or pasting in any box fills the following ones.
  function put(i: number, raw: string) {
    const d = raw.replace(/\D/g, '');
    setError('');
    if (!d) return;
    const next = code.padEnd(6, ' ').split('');
    for (let k = 0; k < d.length && i + k < 6; k++) next[i + k] = d[k];
    const v = next.join('').replace(/\s+$/, '').replace(/\s/g, '');
    setCode(v.slice(0, 6));
    boxes.current[Math.min(5, i + d.length)]?.focus();
  }
  function erase(i: number) {
    setError('');
    const at = code[i] ? i : Math.max(0, i - 1);
    setCode(code.slice(0, at));
    boxes.current[at]?.focus();
  }

  const spoken = phone.replace(/\D/g, '').split('').join(' ');
  const shown = error || sendError;
  return (
    <form onSubmit={(e) => { e.preventDefault(); void verify(code); }} className="flex flex-1 flex-col" noValidate>
      <div className="mt-6 flex items-start gap-3">
        <Picto name="speech-balloon" size={56} />
        <div className="min-w-0 flex-1">
          <h1 className="text-[26px] font-extrabold leading-tight tracking-[-0.02em]">{t('code.title')}</h1>
          <p className="mt-1 text-[15px] font-bold text-muted">{t('code.sentTo', { phone })}</p>
        </div>
        <SpeakButton text={`${t('code.title')}. ${t('code.sentTo', { phone: spoken })}`} />
      </div>
      {devCode && <p className="mt-4 rounded-2xl bg-harvest-soft p-3 text-[15px] font-semibold">{t('code.dev', { code: devCode })}</p>}

      <div className={`mt-7 grid grid-cols-6 gap-2 ${error ? 'shake' : ''}`} role="group" aria-label={t('code.title')}>
        {Array.from({ length: 6 }, (_, i) => (
          <input
            key={i} ref={(el) => { boxes.current[i] = el; }}
            autoFocus={i === 0} inputMode="numeric" pattern="[0-9]*" aria-label={`${i + 1} / 6`}
            autoComplete={i === 0 ? 'one-time-code' : 'off'}
            value={code[i] ?? ''}
            onFocus={(e) => e.currentTarget.select()}
            onChange={(e) => put(i, e.target.value.replace(code[i] ?? '', '') || e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Backspace') { e.preventDefault(); erase(i); } }}
            className={`num h-[68px] w-full rounded-2xl border-[3px] bg-surface text-center text-[32px] font-extrabold shadow-card transition-colors focus:border-indigo focus:outline-none ${
              ok ? 'border-income bg-income-soft text-income' : error ? 'border-expense bg-expense-soft text-expense' : code[i] ? 'border-ink' : 'border-line'}`}
          />
        ))}
      </div>

      <div className="mt-4 min-h-14" aria-live="assertive">
        {shown && (
          <p role="alert" className="pop flex items-center gap-3 rounded-2xl bg-expense-soft p-3 text-[15px] font-bold text-expense">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-expense text-white"><X className="h-5 w-5" strokeWidth={3} /></span>
            {shown}
          </p>
        )}
      </div>

      {left > 0 ? (
        <div className="flex h-14 items-center gap-3 rounded-2xl bg-sunken px-4 text-[15px] font-bold text-muted">
          <span aria-hidden="true" className="h-8 w-8 shrink-0 rounded-full border-2 border-indigo"
            style={{ background: `conic-gradient(rgb(var(--indigo)) ${(left / RESEND_AFTER) * 100}%, transparent 0)` }} />
          {t('code.resendIn', { s: left })}
        </div>
      ) : (
        <button type="button" onClick={async () => { setLeft(RESEND_AFTER); setCode(''); setError(''); await onResend(); }}
          className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl border-2 border-indigo bg-surface text-[17px] font-extrabold text-indigo active:scale-[0.98]">
          <RotateCw className="h-5 w-5" strokeWidth={2.5} />{t('code.resend')}
        </button>
      )}

      <p className="mt-6 flex items-center gap-3 text-[15px] font-bold text-muted">
        <Lock className="h-5 w-5 shrink-0" strokeWidth={2.5} aria-hidden="true" />{t('login.noEmail')}
      </p>

      <div className="mt-auto pt-6">
        <button className="btn-primary h-16 w-full text-[20px]" disabled={busy || code.length !== 6}>{t('code.verify')}</button>
      </div>
    </form>
  );
}

function CountrySheet({ current, onPick, onClose }: { current: string; onPick: (c: Country) => void; onClose: () => void }) {
  const { t } = useI18n();
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    addEventListener('keydown', esc);
    return () => removeEventListener('keydown', esc);
  }, [onClose]);
  const row = (c: Country) => (
    <li key={c.code}>
      <button type="button" onClick={() => onPick(c)} aria-pressed={c.code === current}
        className={`flex h-16 w-full items-center gap-4 rounded-2xl px-3 text-left active:scale-[0.99] ${c.code === current ? 'bg-income-soft ring-2 ring-income' : ''}`}>
        <span className="text-[34px] leading-none" aria-hidden="true">{flag(c.code)}</span>
        <span className="min-w-0 flex-1 truncate text-[18px] font-bold">{c.name}</span>
        <span className="num text-[18px] font-extrabold text-muted">+{c.dial}</span>
      </button>
    </li>
  );
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={t('login.chooseCountry')}
        className="sheet-up max-h-[85dvh] w-full max-w-xl overflow-y-auto rounded-t-[28px] bg-surface p-4 pb-[calc(2rem+env(safe-area-inset-bottom))]"
        onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-line" aria-hidden="true" />
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-[20px] font-extrabold">{t('login.chooseCountry')}</h2>
          <button type="button" onClick={onClose} aria-label={t('common.cancel')} className="grid h-12 w-12 place-items-center rounded-full bg-sunken">
            <X className="h-6 w-6" strokeWidth={2.5} />
          </button>
        </div>
        <ul>{COUNTRIES.slice(0, TOP).map(row)}</ul>
        <p className="mb-1 mt-4 px-3 text-[13px] font-bold uppercase tracking-wide text-muted">{t('login.otherCountries')}</p>
        <ul>{COUNTRIES.slice(TOP).map(row)}</ul>
      </div>
    </div>
  );
}
