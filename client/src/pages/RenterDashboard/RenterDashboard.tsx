import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, Phone, Mail, MapPin, CreditCard, XCircle, Star, Car, RotateCcw, MessageSquare, Clock } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useSocket } from '@/contexts/SocketContext';
import { bookingService } from '@/services/bookingService';
import { reviewService } from '@/services/reviewService';
import { cn, FALLBACK_CAR_IMAGE, formatDateRange, formatPrice, getErrorMessage, toISODate, calculateDays } from '@/lib/utils';
import { Avatar, Button, ConfirmDialog, EmptyState, LoadingSpinner, Modal, StarRating } from '@/components/ui';
import { BookingStatusBadge, PaymentBadge, nextStepText } from '@/components/booking/BookingStatusBadge';
import StripeCheckout from '@/components/stripe/StripeCheckout';
import { IBooking } from '@/types';

type Tab = 'upcoming' | 'active' | 'past';

export default function RenterDashboard() {
  const { user } = useAuth();
  const { tx } = useLanguage();
  const { bookingVersion } = useSocket();
  const [bookings, setBookings] = useState<IBooking[]>([]);
  const [reviewedVehicles, setReviewedVehicles] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<Tab>('upcoming');

  const [cancelTarget, setCancelTarget] = useState<IBooking | null>(null);
  const [payTarget, setPayTarget] = useState<IBooking | null>(null);
  const [reviewTarget, setReviewTarget] = useState<IBooking | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError('');
    try {
      const [b, r] = await Promise.all([
        bookingService.getMine(),
        user ? reviewService.getUserReviews(user._id).catch(() => ({ data: { reviews: [] } })) : Promise.resolve({ data: { reviews: [] } }),
      ]);
      setBookings(b.data.bookings || []);
      const ids = (r.data.reviews || []).map((rev: { vehicle?: { _id?: string } | string }) => (typeof rev.vehicle === 'object' ? rev.vehicle?._id : rev.vehicle));
      setReviewedVehicles(new Set(ids.filter(Boolean) as string[]));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { load(); }, [load, bookingVersion]);

  const groups = useMemo(() => ({
    upcoming: bookings.filter((b) => b.status === 'pending' || b.status === 'confirmed').sort((a, b) => a.startDate.localeCompare(b.startDate)),
    active: bookings.filter((b) => b.status === 'active'),
    past: bookings.filter((b) => b.status === 'completed' || b.status === 'cancelled'),
  }), [bookings]);

  // Open the most relevant tab on first load.
  useEffect(() => {
    if (loading) return;
    if (groups.active.length) setTab('active');
  }, [loading]); // eslint-disable-line react-hooks/exhaustive-deps

  const replaceBooking = (updated: IBooking) => setBookings((prev) => prev.map((b) => (b._id === updated._id ? updated : b)));

  const handleCancel = async () => {
    if (!cancelTarget) return;
    setBusy(true);
    try {
      const { data } = await bookingService.cancel(cancelTarget._id);
      replaceBooking(data.booking);
      toast.success(tx('Rezervimi u anulua', 'Booking cancelled'));
      setCancelTarget(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const switchPayment = async (b: IBooking, method: 'cash' | 'card') => {
    try {
      const { data } = await bookingService.updatePaymentMethod(b._id, method);
      replaceBooking(data.booking);
      if (method === 'card' && (b.status === 'confirmed' || b.status === 'active')) setPayTarget(data.booking);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (loading) return <div className="min-h-[60vh] flex items-center justify-center"><LoadingSpinner size="lg" /></div>;

  const tabs: { id: Tab; label: string; count: number }[] = [
    { id: 'upcoming', label: tx('Të ardhshme', 'Upcoming'), count: groups.upcoming.length },
    { id: 'active', label: tx('Aktive', 'Active'), count: groups.active.length },
    { id: 'past', label: tx('Historia', 'History'), count: groups.past.length },
  ];
  const list = groups[tab];
  const pendingCount = bookings.filter((b) => b.status === 'pending').length;
  const totalSpent = bookings.filter((b) => b.paymentStatus === 'paid').reduce((s, b) => s + b.totalPrice, 0);

  return (
    <div className="min-h-screen bg-surface">
      <div className="container-page py-8 max-w-5xl">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">{tx('Rezervimet e mia', 'My trips')}</h1>
            <p className="text-secondary-500 mt-1">{tx(`Përshëndetje ${user?.firstName}! Këtu menaxhoni të gjitha qiratë tuaja.`, `Hi ${user?.firstName}! Manage all your rentals here.`)}</p>
          </div>
          <Link to="/search" className="btn-primary"><Car className="w-4 h-4" /> {tx('Rezervo makinë', 'Book a car')}</Link>
        </div>

        <div className="grid grid-cols-3 gap-3 mb-6">
          {[
            { label: tx('Në pritje', 'Pending'), value: pendingCount, icon: Clock, color: 'text-amber-600 bg-amber-50' },
            { label: tx('Gjithsej rezervime', 'Total trips'), value: bookings.filter((b) => b.status !== 'cancelled').length, icon: CalendarDays, color: 'text-primary-600 bg-primary-50' },
            { label: tx('Paguar', 'Paid'), value: formatPrice(totalSpent), icon: CreditCard, color: 'text-accent-600 bg-accent-50' },
          ].map((s) => (
            <div key={s.label} className="card p-4">
              <span className={cn('w-9 h-9 rounded-xl flex items-center justify-center mb-2', s.color)}><s.icon className="w-4 h-4" /></span>
              <p className="text-xl font-extrabold">{s.value}</p>
              <p className="text-xs text-secondary-500">{s.label}</p>
            </div>
          ))}
        </div>

        <div className="flex gap-1 border-b border-gray-200 mb-6 overflow-x-auto scrollbar-hide">
          {tabs.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)} className={tab === t.id ? 'tab-active' : 'tab'}>
              {t.label}
              {t.count > 0 && <span className={cn('ml-1.5 px-1.5 py-0.5 rounded-md text-[11px]', tab === t.id ? 'bg-primary-100 text-primary-700' : 'bg-secondary-100 text-secondary-500')}>{t.count}</span>}
            </button>
          ))}
        </div>

        {error && (
          <div className="card p-4 mb-4 text-sm text-red-700 bg-red-50 border-red-100 flex items-center justify-between">
            {error} <Button size="sm" variant="outline" onClick={load}>{tx('Provo përsëri', 'Retry')}</Button>
          </div>
        )}

        {list.length === 0 ? (
          <div className="card">
            <EmptyState
              icon={<CalendarDays className="w-12 h-12" />}
              title={tab === 'past' ? tx('Ende pa histori', 'No history yet') : tab === 'active' ? tx('Asnjë qira aktive', 'No active rentals') : tx('Asnjë rezervim i ardhshëm', 'No upcoming trips')}
              description={tx('Gjeni makinën e duhur dhe rezervoni në pak minuta.', 'Find the right car and book in minutes.')}
              action={<Link to="/search" className="btn-primary">{tx('Kërko makina', 'Search cars')}</Link>}
            />
          </div>
        ) : (
          <div className="space-y-4">
            {list.map((b) => {
              const owner = b.vehicle?.owner;
              const showContact = (b.status === 'confirmed' || b.status === 'active') && owner;
              const canPayOnline = b.paymentStatus !== 'paid' && (b.status === 'confirmed' || b.status === 'active');
              const daysToStart = calculateDays(toISODate(), b.startDate.slice(0, 10));
              const next = nextStepText(b.status, 'renter', tx);
              return (
                <div key={b._id} className="card overflow-hidden">
                  <div className="flex flex-col sm:flex-row">
                    <Link to={`/vehicles/${b.vehicle?._id}`} className="sm:w-52 aspect-[16/10] sm:aspect-auto bg-secondary-100 flex-shrink-0">
                      <img src={b.vehicle?.images?.[0] || FALLBACK_CAR_IMAGE} alt={b.vehicle?.title} className="w-full h-full object-cover" />
                    </Link>
                    <div className="flex-1 p-5 space-y-3 min-w-0">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <Link to={`/vehicles/${b.vehicle?._id}`} className="font-bold text-lg hover:underline">{b.vehicle?.title || tx('Automjet i fshirë', 'Removed car')}</Link>
                          <p className="text-sm text-secondary-500 flex items-center gap-1.5 mt-0.5">
                            <CalendarDays className="w-4 h-4" /> {formatDateRange(b.startDate, b.endDate)} · {b.days || calculateDays(b.startDate, b.endDate)} {tx('ditë', 'days')}
                          </p>
                          {b.pickupLocation && <p className="text-sm text-secondary-500 flex items-center gap-1.5"><MapPin className="w-4 h-4" /> {b.pickupLocation}</p>}
                        </div>
                        <div className="text-right">
                          <p className="text-xl font-extrabold">{formatPrice(b.totalPrice)}</p>
                          {b.insurance && <p className="text-xs text-secondary-500">{tx('me sigurim', 'incl. coverage')}</p>}
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <BookingStatusBadge status={b.status} />
                        {b.status !== 'cancelled' && <PaymentBadge status={b.paymentStatus} method={b.paymentMethod} />}
                        {b.status === 'confirmed' && daysToStart >= 0 && (
                          <span className="badge-primary">{daysToStart === 0 ? tx('Merret sot', 'Pick-up today') : tx(`Edhe ${daysToStart} ditë`, `In ${daysToStart} days`)}</span>
                        )}
                      </div>

                      {b.status === 'cancelled' && (
                        <p className="text-sm text-secondary-500">
                          {b.cancelledBy === 'owner' ? tx('Anuluar nga pronari', 'Cancelled by the owner') : tx('Anuluar nga ju', 'Cancelled by you')}
                          {b.cancelReason ? ` – ${b.cancelReason}` : ''}
                          {b.paymentStatus === 'refunded' ? ` · ${tx('Pagesa u rimbursua', 'Payment refunded')}` : ''}
                        </p>
                      )}
                      {next && <p className="text-sm text-secondary-600 bg-secondary-50 rounded-xl px-3 py-2">{next}</p>}

                      {showContact && (
                        <div className="flex flex-wrap items-center gap-3 p-3 rounded-xl border border-gray-100">
                          <Avatar src={owner.profilePhoto} firstName={owner.firstName} lastName={owner.lastName} size="sm" />
                          <span className="text-sm font-semibold">{owner.firstName} {owner.lastName}</span>
                          {owner.phone && <a href={`tel:${owner.phone}`} className="btn-outline px-3 py-1.5 text-xs"><Phone className="w-3.5 h-3.5" />{owner.phone}</a>}
                          {owner.phone && <a href={`https://wa.me/${owner.phone.replace(/[^\d]/g, '')}`} target="_blank" rel="noreferrer" className="btn-outline px-3 py-1.5 text-xs"><MessageSquare className="w-3.5 h-3.5" />WhatsApp</a>}
                          {owner.email && <a href={`mailto:${owner.email}`} className="btn-outline px-3 py-1.5 text-xs"><Mail className="w-3.5 h-3.5" />Email</a>}
                        </div>
                      )}

                      <div className="flex flex-wrap gap-2 pt-1">
                        {canPayOnline && b.paymentMethod === 'card' && (
                          <Button size="sm" onClick={() => setPayTarget(b)}><CreditCard className="w-4 h-4" /> {tx('Paguaj online', 'Pay online')} {formatPrice(b.totalPrice)}</Button>
                        )}
                        {b.paymentStatus !== 'paid' && ['pending', 'confirmed'].includes(b.status) && (
                          <Button size="sm" variant="ghost" onClick={() => switchPayment(b, b.paymentMethod === 'card' ? 'cash' : 'card')}>
                            {b.paymentMethod === 'card' ? tx('Paguaj cash në vend', 'Pay cash instead') : tx('Paguaj me kartë', 'Pay by card instead')}
                          </Button>
                        )}
                        {b.status === 'completed' && b.vehicle && !reviewedVehicles.has(b.vehicle._id) && (
                          <Button size="sm" onClick={() => setReviewTarget(b)}><Star className="w-4 h-4" /> {tx('Lër vlerësim', 'Leave a review')}</Button>
                        )}
                        {(b.status === 'completed' || b.status === 'cancelled') && b.vehicle && (
                          <Link to={`/vehicles/${b.vehicle._id}`} className="btn-outline px-3 py-1.5 text-sm rounded-lg"><RotateCcw className="w-4 h-4" /> {tx('Rezervo përsëri', 'Book again')}</Link>
                        )}
                        {['pending', 'confirmed'].includes(b.status) && (
                          <Button size="sm" variant="ghost" className="text-red-600 hover:bg-red-50 hover:text-red-700 ml-auto" onClick={() => setCancelTarget(b)}>
                            <XCircle className="w-4 h-4" /> {b.status === 'pending' ? tx('Tërhiq kërkesën', 'Withdraw request') : tx('Anulo', 'Cancel')}
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={!!cancelTarget}
        title={tx('Anulo rezervimin?', 'Cancel booking?')}
        message={cancelTarget && (
          <>
            {tx('Do të anuloni', 'You are cancelling')} <b>{cancelTarget.vehicle?.title}</b> ({formatDateRange(cancelTarget.startDate, cancelTarget.endDate)}).
            {cancelTarget.paymentStatus === 'paid' && <> {tx('Pagesa do t\'ju rimbursohet.', 'Your payment will be refunded.')}</>}
          </>
        )}
        confirmLabel={tx('Po, anuloje', 'Yes, cancel')}
        variant="danger"
        loading={busy}
        onConfirm={handleCancel}
        onClose={() => setCancelTarget(null)}
      />

      <Modal isOpen={!!payTarget} onClose={() => setPayTarget(null)} title={tx('Pagesa me kartë', 'Card payment')} description={payTarget ? `${payTarget.vehicle?.title} · ${formatDateRange(payTarget.startDate, payTarget.endDate)}` : ''}>
        {payTarget && (
          <StripeCheckout
            bookingId={payTarget._id}
            amount={payTarget.totalPrice}
            onPaid={() => { setPayTarget(null); load(); }}
            onClose={() => setPayTarget(null)}
          />
        )}
      </Modal>

      <ReviewModal booking={reviewTarget} onClose={() => setReviewTarget(null)} onDone={(vehicleId) => { setReviewedVehicles((s) => new Set(s).add(vehicleId)); setReviewTarget(null); }} />
    </div>
  );
}

function ReviewModal({ booking, onClose, onDone }: { booking: IBooking | null; onClose: () => void; onDone: (vehicleId: string) => void }) {
  const { tx } = useLanguage();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (booking) { setRating(0); setComment(''); }
  }, [booking]);

  const submit = async () => {
    if (!booking || rating < 1) return;
    setSaving(true);
    try {
      await reviewService.create({ booking: booking._id, rating, comment: comment.trim() });
      toast.success(tx('Faleminderit për vlerësimin!', 'Thanks for your review!'));
      onDone(booking.vehicle._id);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal isOpen={!!booking} onClose={onClose} title={tx('Si ishte përvoja?', 'How was your trip?')} description={booking?.vehicle?.title}>
      <div className="space-y-5">
        <div className="flex justify-center"><StarRating rating={rating} size="lg" interactive onChange={setRating} /></div>
        <textarea value={comment} onChange={(e) => setComment(e.target.value)} maxLength={1000} placeholder={tx('Tregoni të tjerëve për makinën dhe pronarin…', 'Tell others about the car and the owner…')} className="input-field min-h-[110px] resize-none" />
        <Button className="w-full" onClick={submit} loading={saving} disabled={rating < 1}>{tx('Publiko vlerësimin', 'Publish review')}</Button>
      </div>
    </Modal>
  );
}
