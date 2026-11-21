import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Wallet } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { paymentService } from '@/services/paymentService';
import { FALLBACK_CAR_IMAGE, formatDateRange, formatPrice } from '@/lib/utils';
import { EmptyState, LoadingSpinner } from '@/components/ui';
import { PaymentBadge } from '@/components/booking/BookingStatusBadge';
import { IBooking } from '@/types';

/** Payment history for the renter. Paying happens from "My trips" once the owner accepts. */
export default function Payments() {
  const { tx } = useLanguage();
  const [items, setItems] = useState<IBooking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    paymentService.getHistory().then(({ data }) => setItems(data.payments || [])).catch(() => {}).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="min-h-[60vh] flex items-center justify-center"><LoadingSpinner size="lg" /></div>;

  const paid = items.filter((b) => b.paymentStatus === 'paid').reduce((s, b) => s + b.totalPrice, 0);
  const due = items.filter((b) => b.paymentStatus === 'pending' && ['confirmed', 'active'].includes(b.status)).reduce((s, b) => s + b.totalPrice, 0);

  return (
    <div className="min-h-screen bg-surface">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
        <h1 className="text-3xl font-extrabold tracking-tight">{tx('Pagesat', 'Payments')}</h1>
        <p className="text-secondary-500 mt-1 mb-6">{tx('Për të paguar një rezervim, hapni', 'To pay for a booking, open')} <Link to="/dashboard" className="text-primary-600 font-semibold hover:underline">{tx('Rezervimet e mia', 'My trips')}</Link>.</p>

        <div className="grid grid-cols-2 gap-3 mb-6">
          <div className="card p-4"><p className="text-xs text-secondary-500">{tx('Paguar gjithsej', 'Total paid')}</p><p className="text-xl font-extrabold">{formatPrice(paid)}</p></div>
          <div className="card p-4"><p className="text-xs text-secondary-500">{tx('Për t\'u paguar', 'Due')}</p><p className="text-xl font-extrabold">{formatPrice(due)}</p></div>
        </div>

        {items.length === 0 ? (
          <div className="card"><EmptyState icon={<Wallet className="w-12 h-12" />} title={tx('Ende pa pagesa', 'No payments yet')} /></div>
        ) : (
          <div className="card divide-y divide-gray-100">
            {items.map((b) => (
              <div key={b._id} className="flex items-center gap-4 p-4">
                <img src={b.vehicle?.images?.[0] || FALLBACK_CAR_IMAGE} alt="" className="w-14 h-11 rounded-lg object-cover bg-secondary-100" />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm truncate">{b.vehicle?.title || tx('Automjet', 'Car')}</p>
                  <p className="text-xs text-secondary-500">{formatDateRange(b.startDate, b.endDate)}</p>
                </div>
                <div className="text-right space-y-1">
                  <p className="font-bold">{formatPrice(b.totalPrice)}</p>
                  <PaymentBadge status={b.paymentStatus} method={b.paymentMethod} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
