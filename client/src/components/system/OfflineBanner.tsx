import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

/** Thin banner shown while the device has no internet connection. */
export default function OfflineBanner() {
  const { tx } = useLanguage();
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine));

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  if (online) return null;
  return (
    <div role="status" className="fixed top-0 inset-x-0 z-[70] bg-amber-500 text-amber-950 text-sm font-semibold pt-safe">
      <p className="flex items-center justify-center gap-2 py-1.5 px-4">
        <WifiOff className="w-4 h-4" /> {tx('Jeni pa internet. Disa veçori nuk funksionojnë.', 'You are offline. Some features will not work.')}
      </p>
    </div>
  );
}
