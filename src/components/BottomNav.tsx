import { CalendarDays, Home, Package, Sprout, Tractor, type LucideIcon } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useI18n } from '@/i18n';
import { useVoiceHelp } from '@/lib/speak';

export function BottomNav() {
  const { t } = useI18n();
  const say = useVoiceHelp();
  const items: { to: string; icon: LucideIcon; label: string }[] = [
    { to: '/', icon: Home, label: t('nav.home') },
    { to: '/stock', icon: Package, label: t('nav.stock') },
    { to: '/projects', icon: Sprout, label: t('nav.projects') },
    { to: '/history', icon: CalendarDays, label: t('nav.history') },
    { to: '/farm', icon: Tractor, label: t('nav.farm') },
  ];
  return (
    <nav className="safe-bottom fixed inset-x-0 bottom-0 z-20 bg-night">
      <ul className="mx-auto flex max-w-xl">
        {items.map(({ to, icon: Icon, label }) => (
          <li key={to} className="flex-1">
            <NavLink to={to} end={to === '/' || to === '/projects'} onClick={() => say(label)}
              className="group flex min-h-[64px] flex-col items-center justify-center gap-1 text-[13px] font-bold text-white/60 transition-colors duration-150 aria-[current=page]:text-marigold">
              <span className="grid h-8 w-12 place-items-center rounded-full transition-colors duration-150 group-aria-[current=page]:bg-white/10">
                <Icon className="h-[22px] w-[22px]" strokeWidth={2} />
              </span>
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
