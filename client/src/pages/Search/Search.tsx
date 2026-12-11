import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search as SearchIcon, SlidersHorizontal, X, Map as MapIcon, LayoutGrid, Car, CalendarDays, MapPin } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { vehicleService } from '@/services/vehicleService';
import { addDays, calculateDays, cn, KOSOVO_CITIES, toISODate } from '@/lib/utils';
import { Button, EmptyState, Modal } from '@/components/ui';
import KosovoMap from '@/components/map/KosovoMap';
import VehicleCard, { VehicleCardSkeleton } from '@/components/vehicle/VehicleCard';
import { IVehicle } from '@/types';

const FILTER_KEYS = ['search', 'location', 'startDate', 'endDate', 'category', 'transmission', 'fuelType', 'minPrice', 'maxPrice', 'seats', 'sort'] as const;
type FilterKey = typeof FILTER_KEYS[number];
type Filters = Record<FilterKey, string>;

const CATEGORIES = ['economy', 'compact', 'mid-size', 'suv', 'luxury', 'van', 'truck'];

function useDebounced<T>(value: T, delay = 350) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const id = window.setTimeout(() => setV(value), delay);
    return () => window.clearTimeout(id);
  }, [value, delay]);
  return v;
}

export default function Search() {
  const { t, tx } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const [vehicles, setVehicles] = useState<IVehicle[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [view, setView] = useState<'grid' | 'map'>('grid');
  const [mobileFilters, setMobileFilters] = useState(false);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [reloadToken, setReloadToken] = useState(0);

  // Support old links (?q= / ?city=) as well as the current parameter names.
  const filters: Filters = useMemo(() => {
    const f = {} as Filters;
    FILTER_KEYS.forEach((k) => { f[k] = searchParams.get(k) || ''; });
    if (!f.search && searchParams.get('q')) f.search = searchParams.get('q') || '';
    if (!f.location && searchParams.get('city')) f.location = searchParams.get('city') || '';
    return f;
  }, [searchParams]);

  const [searchText, setSearchText] = useState(filters.search);
  const debouncedSearch = useDebounced(searchText);
  const [priceDraft, setPriceDraft] = useState({ min: filters.minPrice, max: filters.maxPrice });
  const debouncedPrice = useDebounced(priceDraft, 600);

  const setFilters = (patch: Partial<Filters>) => {
    const next = new URLSearchParams(searchParams);
    next.delete('q');
    next.delete('city');
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    setSearchParams(next, { replace: true });
  };

  useEffect(() => {
    if (debouncedSearch !== filters.search) setFilters({ search: debouncedSearch });
  }, [debouncedSearch]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (debouncedPrice.min !== filters.minPrice || debouncedPrice.max !== filters.maxPrice) {
      setFilters({ minPrice: debouncedPrice.min, maxPrice: debouncedPrice.max });
    }
  }, [debouncedPrice]); // eslint-disable-line react-hooks/exhaustive-deps

  const datesValid = !!filters.startDate && !!filters.endDate && filters.endDate > filters.startDate;
  const queryKey = searchParams.toString();

  const lastKey = useRef(queryKey);

  useEffect(() => {
    // New filters always start from page 1.
    if (lastKey.current !== queryKey) {
      lastKey.current = queryKey;
      if (page !== 1) {
        setPage(1);
        return;
      }
    }
    let alive = true;
    setLoading(true);
    setError(false);
    const params: Record<string, string | number> = { limit: 24, page };
    FILTER_KEYS.forEach((k) => { if (filters[k]) params[k] = filters[k]; });
    if (!datesValid) { delete params.startDate; delete params.endDate; }

    vehicleService
      .getAll(params)
      .then(({ data }) => {
        if (!alive) return;
        setVehicles((prev) => (page > 1 ? [...prev, ...(data.vehicles || [])] : data.vehicles || []));
        setTotal(data.total || 0);
        setPages(data.pages || 1);
      })
      .catch(() => alive && setError(true))
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [queryKey, page, reloadToken]); // eslint-disable-line react-hooks/exhaustive-deps

  const activeCount = (['category', 'transmission', 'fuelType', 'minPrice', 'maxPrice', 'seats'] as FilterKey[]).filter((k) => filters[k]).length;

  const clearAll = () => {
    setSearchText('');
    setPriceDraft({ min: '', max: '' });
    setSearchParams(new URLSearchParams(), { replace: true });
  };

  const linkSearch = datesValid ? `?startDate=${filters.startDate}&endDate=${filters.endDate}` : '';
  const today = toISODate();
  const days = datesValid ? calculateDays(filters.startDate, filters.endDate) : 0;

  const FilterPanel = (
    <div className="space-y-6">
      <div>
        <p className="label">{tx('Kategoria', 'Category')}</p>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <button key={c} onClick={() => setFilters({ category: filters.category === c ? '' : c })} className={filters.category === c ? 'chip-on' : 'chip-off'}>
              {t(`category.${c}` as never)}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="label">{tx('Çmimi për ditë (€)', 'Price per day (€)')}</p>
        <div className="flex items-center gap-2">
          <input type="number" min={0} inputMode="numeric" placeholder="Min" value={priceDraft.min} onChange={(e) => setPriceDraft((p) => ({ ...p, min: e.target.value }))} className="input-field" />
          <span className="text-secondary-300">–</span>
          <input type="number" min={0} inputMode="numeric" placeholder="Max" value={priceDraft.max} onChange={(e) => setPriceDraft((p) => ({ ...p, max: e.target.value }))} className="input-field" />
        </div>
      </div>

      <div>
        <p className="label">{tx('Transmisioni', 'Transmission')}</p>
        <div className="grid grid-cols-2 gap-2">
          {[['manual', tx('Manuale', 'Manual')], ['automatic', tx('Automatike', 'Automatic')]].map(([v, l]) => (
            <button key={v} onClick={() => setFilters({ transmission: filters.transmission === v ? '' : v })} className={cn('justify-center', filters.transmission === v ? 'chip-on' : 'chip-off')}>{l}</button>
          ))}
        </div>
      </div>

      <div>
        <p className="label">{tx('Karburanti', 'Fuel')}</p>
        <div className="grid grid-cols-2 gap-2">
          {[['petrol', tx('Benzinë', 'Petrol')], ['diesel', tx('Naftë', 'Diesel')], ['hybrid', tx('Hibride', 'Hybrid')], ['electric', tx('Elektrike', 'Electric')]].map(([v, l]) => (
            <button key={v} onClick={() => setFilters({ fuelType: filters.fuelType === v ? '' : v })} className={cn('justify-center', filters.fuelType === v ? 'chip-on' : 'chip-off')}>{l}</button>
          ))}
        </div>
      </div>

      <div>
        <p className="label">{tx('Ulëse (minimumi)', 'Seats (minimum)')}</p>
        <div className="flex flex-wrap gap-2">
          {[2, 4, 5, 7, 9].map((n) => (
            <button key={n} onClick={() => setFilters({ seats: filters.seats === String(n) ? '' : String(n) })} className={filters.seats === String(n) ? 'chip-on' : 'chip-off'}>{n}+</button>
          ))}
        </div>
      </div>

      {activeCount > 0 && (
        <button onClick={() => { setPriceDraft({ min: '', max: '' }); setFilters({ category: '', transmission: '', fuelType: '', minPrice: '', maxPrice: '', seats: '' }); }} className="text-sm font-semibold text-primary-600 hover:underline">
          {tx('Pastro filtrat', 'Clear filters')}
        </button>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-surface">
      {/* Search header */}
      <div className="bg-white border-b border-gray-100 sticky top-[calc(4rem+env(safe-area-inset-top))] z-30">
        <div className="container-page py-3 space-y-3">
          <div className="grid grid-cols-2 gap-2 md:grid-cols-[1.4fr_1fr_auto_auto] items-center">
            <div className="relative col-span-2 md:col-span-1 order-1">
              <SearchIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-secondary-400" />
              <input
                type="search"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder={tx('Marka, modeli ose qyteti…', 'Brand, model or city…')}
                className="input-field pl-10 bg-secondary-50 border-transparent"
              />
            </div>
            <div className="relative min-w-0 order-2">
              <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-secondary-400" />
              <select value={filters.location} onChange={(e) => setFilters({ location: e.target.value })} className="input-field pl-10 bg-secondary-50 border-transparent appearance-none cursor-pointer">
                <option value="">{tx('Të gjitha qytetet', 'All cities')}</option>
                {KOSOVO_CITIES.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
                {filters.location && !KOSOVO_CITIES.some((c) => c.name === filters.location) && <option value={filters.location}>{filters.location}</option>}
              </select>
            </div>
            <div className="flex items-center gap-1 bg-secondary-50 rounded-xl px-3 min-w-0 col-span-2 md:col-span-1 order-4 md:order-3">
              <CalendarDays className="w-4 h-4 text-secondary-400 flex-shrink-0" />
              <input type="date" aria-label={tx('Marrja', 'Pick-up')} min={today} value={filters.startDate} onChange={(e) => {
                const v = e.target.value;
                setFilters({ startDate: v, endDate: v && (!filters.endDate || filters.endDate <= v) ? addDays(v, 3) : filters.endDate });
              }} className="bg-transparent py-2.5 text-sm font-medium focus:outline-none flex-1 min-w-0 md:flex-none md:w-[8.5rem]" />
              <span className="text-secondary-300">→</span>
              <input type="date" aria-label={tx('Kthimi', 'Return')} min={filters.startDate ? addDays(filters.startDate, 1) : today} value={filters.endDate} onChange={(e) => setFilters({ endDate: e.target.value })} className="bg-transparent py-2.5 text-sm font-medium focus:outline-none flex-1 min-w-0 md:flex-none md:w-[8.5rem]" />
              {(filters.startDate || filters.endDate) && (
                <button onClick={() => setFilters({ startDate: '', endDate: '' })} aria-label={tx('Pastro datat', 'Clear dates')} className="p-1 text-secondary-400 hover:text-secondary-700"><X className="w-4 h-4" /></button>
              )}
            </div>
            <div className="flex items-center justify-end gap-2 order-3 md:order-4">
              <button onClick={() => setMobileFilters(true)} className="lg:hidden btn-outline px-3 py-2.5 relative">
                <SlidersHorizontal className="w-4 h-4" />
                <span className="hidden sm:inline">{tx('Filtrat', 'Filters')}</span>
                {activeCount > 0 && <span className="w-5 h-5 rounded-full bg-primary-600 text-white text-[10px] flex items-center justify-center">{activeCount}</span>}
              </button>
              <div className="flex bg-secondary-100 rounded-xl p-1">
                <button onClick={() => setView('grid')} aria-label="Grid" className={cn('p-2 rounded-lg', view === 'grid' ? 'bg-white shadow-soft' : 'text-secondary-500')}><LayoutGrid className="w-4 h-4" /></button>
                <button onClick={() => setView('map')} aria-label="Map" className={cn('p-2 rounded-lg', view === 'map' ? 'bg-white shadow-soft' : 'text-secondary-500')}><MapIcon className="w-4 h-4" /></button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="container-page py-6">
        <div className="flex gap-8">
          <aside className="hidden lg:block w-64 flex-shrink-0">
            <div className="sticky top-40 card p-5">
              <p className="font-bold mb-5 flex items-center gap-2"><SlidersHorizontal className="w-4 h-4" /> {tx('Filtrat', 'Filters')}</p>
              {FilterPanel}
            </div>
          </aside>

          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div>
                <h1 className="text-xl font-extrabold">
                  {loading && page === 1 ? tx('Duke kërkuar…', 'Searching…') : tx(`${total} makina`, `${total} cars`)}
                  {filters.location && <span className="text-secondary-500 font-semibold"> · {filters.location}</span>}
                </h1>
                {datesValid && (
                  <p className="text-sm text-accent-700 font-medium">
                    {tx(`Të lira për ${days} ditë të zgjedhura`, `Available for your ${days} selected days`)}
                  </p>
                )}
              </div>
              <select value={filters.sort} onChange={(e) => setFilters({ sort: e.target.value })} className="input-field w-auto py-2 cursor-pointer">
                <option value="">{tx('Më të rejat', 'Newest')}</option>
                <option value="price_asc">{tx('Çmimi: më i ulët', 'Price: low to high')}</option>
                <option value="price_desc">{tx('Çmimi: më i lartë', 'Price: high to low')}</option>
                <option value="rating">{tx('Më të vlerësuarat', 'Top rated')}</option>
                <option value="year">{tx('Viti: më të rejat', 'Year: newest')}</option>
              </select>
            </div>

            {view === 'map' && (
              <div className="rounded-2xl overflow-hidden shadow-soft-md mb-6 border border-gray-100">
                <KosovoMap vehicles={vehicles} height="55vh" linkSearch={linkSearch} />
              </div>
            )}

            {error ? (
              <EmptyState
                icon={<Car className="w-12 h-12" />}
                title={tx('Nuk mund të ngarkohen makinat', 'Could not load cars')}
                description={tx('Kontrolloni lidhjen dhe provoni përsëri.', 'Check your connection and try again.')}
                action={<Button variant="outline" onClick={() => setReloadToken((n) => n + 1)}>{tx('Provo përsëri', 'Retry')}</Button>}
              />
            ) : loading && page === 1 ? (
              <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {Array.from({ length: 6 }).map((_, i) => <VehicleCardSkeleton key={i} />)}
              </div>
            ) : vehicles.length === 0 ? (
              <EmptyState
                icon={<Car className="w-12 h-12" />}
                title={tx('Asnjë makinë nuk përputhet', 'No cars match')}
                description={datesValid
                  ? tx('Provoni data të tjera ose hiqni disa filtra.', 'Try other dates or remove some filters.')
                  : tx('Provoni të hiqni disa filtra.', 'Try removing some filters.')}
                action={<Button variant="outline" onClick={clearAll}>{tx('Pastro gjithçka', 'Clear all')}</Button>}
              />
            ) : (
              <>
                <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
                  {vehicles.map((v) => <VehicleCard key={v._id} vehicle={v} linkSearch={linkSearch} />)}
                </div>
                {page < pages && (
                  <div className="text-center mt-8">
                    <Button variant="outline" loading={loading} onClick={() => setPage((p) => p + 1)}>{tx('Shfaq më shumë', 'Show more')}</Button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      <Modal isOpen={mobileFilters} onClose={() => setMobileFilters(false)} title={tx('Filtrat', 'Filters')}>
        {FilterPanel}
        <Button className="w-full mt-6" onClick={() => setMobileFilters(false)}>
          {tx(`Shfaq ${total} makina`, `Show ${total} cars`)}
        </Button>
      </Modal>
    </div>
  );
}
