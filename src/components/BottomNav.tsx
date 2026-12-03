import { NavLink } from 'react-router-dom';
import { useI18n } from '@/i18n';
import { useVoiceHelp } from '@/lib/speak';
import { Picto } from '@/components/Picto';
import type { PictoName } from '@/lib/pictos';

// White bar, a 3D drawing per tab, the current tab on a golden pill.
export function BottomNav() {
  const { t } = useI18n();
  const say = useVoiceHelp();
  const items: { to: string; picto: PictoName; label: string }[] = [
    { to: '/', picto: 'house', label: t('nav.home') },
    { to: '/stock', picto: 'package', label: t('nav.stock') },
    { to: '/projects', picto: 'seedling', label: t('nav.projects') },
    { to: '/history', picto: 'spiral-calendar', label: t('nav.history') },
    { to: '/farm', picto: 'tractor', label: t('nav.farm') },
  ];
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t-2 border-line/[0.08] bg-surface px-1.5 pb-[max(8px,env(safe-area-inset-bottom))] pt-1.5 shadow-lift">
      <ul className="mx-auto grid max-w-xl grid-cols-5 gap-1">
        {items.map(({ to, picto, label }) => (
          <li key={to}>
            <NavLink to={to} end={to === '/' || to === '/projects'} onClick={() => say(label)}
              className="group flex min-h-[64px] flex-col items-center justify-center gap-0.5 rounded-2xl text-[12.5px] font-bold text-muted transition-[transform,background-color] duration-150 active:scale-95 aria-[current=page]:bg-harvest-soft aria-[current=page]:text-ink">
              <span className="transition-transform duration-200 group-aria-[current=page]:scale-110"><Picto name={picto} size={30} /></span>
              <span className="max-w-full truncate px-0.5">{label}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
