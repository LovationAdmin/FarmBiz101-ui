import { useI18n } from '@/i18n';
import { canSpeak, speak } from '@/lib/speak';
import { Picto } from './Picto';

export function SpeakButton({ text, className = '' }: { text: string; className?: string }) {
  const { t, lang } = useI18n();
  if (!canSpeak()) return null;
  return (
    <button
      type="button"
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); speak(text, lang); }}
      className={`grid h-12 w-12 shrink-0 place-items-center rounded-full bg-white/90 shadow-sm active:scale-95 ${className}`}
      aria-label={t('common.listen')}
    >
      <Picto name="speaker-high-volume" size={28} />
    </button>
  );
}
