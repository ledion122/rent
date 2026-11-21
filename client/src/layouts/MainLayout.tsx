import { useEffect } from 'react';
import { Outlet, useLocation, Link } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import Navbar from './Navbar';
import Footer from './Footer';
import { useLanguage } from '@/contexts/LanguageContext';

export default function MainLayout() {
  const location = useLocation();
  const { tx } = useLanguage();
  const isHome = location.pathname === '/';
  const hideAssistant = location.pathname.startsWith('/ai-assistant') || location.pathname.startsWith('/vehicles/');

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className={`flex-1 ${isHome ? '' : 'pt-16'}`}>
        <Outlet />
      </main>
      <Footer />

      {!hideAssistant && (
        <Link
          to="/ai-assistant"
          aria-label={tx('Asistenti', 'Assistant')}
          className="fixed bottom-5 right-5 z-40 p-3.5 bg-secondary-900 text-white rounded-2xl shadow-soft-lg hover:bg-primary-600 hover:-translate-y-0.5 transition-all"
        >
          <MessageCircle className="w-6 h-6" />
        </Link>
      )}
    </div>
  );
}
