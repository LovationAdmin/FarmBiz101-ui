import { History, Home, Tractor } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useI18n } from '@/i18n';

export function BottomNav() {
  const { t } = useI18n();
  const items = [
    { to: '/', icon: Home, label: t('nav.home') },
    { to: '/history', icon: History, label: t('nav.history') },
    { to: '/farm', icon: Tractor, label: t('nav.farm') },
  ];
  return (
    <nav className="safe-bottom fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface">
      <ul className="mx-auto flex max-w-xl">
        {items.map(({ to, icon: Icon, label }) => (
          <li key={to} className="flex-1">
            <NavLink
              to={to}
              end
              className={({ isActive }) =>
                `flex min-h-[60px] flex-col items-center justify-center gap-0.5 text-[13px] font-semibold
                ${isActive ? 'text-brand' : 'text-muted'}`
              }
            >
              {({ isActive }) => (
                <>
                  <span className={`grid h-8 w-14 place-items-center rounded-full ${isActive ? 'bg-brand-soft' : ''}`}>
                    <Icon className="h-[22px] w-[22px]" strokeWidth={isActive ? 2.4 : 2} />
                  </span>
                  {label}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
