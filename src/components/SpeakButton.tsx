import { Volume2 } from 'lucide-react';
import { useI18n } from '@/i18n';
import { canSpeak, speak } from '@/lib/speak';

export function SpeakButton({ text, className = '' }: { text: string; className?: string }) {
  const { t, lang } = useI18n();
  if (!canSpeak()) return null;
  return (
    <button type="button" onClick={(e) => { e.preventDefault(); e.stopPropagation(); speak(text, lang); }}
      className={`grid h-12 w-12 shrink-0 place-items-center rounded-full text-muted transition-colors duration-150 active:bg-sunken ${className}`}
      aria-label={t('common.listen')}>
      <Volume2 className="h-5 w-5" strokeWidth={1.75} />
    </button>
  );
}
