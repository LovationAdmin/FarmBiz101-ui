import { NavLink } from 'react-router-dom';
import { useI18n } from '@/i18n';
import { Picto, type PictoName } from './Picto';
import { useVoiceHelp } from '@/lib/speak';

export function BottomNav() {
  const { t } = useI18n();
  const say = useVoiceHelp();
  const items: { to: string; picto: PictoName; label: string }[] = [
    { to: '/', picto: 'house', label: t('nav.home') },
    { to: '/stock', picto: 'package', label: t('nav.stock') },
    { to: '/history', picto: 'spiral-calendar', label: t('nav.history') },
    { to: '/farm', picto: 'man-farmer', label: t('nav.farm') },
  ];
  return (
    <nav className="safe-bottom fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface/95 backdrop-blur">
      <ul className="mx-auto flex max-w-xl">
        {items.map(({ to, picto, label }) => (
          <li key={to} className="flex-1">
            <NavLink to={to} end={to === '/'} onClick={() => say(label)} className="group flex min-h-[64px] flex-col items-center justify-center gap-0.5 text-[13px] font-bold text-muted aria-[current=page]:text-brand">
              <span className="grid h-9 w-14 place-items-center rounded-full transition-colors group-aria-[current=page]:bg-brand-soft">
                <Picto name={picto} size={26} className="opacity-60 grayscale-[60%] group-aria-[current=page]:opacity-100 group-aria-[current=page]:grayscale-0" />
              </span>
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
