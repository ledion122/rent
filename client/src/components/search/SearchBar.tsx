import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, CalendarDays, Search } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { addDays, cn, KOSOVO_CITIES, toISODate } from '@/lib/utils';

interface SearchBarProps {
  initial?: { location?: string; startDate?: string; endDate?: string };
  className?: string;
}

/** Where + when search used on the home page hero. Sends the user to /search with filters in the URL. */
export default function SearchBar({ initial, className }: SearchBarProps) {
  const { tx } = useLanguage();
  const navigate = useNavigate();
  const today = toISODate();
  const [location, setLocation] = useState(initial?.location || '');
  const [startDate, setStartDate] = useState(initial?.startDate || '');
  const [endDate, setEndDate] = useState(initial?.endDate || '');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (location) params.set('location', location);
    if (startDate && endDate && endDate > startDate) {
      params.set('startDate', startDate);
      params.set('endDate', endDate);
    }
    navigate(`/search${params.toString() ? `?${params}` : ''}`);
  };

  const onStart = (v: string) => {
    setStartDate(v);
    if (v && (!endDate || endDate <= v)) setEndDate(addDays(v, 3));
  };

  const field = 'flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-secondary-50 transition-colors';
  const label = 'block text-[11px] font-bold uppercase tracking-wide text-secondary-400';
  const input = 'w-full bg-transparent text-sm font-semibold text-secondary-900 focus:outline-none';

  return (
    <form onSubmit={submit} className={cn('bg-white rounded-2xl shadow-soft-lg p-2 grid gap-1 md:grid-cols-[1.3fr_1fr_1fr_auto] items-stretch', className)}>
      <label className={field}>
        <MapPin className="w-5 h-5 text-primary-600 flex-shrink-0" />
        <span className="flex-1 min-w-0">
          <span className={label}>{tx('Ku?', 'Where?')}</span>
          <input
            list="kosovo-cities"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder={tx('Qyteti ose aeroporti', 'City or airport')}
            className={cn(input, 'placeholder:text-secondary-400 placeholder:font-medium')}
          />
          <datalist id="kosovo-cities">
            {KOSOVO_CITIES.map((c) => <option key={c.name} value={c.name} />)}
          </datalist>
        </span>
      </label>
      <label className={cn(field, 'md:border-l border-gray-100')}>
        <CalendarDays className="w-5 h-5 text-primary-600 flex-shrink-0" />
        <span className="flex-1">
          <span className={label}>{tx('Marrja', 'Pick-up')}</span>
          <input type="date" min={today} value={startDate} onChange={(e) => onStart(e.target.value)} className={input} />
        </span>
      </label>
      <label className={cn(field, 'md:border-l border-gray-100')}>
        <CalendarDays className="w-5 h-5 text-primary-600 flex-shrink-0" />
        <span className="flex-1">
          <span className={label}>{tx('Kthimi', 'Return')}</span>
          <input type="date" min={startDate ? addDays(startDate, 1) : today} value={endDate} onChange={(e) => setEndDate(e.target.value)} className={input} />
        </span>
      </label>
      <button type="submit" className="btn-primary px-6 py-4 md:py-0 text-base rounded-xl">
        <Search className="w-5 h-5" />
        <span>{tx('Kërko', 'Search')}</span>
      </button>
    </form>
  );
}
