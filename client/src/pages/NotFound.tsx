import { Link } from 'react-router-dom';
import { Car } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

export default function NotFound() {
  const { tx } = useLanguage();
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center text-center px-4">
      <div className="w-16 h-16 rounded-2xl bg-primary-50 flex items-center justify-center mb-6">
        <Car className="w-8 h-8 text-primary-600" />
      </div>
      <h1 className="text-3xl font-extrabold">{tx('Faqja nuk u gjet', 'Page not found')}</h1>
      <p className="text-secondary-500 mt-2 max-w-sm">
        {tx('Kjo rrugë nuk të çon askund. Kthehu dhe gjej makinën që të duhet.', "This road leads nowhere. Head back and find the car you need.")}
      </p>
      <div className="flex gap-3 mt-6">
        <Link to="/" className="btn-outline">{tx('Ballina', 'Home')}</Link>
        <Link to="/search" className="btn-primary">{tx('Gjej makinë', 'Find a car')}</Link>
      </div>
    </div>
  );
}
