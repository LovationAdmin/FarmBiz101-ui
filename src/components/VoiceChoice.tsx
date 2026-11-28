import { useI18n } from '@/i18n';
import { canSpeak, speak } from '@/lib/speak';
import { Picto } from './Picto';

// « With voice » / « without voice », as two pictures.
export function VoiceChoice({ value, onChange }: { value: boolean; onChange: (on: boolean) => void }) {
  const { t, lang } = useI18n();
  if (!canSpeak()) return null;
  return (
    <fieldset>
      <legend className="label"><Picto name="speaker-high-volume" size={24} />{t('voice.title')}</legend>
      <p className="-mt-1 mb-2 text-[14px] text-muted">{t('voice.help')}</p>
      <div className="grid grid-cols-2 gap-2.5">
        <button type="button" className="tile min-h-[92px] text-[15px]" aria-pressed={value}
          onClick={() => { onChange(true); speak(t('voice.help'), lang); }}>
          <Picto name="speaker-high-volume" size={40} />{t('voice.on')}
        </button>
        <button type="button" className="tile min-h-[92px] text-[15px]" aria-pressed={!value}
          onClick={() => { onChange(false); window.speechSynthesis?.cancel(); }}>
          <Picto name="muted-speaker" size={40} />{t('voice.off')}
        </button>
      </div>
    </fieldset>
  );
}
