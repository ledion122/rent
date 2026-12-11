import { useState, useRef, useEffect } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X, Settings, LogOut, LayoutDashboard, CalendarDays, Search, Plus, Download, Globe, User, Shield, ChevronDown } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Avatar } from '@/components/ui';
import NotificationBell from '@/components/layout/NotificationBell';
import { cn } from '@/lib/utils';
import { Logo, BRAND } from '@/components/brand/Logo';

export { Logo };


export default function Navbar() {
  const { user, logout } = useAuth();
  const { language, setLanguage, tx } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const isHome = location.pathname === '/';
  const transparent = isHome && !scrolled && !isOpen;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setIsOpen(false);
    setShowDropdown(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) setShowDropdown(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const mainLinks = [
    { label: tx('Gjej makinë', 'Find a car'), path: '/search', icon: Search },
    ...(user
      ? [
          { label: tx('Rezervimet e mia', 'My trips'), path: '/dashboard', icon: CalendarDays },
          { label: tx('Paneli i pronarit', 'Host panel'), path: '/owner-dashboard', icon: LayoutDashboard },
        ]
      : []),
  ];

  const accountLinks = [
    { label: tx('Profili', 'Profile'), path: '/profile', icon: User },
    { label: tx('Cilësimet', 'Settings'), path: '/settings', icon: Settings },
    ...(user?.role === 'admin' ? [{ label: 'Admin', path: '/admin', icon: Shield }] : []),
  ];

  const linkClass = (active: boolean) =>
    cn(
      'flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap',
      transparent
        ? active ? 'text-white bg-white/10' : 'text-white/80 hover:text-white hover:bg-white/10'
        : active ? 'text-primary-700 bg-primary-50' : 'text-secondary-600 hover:text-secondary-900 hover:bg-secondary-100'
    );

  return (
    <nav className="fixed top-0 left-0 right-0 z-50">
      <div className={cn('transition-all duration-300 pt-safe', transparent ? 'bg-transparent' : 'bg-white/90 backdrop-blur-lg border-b border-gray-100 shadow-sm')}>
        <div className="container-page">
          <div className="flex items-center justify-between h-16 gap-4">
            <Link to="/" aria-label={BRAND.name}><Logo light={transparent} /></Link>

            <div className="hidden lg:flex items-center gap-1">
              {mainLinks.map((link) => (
                <NavLink key={link.path} to={link.path} className={({ isActive }) => linkClass(isActive)}>
                  <link.icon className="w-4 h-4" />
                  {link.label}
                </NavLink>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <Link
                to="/list-vehicle"
                className={cn(
                  'hidden xl:inline-flex btn-base px-4 py-2 text-sm whitespace-nowrap',
                  transparent ? 'bg-white/10 text-white hover:bg-white/20 border border-white/20' : 'btn-outline px-4 py-2'
                )}
              >
                <Plus className="w-4 h-4" /> {tx('Jep makinën me qira', 'List your car')}
              </Link>

              <Link
                to="/download"
                title={tx('Shkarko aplikacionin', 'Download the app')}
                className={cn('hidden md:flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-bold transition-colors', transparent ? 'text-white/80 hover:bg-white/10' : 'text-secondary-600 hover:bg-secondary-100')}
              >
                <Download className="w-4 h-4" />
                <span className="hidden xl:inline">{tx('Aplikacioni', 'App')}</span>
              </Link>

              <button
                onClick={() => setLanguage(language === 'sq' ? 'en' : 'sq')}
                className={cn('flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-bold transition-colors', transparent ? 'text-white/80 hover:bg-white/10' : 'text-secondary-600 hover:bg-secondary-100')}
                aria-label="Language"
              >
                <Globe className="w-4 h-4" />
                {language === 'sq' ? 'EN' : 'SQ'}
              </button>

              {user ? (
                <>
                  <div className={cn(transparent && '[&_button]:text-white/80 [&_button:hover]:bg-white/10')}>
                    <NotificationBell />
                  </div>
                  <div className="relative hidden md:block" ref={dropdownRef}>
                    <button
                      onClick={() => setShowDropdown((s) => !s)}
                      className={cn('flex items-center gap-1.5 p-1 pr-2 rounded-full transition-colors', transparent ? 'hover:bg-white/10' : 'hover:bg-secondary-100')}
                    >
                      <Avatar src={user.profilePhoto} firstName={user.firstName} lastName={user.lastName} size="sm" />
                      <ChevronDown className={cn('w-4 h-4', transparent ? 'text-white/70' : 'text-secondary-400')} />
                    </button>

                    <AnimatePresence>
                      {showDropdown && (
                        <motion.div
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 8 }}
                          className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-soft-lg border border-gray-100 py-2 overflow-hidden"
                        >
                          <div className="px-4 py-3 border-b border-gray-100">
                            <p className="text-sm font-bold">{user.firstName} {user.lastName}</p>
                            <p className="text-xs text-secondary-500 truncate">{user.email}</p>
                          </div>
                          {[...mainLinks.slice(1), { label: tx('Shto automjet', 'Add a car'), path: '/list-vehicle', icon: Plus }, ...accountLinks].map((item) => (
                            <Link key={item.path} to={item.path} className="flex items-center gap-3 px-4 py-2.5 text-sm text-secondary-700 hover:bg-secondary-50 transition-colors">
                              <item.icon className="w-4 h-4 text-secondary-400" />
                              {item.label}
                            </Link>
                          ))}
                          <div className="border-t border-gray-100 mt-1 pt-1">
                            <button onClick={handleLogout} className="flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors w-full">
                              <LogOut className="w-4 h-4" />
                              {tx('Dil', 'Log out')}
                            </button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </>
              ) : (
                <div className="hidden md:flex items-center gap-1">
                  <Link to="/login" state={{ from: location }} className={cn('btn-base px-4 py-2 text-sm', transparent ? 'text-white hover:bg-white/10' : 'text-secondary-700 hover:bg-secondary-100')}>
                    {tx('Kyçu', 'Log in')}
                  </Link>
                  <Link to="/register" className="btn-primary px-4 py-2 text-sm">{tx('Regjistrohu', 'Sign up')}</Link>
                </div>
              )}

              <button
                onClick={() => setIsOpen((o) => !o)}
                className={cn('lg:hidden p-2 rounded-xl transition-colors', transparent ? 'text-white hover:bg-white/10' : 'hover:bg-secondary-100')}
                aria-label="Menu"
              >
                {isOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="lg:hidden bg-white border-b border-gray-100 shadow-soft-md overflow-hidden"
          >
            <div className="px-4 py-4 space-y-1">
              {user && (
                <div className="flex items-center gap-3 px-3 pb-3 mb-2 border-b border-gray-100">
                  <Avatar src={user.profilePhoto} firstName={user.firstName} lastName={user.lastName} size="md" />
                  <div className="min-w-0">
                    <p className="text-sm font-bold">{user.firstName} {user.lastName}</p>
                    <p className="text-xs text-secondary-500 truncate">{user.email}</p>
                  </div>
                </div>
              )}
              {[...mainLinks, { label: tx('Jep makinën me qira', 'List your car'), path: '/list-vehicle', icon: Plus }, { label: tx('Shkarko aplikacionin', 'Download the app'), path: '/download', icon: Download }, ...(user ? accountLinks : [])].map((link) => (
                <Link key={link.path} to={link.path} className="flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-semibold text-secondary-700 hover:bg-secondary-50">
                  <link.icon className="w-4 h-4 text-secondary-400" />
                  {link.label}
                </Link>
              ))}
              {user ? (
                <button onClick={handleLogout} className="flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-semibold text-red-600 hover:bg-red-50 w-full">
                  <LogOut className="w-4 h-4" /> {tx('Dil', 'Log out')}
                </button>
              ) : (
                <div className="grid grid-cols-2 gap-2 pt-3 border-t border-gray-100">
                  <Link to="/login" state={{ from: location }} className="btn-outline text-sm">{tx('Kyçu', 'Log in')}</Link>
                  <Link to="/register" className="btn-primary text-sm">{tx('Regjistrohu', 'Sign up')}</Link>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
