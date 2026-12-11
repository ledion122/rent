import { Suspense, useEffect, useState } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Users, Car, Building2, BarChart3, LogOut, ChevronLeft, Menu, X, ArrowLeft } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { LogoMark } from '@/components/brand/Logo';
import { PageLoader } from '@/components/system/PageLoader';
import { Avatar } from '@/components/ui';
import { cn } from '@/lib/utils';

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const { t, tx } = useLanguage();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => setMobileOpen(false), [location.pathname]);

  const navItems = [
    { label: t('admin.title'), path: '/admin', icon: LayoutDashboard },
    { label: t('admin.users'), path: '/admin/users', icon: Users },
    { label: t('admin.vehicles'), path: '/admin/vehicles', icon: Car },
    { label: t('admin.businesses'), path: '/admin/businesses', icon: Building2 },
    { label: t('admin.analytics'), path: '/admin/analytics', icon: BarChart3 },
  ];

  const sidebar = (compact: boolean) => (
    <>
      <div className="h-16 px-4 flex items-center justify-between border-b border-secondary-800 pt-safe box-content">
        <Link to="/" className={cn('flex items-center gap-2 font-bold text-lg', compact && 'mx-auto')}>
          <LogoMark className="w-8 h-8" />
          {!compact && <span>Rrugo <span className="text-primary-400">Admin</span></span>}
        </Link>
        <button
          onClick={() => setCollapsed(!collapsed)}
          className={cn('hidden lg:block p-1.5 rounded-lg hover:bg-secondary-800 transition-colors', compact && 'absolute -right-3 top-5 bg-secondary-800')}
          aria-label="Collapse"
        >
          <ChevronLeft className={cn('w-4 h-4 transition-transform', collapsed && 'rotate-180')} />
        </button>
        <button onClick={() => setMobileOpen(false)} className="lg:hidden p-1.5 rounded-lg hover:bg-secondary-800" aria-label="Close">
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              title={compact ? item.label : undefined}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all',
                compact && 'justify-center',
                isActive ? 'bg-primary-600 text-white' : 'text-secondary-400 hover:bg-secondary-800 hover:text-white'
              )}
            >
              <item.icon className="w-5 h-5 flex-shrink-0" />
              {!compact && item.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-secondary-800 space-y-1 pb-safe">
        <Link to="/" className={cn('flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-secondary-400 hover:bg-secondary-800 hover:text-white', compact && 'justify-center')}>
          <ArrowLeft className="w-5 h-5 flex-shrink-0" />
          {!compact && tx('Kthehu te faqja', 'Back to site')}
        </Link>
        <button
          onClick={logout}
          className={cn('flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-secondary-400 hover:bg-secondary-800 hover:text-red-400 transition-all w-full', compact && 'justify-center')}
        >
          <LogOut className="w-5 h-5 flex-shrink-0" />
          {!compact && tx('Dil', 'Log out')}
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen min-h-[100dvh] bg-secondary-50 flex">
      {/* Desktop sidebar */}
      <aside className={cn('hidden lg:flex sticky top-0 h-screen bg-secondary-900 text-white flex-col transition-all duration-300 relative', collapsed ? 'w-20' : 'w-64')}>
        {sidebar(collapsed)}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && <div className="lg:hidden fixed inset-0 z-50 bg-secondary-950/50 backdrop-blur-sm animate-fade-in" onClick={() => setMobileOpen(false)} />}
      <aside className={cn('lg:hidden fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] bg-secondary-900 text-white flex flex-col transition-transform duration-300', mobileOpen ? 'translate-x-0' : '-translate-x-full')}>
        {sidebar(false)}
      </aside>

      <div className="flex-1 min-w-0">
        <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-gray-200 px-4 sm:px-6 pt-safe">
          <div className="h-16 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <button onClick={() => setMobileOpen(true)} className="lg:hidden p-2 -ml-2 rounded-xl hover:bg-secondary-100" aria-label="Menu">
                <Menu className="w-5 h-5" />
              </button>
              <h1 className="text-lg font-semibold text-secondary-900 truncate">
                {navItems.find((i) => i.path === location.pathname)?.label || t('admin.title')}
              </h1>
            </div>
            <div className="flex items-center gap-3">
              <span className="hidden sm:block text-sm text-secondary-500">{user?.firstName} {user?.lastName}</span>
              <Avatar src={user?.profilePhoto} firstName={user?.firstName} lastName={user?.lastName} size="sm" />
            </div>
          </div>
        </header>
        <div className="p-4 sm:p-6">
          <Suspense fallback={<PageLoader />}>
            <Outlet />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
