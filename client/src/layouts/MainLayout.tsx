import { Suspense, useEffect } from 'react';
import { Outlet, useLocation, Link } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import Navbar from './Navbar';
import Footer from './Footer';
import MobileTabBar from './MobileTabBar';
import { PageLoader } from '@/components/system/PageLoader';
import { useLanguage } from '@/contexts/LanguageContext';
import { cn } from '@/lib/utils';
import { usePageTitle } from '@/hooks/usePageTitle';

export default function MainLayout() {
  const location = useLocation();
  const { tx } = useLanguage();
  const isHome = location.pathname === '/';
  const onVehiclePage = location.pathname.startsWith('/vehicles/') && !location.pathname.endsWith('/edit');
  const hideAssistant = location.pathname.startsWith('/ai-assistant') || onVehiclePage;

  const titles: Record<string, string> = {
    '/search': tx('Gjej makinë', 'Find a car'),
    '/dashboard': tx('Rezervimet e mia', 'My trips'),
    '/owner-dashboard': tx('Paneli i pronarit', 'Host panel'),
    '/profile': tx('Profili', 'Profile'),
    '/settings': tx('Cilësimet', 'Settings'),
    '/payments': tx('Pagesat', 'Payments'),
    '/list-vehicle': tx('Listo makinën', 'List your car'),
    '/ai-assistant': tx('Asistenti', 'Assistant'),
    '/help': tx('Ndihmë', 'Help'),
    '/download': tx('Shkarko aplikacionin', 'Download the app'),
    '/terms': tx('Kushtet e përdorimit', 'Terms of service'),
    '/privacy': tx('Politika e privatësisë', 'Privacy policy'),
  };
  usePageTitle(titles[location.pathname]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  return (
    <div className="min-h-screen min-h-[100dvh] flex flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[80] btn-primary">
        {tx('Kalo te përmbajtja', 'Skip to content')}
      </a>
      <Navbar />
      <main id="main" className={cn('flex-1', !isHome && 'pt-safe-nav')}>
        <Suspense fallback={<PageLoader />}>
          <Outlet />
        </Suspense>
      </main>
      {!location.pathname.startsWith('/ai-assistant') && <Footer />}

      {!onVehiclePage && <MobileTabBar />}

      {!hideAssistant && (
        <Link
          to="/ai-assistant"
          aria-label={tx('Asistenti', 'Assistant')}
          className="fixed right-4 sm:right-5 bottom-[calc(5rem+env(safe-area-inset-bottom))] lg:bottom-5 z-40 p-3.5 bg-secondary-900 text-white rounded-2xl shadow-soft-lg hover:bg-primary-600 hover:-translate-y-0.5 transition-all"
        >
          <MessageCircle className="w-6 h-6" />
        </Link>
      )}
    </div>
  );
}
