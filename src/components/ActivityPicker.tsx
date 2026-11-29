import { useI18n } from '@/i18n';
import { ACTIVITIES, actLabel } from '@/lib/categories';
import { Picto } from './Picto';
import { useVoiceHelp } from '@/lib/speak';

export function ActivityPicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const { t } = useI18n();
  const say = useVoiceHelp();
  const toggle = (id: string) => {
    if (value.includes(id)) onChange(value.filter((x) => x !== id));
    else { onChange([...value, id]); say(t(actLabel(id))); }
  };
  return (
    <div className="grid grid-cols-3 gap-2.5">
      {ACTIVITIES.map(({ id, picto }) => {
        const on = value.includes(id);
        return (
          <button key={id} type="button" className="tile min-h-[96px]" aria-pressed={on} onClick={() => toggle(id)}>
            <Picto name={picto} size={42} />
            <span className="line-clamp-2">{t(actLabel(id))}</span>
            {on && <span className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-brand-2 text-[14px] font-bold text-white" aria-hidden="true">✓</span>}
          </button>
        );
      })}
    </div>
  );
}
