import { useEffect, useRef, useState } from 'react';
import type { Lang } from '@/i18n';
import { SPEECH_LOCALES } from './speak';

// Speech to text from the phone's browser (Chrome on Android has it).
type Recognition = {
  lang: string; interimResults: boolean; continuous: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null; onerror: ((e: { error: string }) => void) | null;
  start: () => void; stop: () => void;
};
type W = { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
export const SR = typeof window !== 'undefined' ? (window as unknown as W).SpeechRecognition ?? (window as unknown as W).webkitSpeechRecognition : undefined;

// Tap to talk, tap again to stop; the words land in onText as they come.
export function useDictation(lang: Lang, onText: (s: string) => void, onError: () => void) {
  const [listening, setListening] = useState(false);
  const rec = useRef<Recognition | null>(null);
  useEffect(() => () => rec.current?.stop(), []);
  function toggle() {
    if (!SR) return;
    if (listening) { rec.current?.stop(); return; }
    const r = new SR();
    r.lang = SPEECH_LOCALES[lang];
    r.interimResults = true;
    r.continuous = false;
    r.onresult = (e) => onText(Array.from(e.results).map((x) => x[0].transcript).join(' '));
    r.onend = () => setListening(false);
    r.onerror = (e) => { setListening(false); if (e.error !== 'aborted' && e.error !== 'no-speech') onError(); };
    rec.current = r;
    setListening(true);
    r.start();
  }
  return { available: !!SR, listening, toggle };
}
