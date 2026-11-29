import { CalendarDays, Home, Package, Tractor, type LucideIcon } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useI18n } from '@/i18n';
import { useVoiceHelp } from '@/lib/speak';

export function BottomNav() {
  const { t } = useI18n();
  const say = useVoiceHelp();
  const items: { to: string; icon: LucideIcon; label: string }[] = [
    { to: '/', icon: Home, label: t('nav.home') },
    { to: '/stock', icon: Package, label: t('nav.stock') },
    { to: '/history', icon: CalendarDays, label: t('nav.history') },
    { to: '/farm', icon: Tractor, label: t('nav.farm') },
  ];
  return (
    <nav className="safe-bottom fixed inset-x-0 bottom-0 z-20 border-t border-line/[0.08] bg-bg/95 backdrop-blur">
      <ul className="mx-auto flex max-w-xl">
        {items.map(({ to, icon: Icon, label }) => (
          <li key={to} className="flex-1">
            <NavLink to={to} end={to === '/'} onClick={() => say(label)}
              className="group flex min-h-[64px] flex-col items-center justify-center gap-1 text-[13px] font-medium text-faint transition-colors duration-150 aria-[current=page]:text-brand">
              <span className="grid h-8 w-14 place-items-center rounded-full transition-colors duration-150 group-aria-[current=page]:bg-brand-soft">
                <Icon className="h-[22px] w-[22px]" strokeWidth={1.75} />
              </span>
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
