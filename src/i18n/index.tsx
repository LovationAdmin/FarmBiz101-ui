import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import fr, { type Dict } from './fr';
import en from './en';
import es from './es';
import pt from './pt';

export type Lang = 'fr' | 'en' | 'es' | 'pt';
export const LANGS: { code: Lang; label: string }[] = [
  { code: 'fr', label: 'Français' },
  { code: 'en', label: 'English' },
  { code: 'es', label: 'Español' },
  { code: 'pt', label: 'Português' },
];
const dicts: Record<Lang, Dict> = { fr, en, es, pt };
export type TKey = keyof Dict;

const LOCALES: Record<Lang, string> = { fr: 'fr', en: 'en', es: 'es', pt: 'pt' };

export function detectLang(): Lang {
  try {
    const saved = localStorage.getItem('fb.lang');
    if (saved && saved in dicts) return saved as Lang;
  } catch {}
  for (const l of navigator.languages ?? [navigator.language]) {
    const base = l.slice(0, 2).toLowerCase();
    if (base in dicts) return base as Lang;
  }
  return 'en';
}

type Ctx = {
  lang: Lang;
  locale: string;
  setLang: (l: Lang) => void;
  t: (key: TKey, vars?: Record<string, string | number>) => string;
};
const I18nContext = createContext<Ctx | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(detectLang);
  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try { localStorage.setItem('fb.lang', l); } catch {}
    document.documentElement.lang = l;
  }, []);
  const t = useCallback(
    (key: TKey, vars?: Record<string, string | number>) => {
      let s = dicts[lang][key] ?? fr[key] ?? key;
      if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
      return s;
    },
    [lang],
  );
  const value = useMemo(() => ({ lang, locale: LOCALES[lang], setLang, t }), [lang, setLang, t]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n outside I18nProvider');
  return ctx;
}
