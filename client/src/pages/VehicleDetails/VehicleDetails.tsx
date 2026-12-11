import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  MapPin, Star, Users, Fuel, Calendar, Shield, ChevronLeft, ChevronRight, Check, Share2, DoorOpen,
  Settings2, Gauge, BadgeCheck, CalendarX, Info, Banknote, CreditCard, Pencil, CheckCircle2,
} from 'lucide-react';
import { MapContainer, TileLayer, Marker } from 'react-leaflet';
import toast from 'react-hot-toast';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { vehicleService } from '@/services/vehicleService';
import { bookingService } from '@/services/bookingService';
import { reviewService } from '@/services/reviewService';
import {
  addDays, calculatePrice, cn, FALLBACK_CAR_IMAGE, findOverlap, formatDate, formatDateRange, formatPrice,
  getErrorMessage, INSURANCE_PER_DAY, toISODate,
} from '@/lib/utils';
import { Avatar, Button, LoadingSpinner, StarRating, EmptyState } from '@/components/ui';
import { fuelLabel, transmissionLabel, featureLabel } from '@/components/vehicle/labels';
import { IReview, IVehicle } from '@/types';
import '@/components/map/KosovoMap'; // ensures Leaflet marker icons are configured

interface BlockedRange { startDate: string; endDate: string; status: string }

