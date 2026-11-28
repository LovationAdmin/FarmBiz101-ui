import { LANGS, useI18n, type Lang } from '@/i18n';
import { Picto } from './Picto';

export function LangSelect() {
  const { lang, setLang, t } = useI18n();
  return (
    <label className="relative inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-surface px-3 text-[14px] font-bold shadow-card">
      <Picto name="globe-with-meridians" size={22} />
      <span>{LANGS.find((l) => l.code === lang)?.label}</span>
      <select aria-label={t('lang.label')} value={lang} onChange={(e) => setLang(e.target.value as Lang)} className="absolute inset-0 cursor-pointer opacity-0">
        {LANGS.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
      </select>
    </label>
  );
}
