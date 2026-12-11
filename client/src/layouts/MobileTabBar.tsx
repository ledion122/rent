import { NavLink } from 'react-router-dom';
import { Home, Search, CalendarDays, LayoutDashboard, User, LogIn } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { cn } from '@/lib/utils';

/** App-style bottom navigation for phones and small tablets. */
export default function MobileTabBar() {
  const { user } = useAuth();
  const { tx } = useLanguage();

  const items = [
    { to: '/', label: tx('Ballina', 'Home'), icon: Home, end: true },
    { to: '/search', label: tx('Kërko', 'Search'), icon: Search },
    { to: '/dashboard', label: tx('Udhëtimet', 'Trips'), icon: CalendarDays },
    { to: '/owner-dashboard', label: tx('Pronari', 'Host'), icon: LayoutDashboard },
    user
      ? { to: '/profile', label: tx('Profili', 'Profile'), icon: User }
      : { to: '/login', label: tx('Kyçu', 'Log in'), icon: LogIn },
  ];

  return (
    <nav
      aria-label={tx('Navigimi kryesor', 'Main navigation')}
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-lg border-t border-gray-100 shadow-[0_-4px_20px_rgba(15,23,42,0.06)] pb-safe"
    >
      <ul className="grid grid-cols-5 max-w-xl mx-auto">
        {items.map((item) => (
          <li key={item.to}>
            <NavLink
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center justify-center gap-0.5 h-16 text-[10px] xs:text-[11px] font-semibold transition-colors',
                  isActive ? 'text-primary-600' : 'text-secondary-400 hover:text-secondary-700'
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span className={cn('flex items-center justify-center w-12 h-7 rounded-full transition-colors', isActive && 'bg-primary-50')}>
                    <item.icon className="w-5 h-5" strokeWidth={isActive ? 2.4 : 2} />
                  </span>
                  <span className="truncate max-w-full px-1">{item.label}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
