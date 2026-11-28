import { Languages } from 'lucide-react';
import { LANGS, useI18n, type Lang } from '@/i18n';

export function LangSelect({ onBoard = false }: { onBoard?: boolean }) {
  const { lang, setLang, t } = useI18n();
  return (
    <label className={`relative inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-3 text-[14px] font-semibold
      ${onBoard ? 'border-board-line text-chalk' : 'border-line text-ink'}`}>
      <Languages className="h-4 w-4" aria-hidden="true" />
      <span>{LANGS.find((l) => l.code === lang)?.label}</span>
      <select
        aria-label={t('lang.label')}
        value={lang}
        onChange={(e) => setLang(e.target.value as Lang)}
        className="absolute inset-0 cursor-pointer opacity-0"
      >
        {LANGS.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
      </select>
    </label>
  );
}
