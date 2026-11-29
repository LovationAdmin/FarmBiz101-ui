import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, MessageSquareText } from 'lucide-react';
import { useI18n, type TKey } from '@/i18n';
import { parseEntry } from '@/lib/parse';
import { useSession } from '@/lib/session';
import { SPEECH_LOCALES } from '@/lib/speak';
import { Picto } from '@/components/Picto';
import { ScreenHeader } from '@/components/ScreenHeader';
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
      <ScreenHeader motif="adinkra" title={t('say.title')} />
      <main className="mx-auto flex max-w-xl flex-col gap-6 px-4 pt-2">
        <p className="text-[15px] text-muted">{t('say.hint')}</p>
        {SR ? (
          <button type="button" onClick={listen} aria-pressed={listening}
            className={`mx-auto grid h-36 w-36 place-items-center rounded-full transition-[transform,box-shadow] duration-200 ease-out active:scale-[0.97]
              ${listening ? 'bg-expense-soft ring-8 ring-expense/20' : 'border border-line/[0.08] bg-surface'}`}>
            <span className="flex flex-col items-center gap-1">
              <Picto name="studio-microphone" size={64} />
              <span className="text-[15px] font-medium">{listening ? t('say.listening') : t('say.tap')}</span>
            </span>
          </button>
        ) : (
          <p className="flex items-center gap-2 rounded-2xl bg-harvest-soft p-3 text-[15px]">{t('say.noMic')}</p>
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
            <h2 className="mb-2 text-[15px] font-medium text-muted">{t('say.examples')}</h2>
            <ul className="list">
              {(['say.ex1', 'say.ex2', 'say.ex3'] as TKey[]).map((k) => (
                <li key={k}>
                  <button type="button" onClick={() => setText(t(k))} className="min-h-[52px] w-full px-4 py-3 text-left text-[15px] transition-colors duration-150 active:bg-sunken">« {t(k)} »</button>
                </li>
              ))}
            </ul>
          </section>
        )}
        <Link to="/sms" className="card flex min-h-[60px] items-center gap-3 px-4 transition-colors duration-150 active:bg-sunken">
          <MessageSquareText className="icon" /><span className="flex-1 text-[16px] font-medium">{t('sms.title')}</span><ChevronRight className="icon" />
        </Link>
      </main>
    </div>
  );
}
