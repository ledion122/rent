import { lazy, Suspense, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight, ShieldCheck, CalendarCheck, Wallet, Search, KeyRound, Car, Star, ChevronRight,
  Banknote, Bell, ClipboardCheck, MapPin, Download, Monitor, Smartphone,
} from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { vehicleService } from '@/services/vehicleService';
import { formatPrice, KOSOVO_CITIES } from '@/lib/utils';
import SearchBar from '@/components/search/SearchBar';
import VehicleCard, { VehicleCardSkeleton } from '@/components/vehicle/VehicleCard';
import { IVehicle } from '@/types';
import { FaqList, useFaqs } from '@/components/faq/Faq';

// The map (Leaflet) is heavy, so it is downloaded only when the home page needs it.
const KosovoMap = lazy(() => import('@/components/map/KosovoMap'));

const categories = [
  { key: 'economy', img: 'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?w=500&q=60' },
  { key: 'compact', img: 'https://images.unsplash.com/photo-1541899481282-d53bffe3c35d?w=500&q=60' },
  { key: 'suv', img: 'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?w=500&q=60' },
  { key: 'luxury', img: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=500&q=60' },
  { key: 'van', img: 'https://images.unsplash.com/photo-1559416523-140ddc3d238c?w=500&q=60' },
  { key: 'mid-size', img: 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=500&q=60' },
];

const reveal = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-80px' },
  transition: { duration: 0.5 },
};

export default function Home() {
  const { t, tx } = useLanguage();
  const [vehicles, setVehicles] = useState<IVehicle[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [audience, setAudience] = useState<'renter' | 'owner'>('renter');
  const faqs = useFaqs();

  useEffect(() => {
    vehicleService
      .getAll({ limit: 8, sort: 'rating' })
      .then(({ data }) => {
        setVehicles(data.vehicles || []);
        setTotal(data.total || 0);
      })
      .catch(() => setVehicles([]))
      .finally(() => setLoading(false));
  }, []);

  const renterSteps = [
    { icon: Search, title: tx('Kërko', 'Search'), desc: tx('Zgjidh qytetin dhe datat. Shfaqen vetëm makinat e lira për ato ditë.', 'Pick a city and dates. Only cars free on those days are shown.') },
    { icon: CalendarCheck, title: tx('Dërgo kërkesën', 'Request'), desc: tx('Shiko çmimin final me zbritje dhe dërgo kërkesën. Pa pagesë paraprake.', 'See the final price with discounts and send a request. No prepayment.') },
    { icon: KeyRound, title: tx('Merr çelësat', 'Get the keys'), desc: tx('Pronari pranon, ju njofton dhe ju takon në vendin e marrjes.', 'The owner accepts, notifies you and meets you at pickup.') },
  ];
  const ownerSteps = [
    { icon: ClipboardCheck, title: tx('Listo makinën', 'List your car'), desc: tx('6 hapa të thjeshtë: foto, çmim, vendndodhje. Del online menjëherë.', '6 simple steps: photos, price, location. Goes live instantly.') },
    { icon: Bell, title: tx('Prano kërkesat', 'Accept requests'), desc: tx('Merr njoftim për çdo kërkesë. Ti vendos kë pranon.', 'Get notified for every request. You decide who to accept.') },
    { icon: Banknote, title: tx('Fito para', 'Earn money'), desc: tx('Pagesa me kartë online ose cash në dorëzim. Ndiq fitimet në panel.', 'Card payments online or cash at handover. Track earnings in your panel.') },
  ];
  const steps = audience === 'renter' ? renterSteps : ownerSteps;

  return (
    <div>
      {/* Hero */}
      <section className="relative bg-hero overflow-hidden">
        <img
          src="https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=1920&q=70"
          alt=""
          className="absolute inset-0 w-full h-full object-cover opacity-20 mix-blend-luminosity"
        />
        <div className="relative container-page pt-32 pb-20 md:pt-40 md:pb-28">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="max-w-3xl">
            <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-white/15 text-white/80 text-sm font-medium mb-6">
              <MapPin className="w-4 h-4" /> {tx('Në të gjithë Kosovën', 'All across Kosovo')}
            </span>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-white leading-[1.05] tracking-tight text-balance">
              {tx('Merr makinë me qira nga njerëz dhe kompani të besueshme', 'Rent a car from trusted locals and companies')}
            </h1>
            <p className="text-lg text-white/70 mt-5 max-w-xl">
              {tx('Krahaso çmimet, shiko disponueshmërinë në kohë reale dhe rezervo në pak minuta.', 'Compare prices, see live availability and book in minutes.')}
            </p>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.15 }} className="mt-10 max-w-5xl">
            <SearchBar />
            <div className="flex flex-wrap gap-2 mt-4">
              {KOSOVO_CITIES.slice(0, 7).map((city) => (
                <Link
                  key={city.name}
                  to={`/search?location=${encodeURIComponent(city.name)}`}
                  className="px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-white/70 text-xs font-medium hover:bg-white/15 hover:text-white transition-all"
                >
                  {city.name}
                </Link>
              ))}
            </div>
          </motion.div>

          <div className="mt-10 sm:mt-14 grid grid-cols-3 max-w-xl gap-4 sm:gap-6 text-white">
            {[
              { value: total > 0 ? `${total}+` : '—', label: tx('makina aktive', 'active cars') },
              { value: '7', label: tx('qytete', 'cities') },
              { value: '0€', label: tx('tarifë rezervimi', 'booking fee') },
            ].map((s) => (
              <div key={s.label}>
                <p className="text-2xl sm:text-3xl font-extrabold">{s.value}</p>
                <p className="text-sm text-white/60">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trust strip */}
      <section className="bg-white border-b border-gray-100">
        <div className="container-page py-6 grid sm:grid-cols-3 gap-4">
          {[
            { icon: ShieldCheck, title: tx('Vlerësime të vërteta', 'Genuine reviews'), desc: tx('Vetëm klientët që e kanë marrë makinën mund ta vlerësojnë', 'Only renters who drove the car can review it') },
            { icon: Wallet, title: tx('Çmim i qartë', 'Clear pricing'), desc: tx('Totali final para se të rezervoni, pa surpriza', 'Final total before you book, no surprises') },
            { icon: CalendarCheck, title: tx('Anulim falas', 'Free cancellation'), desc: tx('Anuloni pa kosto para marrjes së makinës', 'Cancel at no cost before pickup') },
          ].map((item) => (
            <div key={item.title} className="flex items-center gap-3">
              <span className="w-11 h-11 rounded-xl bg-primary-50 text-primary-600 flex items-center justify-center flex-shrink-0"><item.icon className="w-5 h-5" /></span>
              <div>
                <p className="font-bold text-sm">{item.title}</p>
                <p className="text-xs text-secondary-500">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Featured */}
      <section className="py-20">
        <div className="container-page">
          <motion.div className="flex items-end justify-between gap-4 mb-10" {...reveal}>
            <div>
              <h2 className="section-title">{tx('Makinat më të vlerësuara', 'Top rated cars')}</h2>
              <p className="section-subtitle">{tx('Të zgjedhura nga klientët tanë', 'Loved by our renters')}</p>
            </div>
            <Link to="/search" className="hidden sm:inline-flex btn-ghost text-primary-700">
              {tx('Shiko të gjitha', 'View all')} <ChevronRight className="w-4 h-4" />
            </Link>
          </motion.div>

          {loading ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {Array.from({ length: 4 }).map((_, i) => <VehicleCardSkeleton key={i} />)}
            </div>
          ) : vehicles.length === 0 ? (
            <div className="card p-12 text-center">
              <Car className="w-12 h-12 mx-auto text-secondary-300 mb-4" />
              <p className="font-semibold">{tx('Ende nuk ka makina të listuara', 'No cars listed yet')}</p>
              <p className="text-sm text-secondary-500 mt-1">{tx('Bëhu i pari që liston makinën!', 'Be the first to list your car!')}</p>
              <Link to="/list-vehicle" className="btn-primary mt-5">{tx('Listo makinën', 'List your car')}</Link>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {vehicles.map((v) => <VehicleCard key={v._id} vehicle={v} />)}
            </div>
          )}
          <Link to="/search" className="sm:hidden btn-outline w-full mt-6">{tx('Shiko të gjitha', 'View all')}</Link>
        </div>
      </section>

      {/* Categories */}
      <section className="pb-20">
        <div className="container-page">
          <motion.h2 className="section-title mb-8" {...reveal}>{tx('Çfarë makine të duhet?', 'What kind of car do you need?')}</motion.h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {categories.map((cat) => (
              <Link key={cat.key} to={`/search?category=${cat.key}`} className="group relative aspect-[4/5] rounded-2xl overflow-hidden">
                <img src={cat.img} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                <div className="absolute inset-0 bg-gradient-to-t from-secondary-950/80 via-secondary-950/10 to-transparent" />
                <span className="absolute bottom-4 left-4 right-4 text-white font-bold flex items-center justify-between">
                  {t(`category.${cat.key}` as never)}
                  <ArrowRight className="w-4 h-4 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-20 bg-white" id="how">
        <div className="container-page">
          <motion.div className="text-center mb-10" {...reveal}>
            <h2 className="section-title">{tx('Si funksionon', 'How it works')}</h2>
            <div className="inline-flex mt-6 p-1 bg-secondary-100 rounded-xl">
              {(['renter', 'owner'] as const).map((a) => (
                <button
                  key={a}
                  onClick={() => setAudience(a)}
                  className={`px-5 py-2 rounded-lg text-sm font-bold transition-all ${audience === a ? 'bg-white shadow-soft text-secondary-900' : 'text-secondary-500'}`}
                >
                  {a === 'renter' ? tx('Dua të marr me qira', 'I want to rent') : tx('Dua të jap me qira', 'I want to host')}
                </button>
              ))}
            </div>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-6">
            {steps.map((s, i) => (
              <motion.div key={s.title + audience} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }} className="relative p-7 rounded-2xl bg-surface border border-gray-100">
                <span className="absolute top-6 right-6 text-5xl font-black text-secondary-200/70">{i + 1}</span>
                <span className="w-12 h-12 rounded-xl bg-primary-600 text-white flex items-center justify-center mb-5 shadow-sm shadow-primary-600/30"><s.icon className="w-6 h-6" /></span>
                <h3 className="text-lg font-bold">{s.title}</h3>
                <p className="text-secondary-500 mt-2 text-sm leading-relaxed">{s.desc}</p>
              </motion.div>
            ))}
          </div>

          <div className="text-center mt-10">
            {audience === 'renter' ? (
              <Link to="/search" className="btn-primary">{tx('Gjej makinë tani', 'Find a car now')} <ArrowRight className="w-4 h-4" /></Link>
            ) : (
              <Link to="/list-vehicle" className="btn-primary">{tx('Listo makinën falas', 'List your car for free')} <ArrowRight className="w-4 h-4" /></Link>
            )}
          </div>
        </div>
      </section>

      {/* Map */}
      <section className="py-20">
        <div className="container-page">
          <motion.div className="mb-8" {...reveal}>
            <h2 className="section-title">{tx('Makina pranë teje', 'Cars near you')}</h2>
            <p className="section-subtitle">{tx('Kliko një çmim në hartë për ta parë makinën.', 'Click a price on the map to see the car.')}</p>
          </motion.div>
          <div className="rounded-3xl overflow-hidden shadow-soft-lg border border-gray-100">
            <Suspense fallback={<div className="skeleton h-[clamp(320px,55vh,520px)] rounded-none" />}>
              <KosovoMap height="clamp(320px, 55vh, 520px)" />
            </Suspense>
          </div>
        </div>
      </section>

      {/* App download */}
      <section className="pb-20">
        <div className="container-page">
          <motion.div {...reveal} className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary-600 to-primary-800 text-white p-7 sm:p-10 md:p-12 flex flex-col md:flex-row md:items-center justify-between gap-8">
            <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-white/10" aria-hidden="true" />
            <div className="relative max-w-xl">
              <h2 className="text-2xl sm:text-3xl font-extrabold">{tx('Shkarko aplikacionin Rrugo', 'Get the Rrugo app')}</h2>
              <p className="text-white/75 mt-2">{tx('Për kompjuter dhe telefon. Rezervo më shpejt dhe merr njoftime për çdo kërkesë.', 'For computer and phone. Book faster and get notified about every request.')}</p>
              <div className="flex items-center gap-4 mt-4 text-sm text-white/70">
                <span className="flex items-center gap-1.5"><Monitor className="w-4 h-4" /> Windows</span>
                <span className="flex items-center gap-1.5"><Smartphone className="w-4 h-4" /> Android · iPhone</span>
              </div>
            </div>
            <Link to="/download" className="relative btn-base px-6 py-3.5 bg-white text-primary-700 hover:bg-primary-50 self-start md:self-auto">
              <Download className="w-5 h-5" /> {tx('Shkarko falas', 'Download free')}
            </Link>
          </motion.div>
        </div>
      </section>

      {/* FAQ */}
      <section className="pb-20">
        <div className="container-page grid lg:grid-cols-[minmax(0,380px)_1fr] gap-8 lg:gap-14">
          <motion.div {...reveal}>
            <h2 className="section-title">{tx('Pyetje të shpeshta', 'Frequently asked questions')}</h2>
            <p className="section-subtitle">{tx('Gjithçka që duhet të dish para rezervimit të parë.', 'Everything to know before your first booking.')}</p>
            <Link to="/help" className="btn-outline mt-6">{tx('Qendra e ndihmës', 'Help centre')} <ArrowRight className="w-4 h-4" /></Link>
          </motion.div>
          <FaqList items={faqs.slice(0, 5)} />
        </div>
      </section>

      {/* Owner CTA */}
      <section className="pb-24">
        <div className="container-page">
          <motion.div {...reveal} className="relative overflow-hidden rounded-3xl bg-secondary-900 text-white grid lg:grid-cols-2">
            <div className="p-7 sm:p-10 md:p-14">
              <span className="badge bg-accent-500/15 text-accent-300 ring-0">{tx('Për pronarët', 'For owners')}</span>
              <h2 className="text-3xl md:text-4xl font-extrabold mt-4 leading-tight">{tx('Makina jote fiton edhe kur s\'e përdor', 'Your car earns even when you are not driving it')}</h2>
              <p className="text-white/60 mt-4 max-w-md">{tx('Ti vendos çmimin, datat dhe kë pranon. Ne sjellim klientët.', 'You set the price, the dates and who to accept. We bring the renters.')}</p>
              <div className="mt-8 flex flex-wrap items-center gap-6">
                <div>
                  <p className="text-xs text-white/50 uppercase font-bold tracking-wide">{tx('Shembull', 'Example')}</p>
                  <p className="text-2xl font-extrabold">{formatPrice(35 * 10)}<span className="text-sm text-white/50 font-medium"> / {tx('muaj', 'month')}</span></p>
                  <p className="text-xs text-white/50">{tx('10 ditë × 35€', '10 days × €35')}</p>
                </div>
                <Link to="/list-vehicle" className="btn-success">{tx('Fillo tani', 'Get started')} <ArrowRight className="w-4 h-4" /></Link>
              </div>
            </div>
            <div className="relative min-h-[260px]">
              <img src="https://images.unsplash.com/photo-1580273916550-e323be2ae537?w=1200&q=70" alt="" className="absolute inset-0 w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-r from-secondary-900 via-secondary-900/20 to-transparent" />
              <div className="absolute bottom-6 right-6 glass rounded-2xl p-4 text-secondary-900 max-w-[240px]">
                <p className="text-xs font-bold text-secondary-500 flex items-center gap-1"><Bell className="w-3.5 h-3.5" /> {tx('Kërkesë e re', 'New request')}</p>
                <p className="text-sm font-bold mt-1">Golf 7 · 3 {tx('ditë', 'days')}</p>
                <p className="text-xs text-secondary-500 flex items-center gap-1 mt-1"><Star className="w-3 h-3 fill-amber-400 text-amber-400" /> {formatPrice(105)}</p>
              </div>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