export default function VehicleDetails() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { t, tx } = useLanguage();
  const { user } = useAuth();

  const [vehicle, setVehicle] = useState<IVehicle | null>(null);
  const [reviews, setReviews] = useState<IReview[]>([]);
  const [blocked, setBlocked] = useState<BlockedRange[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [imageIndex, setImageIndex] = useState(0);

  const [insurance, setInsurance] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card'>('cash');
  const [message, setMessage] = useState('');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState<{ start: string; end: string; total: number } | null>(null);
  const widgetRef = useRef<HTMLDivElement>(null);

  const startDate = searchParams.get('startDate') || '';
  const endDate = searchParams.get('endDate') || '';
  const today = toISODate();

  const setDates = (start: string, end: string) => {
    const next = new URLSearchParams(searchParams);
    start ? next.set('startDate', start) : next.delete('startDate');
    end ? next.set('endDate', end) : next.delete('endDate');
    setSearchParams(next, { replace: true });
  };

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setNotFound(false);
    Promise.all([
      vehicleService.getById(id),
      reviewService.getVehicleReviews(id).catch(() => ({ data: { reviews: [] } })),
      bookingService.getVehicleBookings(id).catch(() => ({ data: { bookings: [] } })),
    ])
      .then(([v, r, b]) => {
        if (!alive) return;
        setVehicle(v.data.vehicle);
        setReviews(r.data.reviews || []);
        setBlocked(b.data.bookings || []);
        setImageIndex(0);
      })
      .catch(() => alive && setNotFound(true))
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [id]);

  useEffect(() => {
    if (user?.phone) setPhone(user.phone);
  }, [user?.phone]);

  const price = useMemo(
    () => (vehicle ? calculatePrice(vehicle, startDate, endDate, insurance) : null),
    [vehicle, startDate, endDate, insurance]
  );

  if (loading) return <div className="min-h-[70vh] flex items-center justify-center"><LoadingSpinner size="lg" /></div>;
  if (notFound || !vehicle) {
    return (
      <EmptyState
        className="min-h-[60vh]"
        title={tx('Automjeti nuk u gjet', 'Car not found')}
        description={tx('Mund të jetë hequr nga pronari.', 'It may have been removed by the owner.')}
        action={<Link to="/search" className="btn-primary">{tx('Shiko makina të tjera', 'Browse other cars')}</Link>}
      />
    );
  }

  const images = vehicle.images?.length ? vehicle.images : [FALLBACK_CAR_IMAGE];
  const isOwner = !!user && vehicle.owner?._id === user._id;
  const bookable = vehicle.status === 'approved' && vehicle.availability;

  let dateError = '';
  if (startDate && startDate < today) dateError = tx('Data e marrjes nuk mund të jetë në të kaluarën.', 'Pick-up date cannot be in the past.');
  else if (startDate && endDate && endDate <= startDate) dateError = tx('Kthimi duhet të jetë të paktën një ditë pas marrjes.', 'Return must be at least one day after pick-up.');
  else if (startDate && endDate) {
    const clash = findOverlap(startDate, endDate, blocked);
    if (clash) dateError = tx(`E zënë ${formatDateRange(clash.startDate, clash.endDate)}. Zgjidhni data të tjera.`, `Booked ${formatDateRange(clash.startDate, clash.endDate)}. Choose other dates.`);
  }

  const ready = !!startDate && !!endDate && !dateError && (price?.days || 0) > 0;

  const handleShare = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: vehicle.title, url });
      else {
        await navigator.clipboard.writeText(url);
        toast.success(tx('Linku u kopjua', 'Link copied'));
      }
    } catch { /* user cancelled */ }
  };

  const handleBook = async () => {
    if (!user) {
      navigate('/login', { state: { from: { pathname: location.pathname, search: location.search } } });
      return;
    }
    if (!ready || !price) return;
    setSubmitting(true);
    try {
      await bookingService.create({
        vehicle: vehicle._id,
        startDate,
        endDate,
        insurance,
        paymentMethod,
        message: message.trim() || undefined,
        driverInfo: phone ? { phone } : undefined,
      });
      setCreated({ start: startDate, end: endDate, total: price.total });
      toast.success(tx('Kërkesa u dërgua te pronari', 'Request sent to the owner'));
    } catch (err) {
      toast.error(getErrorMessage(err));
      // Refresh availability in case someone else booked these dates.
      bookingService.getVehicleBookings(vehicle._id).then((b) => setBlocked(b.data.bookings || [])).catch(() => {});
    } finally {
      setSubmitting(false);
    }
  };

  const specs = [
    { icon: Settings2, label: tx('Transmisioni', 'Transmission'), value: transmissionLabel(vehicle.transmission, tx) },
    { icon: Fuel, label: tx('Karburanti', 'Fuel'), value: fuelLabel(vehicle.fuelType, tx) },
    { icon: Users, label: tx('Ulëse', 'Seats'), value: vehicle.seats },
    { icon: DoorOpen, label: tx('Dyer', 'Doors'), value: vehicle.doors },
    { icon: Calendar, label: tx('Viti', 'Year'), value: vehicle.year },
    ...(vehicle.mileage ? [{ icon: Gauge, label: tx('Kilometrazha', 'Mileage'), value: `${vehicle.mileage.toLocaleString('de-DE')} km` }] : []),
  ];

  return (
    <div className="bg-white pb-28 lg:pb-12">
      <div className="container-page pt-6">
        <div className="flex items-center justify-between mb-4">
          <button onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/search'))} className="btn-ghost px-2 -ml-2">
            <ChevronLeft className="w-4 h-4" /> {tx('Kthehu', 'Back')}
          </button>
          <button onClick={handleShare} className="btn-ghost px-3"><Share2 className="w-4 h-4" /> {tx('Ndaj', 'Share')}</button>
        </div>

        {/* Gallery */}
        <div className="grid lg:grid-cols-4 lg:grid-rows-2 gap-3 lg:h-[460px]">
          <div className={cn('relative lg:row-span-2 aspect-[16/10] lg:aspect-auto rounded-2xl overflow-hidden bg-secondary-100', images.length > 1 ? 'lg:col-span-3' : 'lg:col-span-4')}>
            <img src={images[imageIndex]} alt={vehicle.title} className="w-full h-full object-cover" onError={(e) => { (e.currentTarget as HTMLImageElement).src = FALLBACK_CAR_IMAGE; }} />
            {images.length > 1 && (
              <>
                <button onClick={() => setImageIndex((p) => (p - 1 + images.length) % images.length)} aria-label="Prev" className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 shadow flex items-center justify-center hover:bg-white"><ChevronLeft className="w-5 h-5" /></button>
                <button onClick={() => setImageIndex((p) => (p + 1) % images.length)} aria-label="Next" className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 shadow flex items-center justify-center hover:bg-white"><ChevronRight className="w-5 h-5" /></button>
                <span className="absolute bottom-3 right-3 badge bg-secondary-900/70 text-white">{imageIndex + 1} / {images.length}</span>
              </>
            )}
          </div>
          {images.length > 1 && (
            <div className="flex lg:contents gap-3 overflow-x-auto scrollbar-hide">
              {images
                .map((img, i) => ({ img, i }))
                .filter(({ i }) => i !== imageIndex)
                .slice(0, 2)
                .map(({ img, i }) => (
                  <button key={i} onClick={() => setImageIndex(i)} className="hidden lg:block rounded-2xl overflow-hidden bg-secondary-100 hover:opacity-90 transition-opacity">
                    <img src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              {images.map((img, i) => (
                <button key={`m${i}`} onClick={() => setImageIndex(i)} className={cn('lg:hidden w-20 h-14 flex-shrink-0 rounded-xl overflow-hidden', i === imageIndex && 'ring-2 ring-primary-500')}>
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="grid lg:grid-cols-3 gap-10 mt-8">
          {/* Main info */}
          <div className="lg:col-span-2 space-y-10">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="badge-primary">{t(`category.${vehicle.category}` as never)}</span>
                {!bookable && <span className="badge-warning">{tx('Jo në dispozicion', 'Unavailable')}</span>}
              </div>
              <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">{vehicle.title}</h1>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-sm text-secondary-500">
                <span>{vehicle.brand} {vehicle.model} · {vehicle.year}</span>
                <span className="flex items-center gap-1"><MapPin className="w-4 h-4" />{vehicle.location}</span>
                {vehicle.numReviews > 0 ? (
                  <a href="#reviews" className="flex items-center gap-1 font-semibold text-secondary-800 hover:underline">
                    <Star className="w-4 h-4 fill-amber-400 text-amber-400" /> {vehicle.rating.toFixed(1)}
                    <span className="text-secondary-500 font-normal">({vehicle.numReviews} {tx('vlerësime', 'reviews')})</span>
                  </a>
                ) : (
                  <span className="flex items-center gap-1"><Star className="w-4 h-4" />{tx('Ende pa vlerësime', 'No reviews yet')}</span>
                )}
              </div>
            </div>

            {/* Owner */}
            <div className="flex items-center gap-4 p-4 rounded-2xl border border-gray-100">
              <Avatar src={vehicle.owner?.profilePhoto} firstName={vehicle.owner?.firstName} lastName={vehicle.owner?.lastName} size="lg" />
              <div className="flex-1 min-w-0">
                <p className="font-bold flex items-center gap-1.5">
                  {tx('Pronari', 'Hosted by')} {vehicle.owner?.firstName} {vehicle.owner?.lastName?.charAt(0)}.
                  {vehicle.owner?.verificationStatus === 'verified' && <BadgeCheck className="w-4 h-4 text-primary-600" />}
                </p>
                <p className="text-sm text-secondary-500">
                  {vehicle.owner?.createdAt ? tx(`Anëtar që nga ${formatDate(vehicle.owner.createdAt)}`, `Member since ${formatDate(vehicle.owner.createdAt)}`) : ''}
                </p>
              </div>
              <p className="hidden sm:block text-xs text-secondary-400 max-w-[200px] text-right">
                {tx('Numri i telefonit ndahet pasi pronari ta pranojë rezervimin.', 'Phone number is shared once the owner accepts.')}
              </p>
            </div>

            {/* Specs */}
            <section>
              <h2 className="text-xl font-bold mb-4">{tx('Specifikimet', 'Specifications')}</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {specs.map((s) => (
                  <div key={s.label} className="flex items-center gap-3 p-4 rounded-xl bg-surface">
                    <s.icon className="w-5 h-5 text-secondary-400" />
                    <div>
                      <p className="text-xs text-secondary-500">{s.label}</p>
                      <p className="font-semibold text-sm">{String(s.value)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {vehicle.description && (
              <section>
                <h2 className="text-xl font-bold mb-3">{tx('Përshkrimi', 'Description')}</h2>
                <p className="text-secondary-600 leading-relaxed whitespace-pre-line">{vehicle.description}</p>
              </section>
            )}

            {vehicle.features?.length > 0 && (
              <section>
                <h2 className="text-xl font-bold mb-4">{tx('Pajisjet', 'Features')}</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {vehicle.features.map((f) => (
                    <span key={f} className="flex items-center gap-2 text-sm text-secondary-700">
                      <span className="w-5 h-5 rounded-full bg-accent-50 text-accent-600 flex items-center justify-center"><Check className="w-3 h-3" /></span>
                      {featureLabel(f, tx)}
                    </span>
                  ))}
                </div>
              </section>
            )}

            <section>
              <h2 className="text-xl font-bold mb-4">{tx('Rregullat', 'Rules')}</h2>
              <ul className="space-y-2 text-sm text-secondary-600">
                <li className="flex gap-2"><Info className="w-4 h-4 mt-0.5 text-secondary-400 flex-shrink-0" />{tx('Marrja dhe kthimi bëhen në vendndodhjen e makinës, në orën që bini dakord me pronarin.', 'Pick-up and return happen at the car location, at a time agreed with the owner.')}</li>
                <li className="flex gap-2"><Info className="w-4 h-4 mt-0.5 text-secondary-400 flex-shrink-0" />{tx('Nevojitet patentë shoferi e vlefshme dhe dokument identifikimi.', 'A valid driving licence and ID are required.')}</li>
                <li className="flex gap-2"><Info className="w-4 h-4 mt-0.5 text-secondary-400 flex-shrink-0" />{vehicle.fuelPolicy || tx('Ktheje makinën me të njëjtin nivel karburanti.', 'Return the car with the same fuel level.')}</li>
                <li className="flex gap-2"><Info className="w-4 h-4 mt-0.5 text-secondary-400 flex-shrink-0" />{tx('Anulimi është falas para se ta merrni makinën.', 'Cancellation is free before pick-up.')}</li>
              </ul>
            </section>

            {blocked.length > 0 && (
              <section>
                <h2 className="text-xl font-bold mb-3 flex items-center gap-2"><CalendarX className="w-5 h-5 text-secondary-400" />{tx('Datat e zëna', 'Booked dates')}</h2>
                <div className="flex flex-wrap gap-2">
                  {blocked.map((b, i) => (
                    <span key={i} className="badge bg-secondary-100 text-secondary-600 py-1.5 px-3">{formatDateRange(b.startDate, b.endDate)}</span>
                  ))}
                </div>
              </section>
            )}

            {vehicle.coordinates?.lat && vehicle.coordinates?.lng ? (
              <section>
                <h2 className="text-xl font-bold mb-3">{tx('Vendndodhja', 'Location')}</h2>
                <div className="h-64 rounded-2xl overflow-hidden isolate border border-gray-100">
                  <MapContainer center={[vehicle.coordinates.lat, vehicle.coordinates.lng]} zoom={13} scrollWheelZoom={false} style={{ height: '100%', width: '100%' }}>
                    <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap" />
                    <Marker position={[vehicle.coordinates.lat, vehicle.coordinates.lng]} />
                  </MapContainer>
                </div>
                <p className="text-sm text-secondary-500 mt-2 flex items-center gap-1"><MapPin className="w-4 h-4" />{vehicle.location}</p>
              </section>
            ) : null}

            <section id="reviews">
              <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                <Star className="w-5 h-5 fill-amber-400 text-amber-400" />
                {reviews.length > 0 ? `${vehicle.rating.toFixed(1)} · ${reviews.length} ${tx('vlerësime', 'reviews')}` : tx('Vlerësimet', 'Reviews')}
              </h2>
              {reviews.length === 0 ? (
                <p className="text-secondary-500 text-sm">{tx('Kjo makinë ende nuk ka vlerësime. Bëhu i pari!', 'No reviews yet. Be the first!')}</p>
              ) : (
                <div className="grid sm:grid-cols-2 gap-4">
                  {reviews.map((review) => {
                    const u = typeof review.user === 'object' ? review.user : undefined;
                    return (
                      <div key={review._id} className="p-4 rounded-2xl bg-surface">
                        <div className="flex items-center gap-3">
                          <Avatar src={u?.profilePhoto} firstName={u?.firstName} lastName={u?.lastName} size="md" />
                          <div>
                            <p className="font-semibold text-sm">{u?.firstName} {u?.lastName?.charAt(0)}.</p>
                            <p className="text-xs text-secondary-400">{formatDate(review.createdAt)}</p>
                          </div>
                        </div>
                        <div className="mt-2"><StarRating rating={review.rating} size="sm" /></div>
                        {review.comment && <p className="text-sm text-secondary-600 mt-2">{review.comment}</p>}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          {/* Booking widget */}
          <div ref={widgetRef} className="lg:col-span-1">
            <div className="lg:sticky lg:top-24 card p-6 shadow-soft-lg">
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-extrabold">{formatPrice(vehicle.dailyPrice)}</span>
                <span className="text-secondary-500">/ {tx('ditë', 'day')}</span>
              </div>
              {(vehicle.weeklyDiscount > 0 || vehicle.monthlyDiscount > 0) && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {vehicle.weeklyDiscount > 0 && <span className="badge-accent">-{vehicle.weeklyDiscount}% {tx('për 7+ ditë', 'for 7+ days')}</span>}
                  {vehicle.monthlyDiscount > 0 && <span className="badge-accent">-{vehicle.monthlyDiscount}% {tx('për 30+ ditë', 'for 30+ days')}</span>}
                </div>
              )}

              {isOwner ? (
                <div className="mt-6 space-y-3">
                  <p className="text-sm text-secondary-600 p-3 rounded-xl bg-primary-50">{tx('Kjo është makina juaj. Klientët e shohin këtë faqe kur kërkojnë.', 'This is your car. Renters see this page when searching.')}</p>
                  <Link to={`/vehicles/${vehicle._id}/edit`} className="btn-primary w-full"><Pencil className="w-4 h-4" /> {tx('Ndrysho listimin', 'Edit listing')}</Link>
                  <Link to="/owner-dashboard" className="btn-outline w-full">{tx('Paneli i pronarit', 'Host panel')}</Link>
                </div>
              ) : created ? (
                <div className="mt-6 text-center">
                  <div className="w-14 h-14 rounded-2xl bg-accent-50 text-accent-600 flex items-center justify-center mx-auto mb-3"><CheckCircle2 className="w-7 h-7" /></div>
                  <p className="font-bold text-lg">{tx('Kërkesa u dërgua!', 'Request sent!')}</p>
                  <p className="text-sm text-secondary-500 mt-1">{formatDateRange(created.start, created.end)} · {formatPrice(created.total)}</p>
                  <ol className="text-left text-sm text-secondary-600 mt-5 space-y-2">
                    <li className="flex gap-2"><span className="w-5 h-5 rounded-full bg-primary-600 text-white text-xs flex items-center justify-center flex-shrink-0">1</span>{tx('Pronari e shqyrton kërkesën (zakonisht brenda disa orëve).', 'The owner reviews your request (usually within hours).')}</li>
                    <li className="flex gap-2"><span className="w-5 h-5 rounded-full bg-primary-600 text-white text-xs flex items-center justify-center flex-shrink-0">2</span>{tx('Merrni njoftim dhe numrin e pronarit kur ta pranojë.', 'You get notified with the owner’s number once accepted.')}</li>
                    <li className="flex gap-2"><span className="w-5 h-5 rounded-full bg-primary-600 text-white text-xs flex items-center justify-center flex-shrink-0">3</span>{paymentMethod === 'card' ? tx('Paguani online me kartë nga paneli juaj.', 'Pay online by card from your dashboard.') : tx('Paguani cash kur ta merrni makinën.', 'Pay cash when you pick up the car.')}</li>
                  </ol>
                  <Link to="/dashboard" className="btn-primary w-full mt-6">{tx('Shiko rezervimet e mia', 'View my trips')}</Link>
                  <button onClick={() => { setCreated(null); setDates('', ''); }} className="text-sm text-secondary-500 hover:underline mt-3">{tx('Rezervo data të tjera', 'Book other dates')}</button>
                </div>
              ) : !bookable ? (
                <div className="mt-6 p-4 rounded-xl bg-amber-50 text-amber-800 text-sm">
                  {tx('Pronari e ka bërë këtë makinë të padisponueshme për momentin.', 'The owner has made this car unavailable for now.')}
                  <Link to="/search" className="block mt-2 font-semibold underline">{tx('Shiko makina të ngjashme', 'See similar cars')}</Link>
                </div>
              ) : (
                <div className="mt-6 space-y-4">
                  <div className="grid grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 rounded-xl border border-gray-200 overflow-hidden">
                    <label className="p-3 border-r lg:border-r-0 lg:border-b xl:border-b-0 xl:border-r border-gray-200 cursor-pointer hover:bg-secondary-50">
                      <span className="block text-[11px] font-bold uppercase tracking-wide text-secondary-500">{tx('Marrja', 'Pick-up')}</span>
                      <input type="date" min={today} value={startDate} onChange={(e) => {
                        const v = e.target.value;
                        setDates(v, v && (!endDate || endDate <= v) ? addDays(v, 1) : endDate);
                      }} className="w-full text-[13px] font-semibold bg-transparent focus:outline-none mt-0.5 min-w-0" />
                    </label>
                    <label className="p-3 cursor-pointer hover:bg-secondary-50">
                      <span className="block text-[11px] font-bold uppercase tracking-wide text-secondary-500">{tx('Kthimi', 'Return')}</span>
                      <input type="date" min={startDate ? addDays(startDate, 1) : addDays(today, 1)} value={endDate} onChange={(e) => setDates(startDate, e.target.value)} className="w-full text-[13px] font-semibold bg-transparent focus:outline-none mt-0.5 min-w-0" />
                    </label>
                  </div>
                  {dateError && <p className="text-sm text-red-600 flex gap-1.5"><CalendarX className="w-4 h-4 mt-0.5 flex-shrink-0" />{dateError}</p>}

                  <label className={cn('flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors', insurance ? 'border-primary-300 bg-primary-50/50' : 'border-gray-200 hover:bg-secondary-50')}>
                    <input type="checkbox" checked={insurance} onChange={(e) => setInsurance(e.target.checked)} className="mt-1 w-4 h-4 rounded text-primary-600 focus:ring-primary-500" />
                    <span className="flex-1">
                      <span className="flex items-center gap-1.5 text-sm font-semibold"><Shield className="w-4 h-4 text-primary-600" />{tx('Sigurim i plotë (Kasko)', 'Full coverage')}</span>
                      <span className="block text-xs text-secondary-500">{formatPrice(INSURANCE_PER_DAY)} / {tx('ditë · ul përgjegjësinë për dëme', 'day · reduces your damage liability')}</span>
                    </span>
                  </label>

                  <div>
                    <p className="label">{tx('Si do të paguani?', 'How will you pay?')}</p>
                    <div className="grid grid-cols-2 gap-2">
                      {([
                        ['cash', Banknote, tx('Cash në marrje', 'Cash at pick-up')],
                        ['card', CreditCard, tx('Kartë online', 'Card online')],
                      ] as const).map(([value, Icon, label]) => (
                        <button key={value} type="button" onClick={() => setPaymentMethod(value)} className={cn('flex items-center gap-2 p-3 rounded-xl border text-sm font-semibold transition-all', paymentMethod === value ? 'border-primary-500 bg-primary-50 text-primary-700' : 'border-gray-200 text-secondary-600 hover:bg-secondary-50')}>
                          <Icon className="w-4 h-4" />{label}
                        </button>
                      ))}
                    </div>
                    {paymentMethod === 'card' && <p className="text-xs text-secondary-500 mt-1.5">{tx('Paguani vetëm pasi pronari ta pranojë kërkesën.', 'You only pay after the owner accepts.')}</p>}
                  </div>

                  {user && !user.phone && (
                    <div>
                      <label className="label" htmlFor="booking-phone">{tx('Telefoni juaj', 'Your phone')}</label>
                      <input id="booking-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+383 44 000 000" className="input-field" />
                      <p className="text-xs text-secondary-400 mt-1">{tx('Që pronari t\'ju kontaktojë për marrjen.', 'So the owner can arrange pick-up with you.')}</p>
                    </div>
                  )}

                  {user && (
                    <div>
                      <label className="label" htmlFor="booking-msg">{tx('Mesazh për pronarin (opsional)', 'Message to the owner (optional)')}</label>
                      <textarea id="booking-msg" value={message} maxLength={500} onChange={(e) => setMessage(e.target.value)} placeholder={tx('P.sh. ora e marrjes, fluturimi…', 'E.g. pick-up time, flight…')} className="input-field min-h-[70px] resize-none" />
                    </div>
                  )}

                  {ready && price && (
                    <div className="space-y-2 text-sm pt-2">
                      <div className="flex justify-between"><span className="text-secondary-600">{formatPrice(vehicle.dailyPrice)} × {price.days} {price.days === 1 ? tx('ditë', 'day') : tx('ditë', 'days')}</span><span>{formatPrice(price.subtotal)}</span></div>
                      {price.discount > 0 && <div className="flex justify-between text-accent-700"><span>{tx('Zbritje', 'Discount')} {price.discountPercent}%</span><span>-{formatPrice(price.discount)}</span></div>}
                      {price.insuranceCost > 0 && <div className="flex justify-between"><span className="text-secondary-600">{tx('Sigurimi', 'Coverage')}</span><span>{formatPrice(price.insuranceCost)}</span></div>}
                      <div className="flex justify-between font-extrabold text-base pt-3 border-t border-gray-100"><span>{tx('Totali', 'Total')}</span><span>{formatPrice(price.total)}</span></div>
                    </div>
                  )}

                  <Button size="lg" className="w-full" onClick={handleBook} loading={submitting} disabled={!!user && !ready}>
                    {!user ? tx('Kyçu për të rezervuar', 'Log in to book') : !startDate || !endDate ? tx('Zgjidhni datat', 'Select dates') : tx('Dërgo kërkesën', 'Request to book')}
                  </Button>
                  <p className="text-xs text-center text-secondary-400">{tx('Nuk paguani asgjë tani. Anulim falas para marrjes.', 'You won’t be charged now. Free cancellation before pick-up.')}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Mobile booking bar */}
      {!isOwner && !created && bookable && (
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-gray-100 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] flex items-center justify-between gap-3 shadow-[0_-4px_20px_rgba(0,0,0,0.06)]">
          <div>
            <p className="font-extrabold">{ready && price ? formatPrice(price.total) : formatPrice(vehicle.dailyPrice)}<span className="text-xs text-secondary-500 font-medium"> {ready && price ? `· ${price.days} ${tx('ditë', 'days')}` : `/ ${tx('ditë', 'day')}`}</span></p>
            {startDate && endDate && !dateError && <p className="text-xs text-secondary-500">{formatDateRange(startDate, endDate)}</p>}
          </div>
          <Button onClick={() => widgetRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>{tx('Rezervo', 'Reserve')}</Button>
        </div>
      )}
    </div>
  );
}
