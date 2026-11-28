import { useCallback, useSyncExternalStore } from 'react';
import { useI18n, type Lang } from '@/i18n';

const VOICES: Record<Lang, string> = { fr: 'fr-FR', en: 'en-GB', es: 'es-ES', pt: 'pt-BR' };

export const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

// Reads a text aloud in the farmer's language, for those who do not read.
export function speak(text: string, lang: Lang) {
  if (!canSpeak()) return;
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = VOICES[lang];
  const voice = synth.getVoices().find((v) => v.lang.toLowerCase().startsWith(lang));
  if (voice) u.voice = voice;
  u.rate = 0.95;
  synth.speak(u);
}

// Voice help: when on, every drawing the farmer taps is said aloud.
const KEY = 'fb.voice';
const listeners = new Set<() => void>();
function read() {
  try { return localStorage.getItem(KEY) === '1'; } catch { return false; }
}
export function setVoiceHelp(on: boolean) {
  try { localStorage.setItem(KEY, on ? '1' : '0'); } catch {}
  listeners.forEach((l) => l());
}
export function useVoiceHelpEnabled() {
  return useSyncExternalStore((cb) => { listeners.add(cb); return () => { listeners.delete(cb); }; }, read);
}

export function useVoiceHelp() {
  const { lang } = useI18n();
  const on = useVoiceHelpEnabled();
  return useCallback((text: string) => { if (on) speak(text, lang); }, [on, lang]);
}

export const SPEECH_LOCALES = VOICES;
