import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Plus, Car, Inbox, CalendarDays, KeyRound, History, Wallet, TrendingUp, Phone, Mail, MessageSquare,
  Check, X, Pencil, Trash2, Eye, EyeOff, Star, Shield, Banknote, CreditCard, AlertTriangle, Undo2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useLanguage } from '@/contexts/LanguageContext';
import { useSocket } from '@/contexts/SocketContext';
import { vehicleService } from '@/services/vehicleService';
import { bookingService } from '@/services/bookingService';
import {
  cn, FALLBACK_CAR_IMAGE, formatDateRange, formatPrice, getErrorMessage, timeAgo, toISODate, calculateDays,
} from '@/lib/utils';
import { Avatar, Button, ConfirmDialog, EmptyState, LoadingSpinner, Modal } from '@/components/ui';
import { BookingStatusBadge, PaymentBadge, nextStepText } from '@/components/booking/BookingStatusBadge';
import { IBooking, IVehicle } from '@/types';

type Tab = 'requests' | 'upcoming' | 'active' | 'fleet' | 'history';
type Action =
  | { kind: 'decline' | 'cancel'; booking: IBooking }
  | { kind: 'complete'; booking: IBooking }
  | { kind: 'delete'; vehicle: IVehicle };

export default function OwnerDashboard() {
  const { tx } = useLanguage();
  const { bookingVersion } = useSocket();
  const [searchParams, setSearchParams] = useSearchParams();
  const [vehicles, setVehicles] = useState<IVehicle[]>([]);
  const [bookings, setBookings] = useState<IBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [action, setAction] = useState<Action | null>(null);
  const [cashReceived, setCashReceived] = useState(true);

  const load = useCallback(async () => {
    setError('');
    try {
      const [v, b] = await Promise.all([vehicleService.getMine(), bookingService.getAsOwner()]);
      setVehicles(v.data.vehicles || []);
      setBookings(b.data.bookings || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load, bookingVersion]);

  const groups = useMemo(() => {
    const byStart = (a: IBooking, b: IBooking) => a.startDate.localeCompare(b.startDate);
    return {
      requests: bookings.filter((b) => b.status === 'pending').sort(byStart),
      upcoming: bookings.filter((b) => b.status === 'confirmed').sort(byStart),
      active: bookings.filter((b) => b.status === 'active').sort((a, b) => a.endDate.localeCompare(b.endDate)),
      history: bookings.filter((b) => b.status === 'completed' || b.status === 'cancelled'),
    };
  }, [bookings]);

  const defaultTab: Tab = groups.requests.length ? 'requests' : vehicles.length === 0 ? 'fleet' : groups.active.length ? 'active' : 'upcoming';
  const tab = (searchParams.get('tab') as Tab) || (loading ? 'requests' : defaultTab);
  const setTab = (t: Tab) => setSearchParams({ tab: t }, { replace: true });

  const stats = useMemo(() => {
    const now = new Date();
    const paid = bookings.filter((b) => b.paymentStatus === 'paid');
    const thisMonth = paid.filter((b) => {
      const d = new Date(b.startDate);
      return d.getUTCMonth() === now.getMonth() && d.getUTCFullYear() === now.getFullYear();
    });
    const expected = bookings.filter((b) => ['confirmed', 'active'].includes(b.status) && b.paymentStatus !== 'paid');
    return {
      month: thisMonth.reduce((s, b) => s + b.totalPrice, 0),
      total: paid.reduce((s, b) => s + b.totalPrice, 0),
      expected: expected.reduce((s, b) => s + b.totalPrice, 0),
      onRent: groups.active.length,
    };
  }, [bookings, groups.active.length]);

  const replaceBooking = (updated: IBooking) => setBookings((prev) => prev.map((b) => (b._id === updated._id ? updated : b)));

  const run = async (id: string, fn: () => Promise<{ data: { booking: IBooking } }>, success: string, reloadAll = false) => {
    setBusyId(id);
    try {
      const { data } = await fn();
      replaceBooking(data.booking);
      toast.success(success);
      if (reloadAll) load();
      return true;
    } catch (err) {
      toast.error(getErrorMessage(err));
      return false;
    } finally {
      setBusyId(null);
    }
  };

  const accept = (b: IBooking) => run(b._id, () => bookingService.confirm(b._id), tx('Rezervimi u pranua. Klienti u njoftua.', 'Booking accepted. The renter was notified.'), true);
  const handOver = (b: IBooking) => run(b._id, () => bookingService.startRental(b._id), tx('Qiraja filloi', 'Rental started'));
  const markPaid = (b: IBooking) => run(b._id, () => bookingService.markAsPaid(b._id), tx('Pagesa u shënua', 'Payment recorded'));

  const confirmAction = async (reason: string) => {
    if (!action) return;
    if (action.kind === 'delete') {
      setBusyId(action.vehicle._id);
      try {
        await vehicleService.delete(action.vehicle._id);
        setVehicles((prev) => prev.filter((v) => v._id !== action.vehicle._id));
        toast.success(tx('Automjeti u fshi', 'Car deleted'));
        setAction(null);
        load();
      } catch (err) {
        toast.error(getErrorMessage(err));
      } finally {
        setBusyId(null);
      }
      return;
    }
    const b = action.booking;
    const ok = action.kind === 'complete'
      ? await run(b._id, () => bookingService.complete(b._id, b.paymentStatus !== 'paid' && b.paymentMethod === 'cash' && cashReceived), tx('Qiraja përfundoi', 'Rental completed'))
      : await run(b._id, () => bookingService.cancel(b._id, reason), action.kind === 'decline' ? tx('Kërkesa u refuzua', 'Request declined') : tx('Rezervimi u anulua', 'Booking cancelled'));
    if (ok) setAction(null);
  };

  const toggleAvailability = async (v: IVehicle) => {
    setBusyId(v._id);
    try {
      const { data } = await vehicleService.toggleAvailability(v._id);
      setVehicles((prev) => prev.map((x) => (x._id === v._id ? { ...x, availability: data.availability } : x)));
      toast.success(data.availability ? tx('Makina u shfaq në kërkim', 'Car is now visible') : tx('Makina u fsheh nga kërkimi', 'Car hidden from search'));
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <div className="min-h-[60vh] flex items-center justify-center"><LoadingSpinner size="lg" /></div>;

  const tabs: { id: Tab; label: string; icon: typeof Inbox; count: number; alert?: boolean }[] = [
    { id: 'requests', label: tx('Kërkesat', 'Requests'), icon: Inbox, count: groups.requests.length, alert: groups.requests.length > 0 },
    { id: 'upcoming', label: tx('Të pranuara', 'Upcoming'), icon: CalendarDays, count: groups.upcoming.length },
    { id: 'active', label: tx('Në qira', 'On rent'), icon: KeyRound, count: groups.active.length },
    { id: 'fleet', label: tx('Makinat e mia', 'My cars'), icon: Car, count: vehicles.length },
    { id: 'history', label: tx('Historia', 'History'), icon: History, count: groups.history.length },
  ];

  const today = toISODate();

  const renderBooking = (b: IBooking) => {
    const renter = b.user;
    const phone = renter?.phone || b.driverInfo?.phone;
    const busy = busyId === b._id;
    const unpaid = b.paymentStatus !== 'paid';
    const clashes = b.status === 'pending'
      ? groups.requests.filter((o) => o._id !== b._id && o.vehicle?._id === b.vehicle?._id && o.startDate < b.endDate && o.endDate > b.startDate).length
      : 0;
    const startsIn = calculateDays(today, b.startDate.slice(0, 10));
    const overdue = b.status === 'active' && b.endDate.slice(0, 10) < today;
    const next = nextStepText(b.status, 'owner', tx);

    return (
      <div key={b._id} className={cn('card p-5', b.status === 'pending' && 'border-amber-200 ring-1 ring-amber-100')}>
        <div className="flex flex-col md:flex-row gap-5">
          <div className="flex gap-4 flex-1 min-w-0">
            <img src={b.vehicle?.images?.[0] || FALLBACK_CAR_IMAGE} alt="" className="w-24 h-20 rounded-xl object-cover flex-shrink-0 bg-secondary-100" />
            <div className="min-w-0 space-y-1.5">
              <p className="font-bold truncate">{b.vehicle?.title}</p>
              <p className="text-sm text-secondary-600 flex items-center gap-1.5"><CalendarDays className="w-4 h-4 text-secondary-400" />{formatDateRange(b.startDate, b.endDate)} · {b.days || calculateDays(b.startDate, b.endDate)} {tx('ditë', 'days')}</p>
              <div className="flex flex-wrap gap-1.5">
                <BookingStatusBadge status={b.status} />
                {b.status !== 'cancelled' && <PaymentBadge status={b.paymentStatus} method={b.paymentMethod} />}
                {b.insurance && <span className="badge-primary"><Shield className="w-3 h-3" />{tx('Sigurim', 'Coverage')}</span>}
                {b.status === 'confirmed' && startsIn >= 0 && startsIn <= 2 && <span className="badge-warning">{startsIn === 0 ? tx('Merret sot', 'Pick-up today') : tx(`Pas ${startsIn} ditësh`, `In ${startsIn} days`)}</span>}
                {overdue && <span className="badge-danger"><AlertTriangle className="w-3 h-3" />{tx('Vonesë në kthim', 'Overdue')}</span>}
              </div>
            </div>
          </div>

          <div className="md:w-64 flex-shrink-0 space-y-2">
            <div className="flex items-center gap-2">
              <Avatar src={renter?.profilePhoto} firstName={renter?.firstName} lastName={renter?.lastName} size="sm" />
              <div className="min-w-0">
                <p className="text-sm font-semibold truncate">{renter?.firstName} {renter?.lastName}</p>
                <p className="text-xs text-secondary-400">{timeAgo(b.createdAt)}</p>
              </div>
              <p className="ml-auto text-lg font-extrabold">{formatPrice(b.totalPrice)}</p>
            </div>
            {b.status !== 'cancelled' && b.status !== 'completed' && (
              <div className="flex flex-wrap gap-1.5">
                {phone && <a href={`tel:${phone}`} className="btn-outline px-2.5 py-1 text-xs rounded-lg"><Phone className="w-3.5 h-3.5" />{phone}</a>}
                {phone && <a href={`https://wa.me/${phone.replace(/[^\d]/g, '')}`} target="_blank" rel="noreferrer" className="btn-outline px-2.5 py-1 text-xs rounded-lg"><MessageSquare className="w-3.5 h-3.5" /></a>}
                {renter?.email && <a href={`mailto:${renter.email}`} className="btn-outline px-2.5 py-1 text-xs rounded-lg"><Mail className="w-3.5 h-3.5" /></a>}
              </div>
            )}
          </div>
        </div>

        {b.message && <p className="mt-4 text-sm text-secondary-700 bg-secondary-50 rounded-xl px-3 py-2"><span className="font-semibold">{tx('Mesazhi:', 'Message:')}</span> {b.message}</p>}
        {clashes > 0 && (
          <p className="mt-3 text-xs text-amber-700 flex items-center gap-1.5"><AlertTriangle className="w-3.5 h-3.5" />
            {tx(`Ka edhe ${clashes} kërkesë tjetër për këto data. Nëse e pranoni këtë, të tjerat refuzohen automatikisht.`, `${clashes} other request(s) for these dates. Accepting this one declines the others automatically.`)}
          </p>
        )}
        {b.status === 'cancelled' && b.cancelReason && <p className="mt-3 text-sm text-secondary-500">{b.cancelledBy === 'renter' ? tx('Anuluar nga klienti', 'Cancelled by renter') : tx('Anuluar', 'Cancelled')} – {b.cancelReason}</p>}

        {(b.status === 'pending' || b.status === 'confirmed' || b.status === 'active') && (
          <div className="mt-4 pt-4 border-t border-gray-100 flex flex-wrap items-center gap-2">
            {next && <p className="text-xs text-secondary-500 w-full sm:w-auto sm:mr-auto">{next}</p>}
            {b.status === 'pending' && (
              <>
                <Button size="sm" variant="ghost" className="text-red-600 hover:bg-red-50" disabled={busy} onClick={() => setAction({ kind: 'decline', booking: b })}><X className="w-4 h-4" />{tx('Refuzo', 'Decline')}</Button>
                <Button size="sm" variant="success" loading={busy} onClick={() => accept(b)}><Check className="w-4 h-4" />{tx('Prano', 'Accept')}</Button>
              </>
            )}
            {b.status === 'confirmed' && (
              <>
                <Button size="sm" variant="ghost" className="text-red-600 hover:bg-red-50" disabled={busy} onClick={() => setAction({ kind: 'cancel', booking: b })}>{tx('Anulo', 'Cancel')}</Button>
                {unpaid && b.paymentMethod === 'cash' && <Button size="sm" variant="outline" disabled={busy} onClick={() => markPaid(b)}><Banknote className="w-4 h-4" />{tx('Shëno të paguar', 'Mark paid')}</Button>}
                <Button size="sm" loading={busy} onClick={() => handOver(b)}><KeyRound className="w-4 h-4" />{tx('Dorëzo automjetin', 'Hand over car')}</Button>
              </>
            )}
            {b.status === 'active' && (
              <>
                {unpaid && b.paymentMethod === 'cash' && <Button size="sm" variant="outline" disabled={busy} onClick={() => markPaid(b)}><Banknote className="w-4 h-4" />{tx('Shëno të paguar', 'Mark paid')}</Button>}
                <Button size="sm" variant="success" loading={busy} onClick={() => { setCashReceived(true); setAction({ kind: 'complete', booking: b }); }}><Undo2 className="w-4 h-4" />{tx('Automjeti u kthye', 'Car returned')}</Button>
              </>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderFleet = () => {
    if (vehicles.length === 0) {
      return (
        <div className="card">
          <EmptyState
            icon={<Car className="w-12 h-12" />}
            title={tx('Ende nuk keni listuar asnjë makinë', 'You have not listed any cars yet')}
            description={tx('Listimi zgjat rreth 5 minuta dhe është falas. Makina del në kërkim menjëherë.', 'Listing takes about 5 minutes and is free. It shows up in search immediately.')}
            action={<Link to="/list-vehicle" className="btn-primary"><Plus className="w-4 h-4" />{tx('Listo makinën e parë', 'List your first car')}</Link>}
          />
        </div>
      );
    }
    return (
      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
        {vehicles.map((v) => {
          const upcoming = bookings.filter((b) => b.vehicle?._id === v._id && ['pending', 'confirmed', 'active'].includes(b.status)).length;
          const earned = bookings.filter((b) => b.vehicle?._id === v._id && b.paymentStatus === 'paid').reduce((s, b) => s + b.totalPrice, 0);
          const busy = busyId === v._id;
          return (
            <div key={v._id} className="card overflow-hidden flex flex-col">
              <Link to={`/vehicles/${v._id}`} className="relative aspect-[16/10] bg-secondary-100">
                <img src={v.images?.[0] || FALLBACK_CAR_IMAGE} alt={v.title} className={cn('w-full h-full object-cover', !v.availability && 'grayscale opacity-70')} />
                <span className={cn('absolute top-3 left-3 badge shadow-sm', v.status === 'rejected' ? 'bg-red-600 text-white' : v.availability ? 'bg-accent-600 text-white' : 'bg-secondary-800 text-white')}>
                  {v.status === 'rejected' ? tx('Refuzuar nga admin', 'Rejected by admin') : v.availability ? tx('Aktive në kërkim', 'Live') : tx('E fshehur', 'Hidden')}
                </span>
              </Link>
              <div className="p-4 flex-1 flex flex-col">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-bold truncate">{v.title}</p>
                    <p className="text-sm text-secondary-500">{formatPrice(v.dailyPrice)} / {tx('ditë', 'day')} · {v.location}</p>
                  </div>
                  {v.rating > 0 && <span className="badge bg-secondary-100 text-secondary-700"><Star className="w-3 h-3 fill-amber-400 text-amber-400" />{v.rating.toFixed(1)}</span>}
                </div>
                <div className="grid grid-cols-2 gap-2 mt-3 text-xs">
                  <div className="rounded-lg bg-secondary-50 px-3 py-2"><p className="text-secondary-500">{tx('Rezervime aktive', 'Open bookings')}</p><p className="font-bold text-sm">{upcoming}</p></div>
                  <div className="rounded-lg bg-secondary-50 px-3 py-2"><p className="text-secondary-500">{tx('Fituar', 'Earned')}</p><p className="font-bold text-sm">{formatPrice(earned)}</p></div>
                </div>
                <div className="flex gap-2 mt-4 pt-4 border-t border-gray-100 mt-auto">
                  <Link to={`/vehicles/${v._id}/edit`} className="btn-outline px-3 py-1.5 text-sm rounded-lg flex-1"><Pencil className="w-4 h-4" />{tx('Ndrysho', 'Edit')}</Link>
                  <Button size="sm" variant="outline" className="flex-1" loading={busy} onClick={() => toggleAvailability(v)}>
                    {v.availability ? <><EyeOff className="w-4 h-4" />{tx('Fshih', 'Hide')}</> : <><Eye className="w-4 h-4" />{tx('Shfaq', 'Show')}</>}
                  </Button>
                  <Button size="sm" variant="ghost" className="text-red-600 hover:bg-red-50 px-2.5" aria-label={tx('Fshi', 'Delete')} onClick={() => setAction({ kind: 'delete', vehicle: v })}><Trash2 className="w-4 h-4" /></Button>
                </div>
              </div>
            </div>
          );
        })}
        <Link to="/list-vehicle" className="card border-dashed border-2 border-gray-200 flex flex-col items-center justify-center p-8 text-secondary-500 hover:border-primary-300 hover:text-primary-600 min-h-[260px]">
          <Plus className="w-8 h-8 mb-2" />
          <span className="font-semibold">{tx('Shto makinë tjetër', 'Add another car')}</span>
        </Link>
      </div>
    );
  };

  const list = tab === 'fleet' ? [] : groups[tab];
  const emptyText: Record<Exclude<Tab, 'fleet'>, string> = {
    requests: tx('Asnjë kërkesë e re. Do t\'ju njoftojmë sapo të vijë një.', 'No new requests. We will notify you as soon as one arrives.'),
    upcoming: tx('Asnjë rezervim i pranuar për ditët në vijim.', 'No accepted bookings coming up.'),
    active: tx('Asnjë makinë nuk është në qira tani.', 'No cars are on rent right now.'),
    history: tx('Ende pa histori qiraje.', 'No rental history yet.'),
  };

  return (
    <div className="min-h-screen bg-surface">
      <div className="container-page py-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">{tx('Paneli i pronarit', 'Host panel')}</h1>
            <p className="text-secondary-500 mt-1">{tx('Pranoni kërkesat, dorëzoni makinat dhe ndiqni fitimet.', 'Accept requests, hand over cars and track your earnings.')}</p>
          </div>
          <Link to="/list-vehicle" className="btn-primary"><Plus className="w-4 h-4" />{tx('Shto makinë', 'Add a car')}</Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
          {[
            { label: tx('Kërkesa në pritje', 'Pending requests'), value: groups.requests.length, icon: Inbox, color: 'text-amber-600 bg-amber-50', onClick: () => setTab('requests') },
            { label: tx('Në qira tani', 'On rent now'), value: `${stats.onRent} / ${vehicles.length}`, icon: KeyRound, color: 'text-primary-600 bg-primary-50', onClick: () => setTab('active') },
            { label: tx('Fituar këtë muaj', 'Earned this month'), value: formatPrice(stats.month), icon: TrendingUp, color: 'text-accent-600 bg-accent-50' },
            { label: tx('Për t\'u arkëtuar', 'To be collected'), value: formatPrice(stats.expected), icon: Wallet, color: 'text-violet-600 bg-violet-50', hint: tx(`Gjithsej fituar: ${formatPrice(stats.total)}`, `All-time: ${formatPrice(stats.total)}`) },
          ].map((s) => (
            <button key={s.label} onClick={s.onClick} disabled={!s.onClick} className="card p-4 text-left disabled:cursor-default enabled:hover:shadow-soft-md">
              <span className={cn('w-9 h-9 rounded-xl flex items-center justify-center mb-2', s.color)}><s.icon className="w-4 h-4" /></span>
              <p className="text-xl font-extrabold">{s.value}</p>
              <p className="text-xs text-secondary-500">{s.label}</p>
              {s.hint && <p className="text-[11px] text-secondary-400 mt-0.5">{s.hint}</p>}
            </button>
          ))}
        </div>

        <div className="flex gap-1 border-b border-gray-200 mb-6 overflow-x-auto scrollbar-hide">
          {tabs.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)} className={cn(tab === t.id ? 'tab-active' : 'tab', 'flex items-center gap-1.5')}>
              <t.icon className="w-4 h-4" />{t.label}
              {t.count > 0 && <span className={cn('px-1.5 py-0.5 rounded-md text-[11px]', t.alert ? 'bg-amber-500 text-white' : tab === t.id ? 'bg-primary-100 text-primary-700' : 'bg-secondary-100 text-secondary-500')}>{t.count}</span>}
            </button>
          ))}
        </div>

        {error && (
          <div className="card p-4 mb-4 text-sm text-red-700 bg-red-50 border-red-100 flex items-center justify-between">
            {error} <Button size="sm" variant="outline" onClick={load}>{tx('Provo përsëri', 'Retry')}</Button>
          </div>
        )}

        {tab === 'fleet' ? renderFleet() : list.length === 0 ? (
          <div className="card">
            <EmptyState
              icon={<Inbox className="w-12 h-12" />}
              title={emptyText[tab]}
              action={vehicles.length === 0 ? <Link to="/list-vehicle" className="btn-primary"><Plus className="w-4 h-4" />{tx('Listo makinën', 'List your car')}</Link> : undefined}
            />
          </div>
        ) : (
          <div className="space-y-4">{list.map(renderBooking)}</div>
        )}
      </div>

      <ConfirmDialog
        isOpen={action?.kind === 'decline' || action?.kind === 'cancel'}
        title={action?.kind === 'decline' ? tx('Refuzo kërkesën?', 'Decline request?') : tx('Anulo rezervimin e pranuar?', 'Cancel accepted booking?')}
        message={action && 'booking' in action && (
          <>
            {action.booking.user?.firstName} · {action.booking.vehicle?.title} · {formatDateRange(action.booking.startDate, action.booking.endDate)}.
            {action.kind === 'cancel' && <> {tx('Klienti mbështetet te ky rezervim — anulojeni vetëm nëse është e domosdoshme.', 'The renter is counting on this — cancel only if necessary.')}</>}
            {action.booking.paymentStatus === 'paid' && <> {tx('Pagesa do t\'i rimbursohet klientit.', 'The renter will be refunded.')}</>}
          </>
        )}
        reasonLabel={tx('Arsyeja (klienti do ta shohë)', 'Reason (the renter will see it)')}
        confirmLabel={action?.kind === 'decline' ? tx('Refuzo', 'Decline') : tx('Anulo rezervimin', 'Cancel booking')}
        variant="danger"
        loading={!!busyId}
        onConfirm={confirmAction}
        onClose={() => setAction(null)}
      />

      <Modal isOpen={action?.kind === 'complete'} onClose={() => setAction(null)} title={tx('Përfundo qiranë', 'Complete rental')} size="sm">
        {action?.kind === 'complete' && (
          <div className="space-y-4">
            <p className="text-sm text-secondary-600">{tx('Konfirmoni që makina u kthye', 'Confirm the car was returned')}: <b>{action.booking.vehicle?.title}</b>.</p>
            {action.booking.paymentStatus !== 'paid' && (
              action.booking.paymentMethod === 'cash' ? (
                <label className="flex items-center gap-3 p-3 rounded-xl border border-gray-200 cursor-pointer">
                  <input type="checkbox" checked={cashReceived} onChange={(e) => setCashReceived(e.target.checked)} className="w-4 h-4 rounded text-accent-600" />
                  <span className="text-sm"><Banknote className="w-4 h-4 inline mr-1 text-accent-600" />{tx('Mora pagesën cash', 'I received the cash payment')} ({formatPrice(action.booking.totalPrice)})</span>
                </label>
              ) : (
                <p className="text-sm text-amber-700 bg-amber-50 rounded-xl p-3"><CreditCard className="w-4 h-4 inline mr-1" />{tx('Klienti nuk ka paguar ende me kartë.', 'The renter has not paid by card yet.')}</p>
              )
            )}
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => setAction(null)}>{tx('Kthehu', 'Back')}</Button>
              <Button variant="success" className="flex-1" loading={!!busyId} onClick={() => confirmAction('')}>{tx('Përfundo', 'Complete')}</Button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={action?.kind === 'delete'}
        title={tx('Fshi makinën?', 'Delete car?')}
        message={action?.kind === 'delete' && (
          <>{tx('Kjo e heq', 'This permanently removes')} <b>{action.vehicle.title}</b> {tx('përgjithmonë. Kërkesat në pritje do të refuzohen. Nëse doni vetëm ta ndalni përkohësisht, përdorni "Fshih".', 'Pending requests will be declined. To pause it temporarily, use "Hide" instead.')}</>
        )}
        confirmLabel={tx('Fshi përgjithmonë', 'Delete permanently')}
        variant="danger"
        loading={!!busyId}
        onConfirm={confirmAction}
        onClose={() => setAction(null)}
      />
    </div>
  );
}
