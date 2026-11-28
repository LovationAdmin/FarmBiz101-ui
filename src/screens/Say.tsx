import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useI18n, type TKey } from '@/i18n';
import { parseEntry } from '@/lib/parse';
import { useSession } from '@/lib/session';
import { SPEECH_LOCALES } from '@/lib/speak';
import { Picto } from '@/components/Picto';
import { DraftPreview } from '@/components/DraftPreview';

type Recognition = {
  lang: string; interimResults: boolean; continuous: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null; onerror: ((e: { error: string }) => void) | null;
  start: () => void; stop: () => void;
};
const SR = (typeof window !== 'undefined'
  ? (window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition }).SpeechRecognition
    ?? (window as unknown as { webkitSpeechRecognition?: new () => Recognition }).webkitSpeechRecognition
  : undefined);

// Say or type one sentence; FarmBiz turns it into an entry to check.
export default function Say() {
  const { t, lang } = useI18n();
  const navigate = useNavigate();
  const { farm } = useSession();
  const [text, setText] = useState('');
  const [listening, setListening] = useState(false);
  const [error, setError] = useState('');
  const rec = useRef<Recognition | null>(null);
  const parsed = useMemo(() => (text.trim() ? parseEntry(text, farm?.activities ?? []) : null), [text, farm]);

  useEffect(() => () => rec.current?.stop(), []);

  function listen() {
    if (!SR) return;
    if (listening) { rec.current?.stop(); return; }
    setError('');
    const r = new SR();
    r.lang = SPEECH_LOCALES[lang];
    r.interimResults = true;
    r.continuous = false;
    r.onresult = (e) => setText(Array.from(e.results).map((x) => x[0].transcript).join(' '));
    r.onend = () => setListening(false);
    r.onerror = (e) => { setListening(false); if (e.error !== 'aborted' && e.error !== 'no-speech') setError(t('say.micError')); };
    rec.current = r;
    setListening(true);
    r.start();
  }

  return (
    <div className="min-h-[100dvh] pb-10">
      <header className="safe-top sticky top-0 z-10 bg-bg/95 backdrop-blur">
        <div className="mx-auto flex max-w-xl items-center gap-2 px-3 py-2">
          <button onClick={() => navigate(-1)} className="grid h-12 w-12 place-items-center rounded-full bg-surface shadow-card active:scale-95" aria-label={t('common.back')}>
            <ArrowLeft className="h-6 w-6" />
          </button>
          <h1 className="flex-1 text-[20px] font-extrabold leading-tight">{t('say.title')}</h1>
        </div>
      </header>
      <main className="mx-auto flex max-w-xl flex-col gap-4 px-4 pt-2">
        <p className="text-[15px] text-muted">{t('say.hint')}</p>
        {SR ? (
          <button type="button" onClick={listen} aria-pressed={listening}
            className={`mx-auto grid h-36 w-36 place-items-center rounded-full shadow-lift transition-transform active:scale-95
              ${listening ? 'animate-pulse bg-expense-soft ring-8 ring-expense/20' : 'bg-surface'}`}>
            <span className="flex flex-col items-center gap-1">
              <Picto name="studio-microphone" size={64} />
              <span className="text-[15px] font-bold">{listening ? t('say.listening') : t('say.tap')}</span>
            </span>
          </button>
        ) : (
          <p className="flex items-center gap-2 rounded-2xl bg-harvest-soft p-3 text-[15px]"><Picto name="pencil" size={26} />{t('say.noMic')}</p>
        )}
        {error && <p role="alert" className="rounded-2xl bg-expense-soft p-3 text-[15px] font-semibold text-expense">{error}</p>}
        <textarea
          aria-label={t('say.title')}
          className="field min-h-[96px] resize-none text-[18px] leading-snug"
          placeholder={t('say.placeholder')}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        {parsed ? (
          <DraftPreview parsed={parsed} note={text.trim()} />
        ) : (
          <section>
            <h2 className="mb-2 text-[15px] font-bold text-muted">{t('say.examples')}</h2>
            <ul className="flex flex-col gap-2">
              {(['say.ex1', 'say.ex2', 'say.ex3'] as TKey[]).map((k) => (
                <li key={k}>
                  <button type="button" onClick={() => setText(t(k))} className="card w-full p-3 text-left text-[15px] active:scale-[0.99]">« {t(k)} »</button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </div>
  );
}
