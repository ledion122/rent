import { CheckCircle2, Clock, PlayCircle, XCircle, Flag, Wallet, AlertCircle, RotateCcw } from 'lucide-react';
import { Badge } from '@/components/ui';
import { useLanguage } from '@/contexts/LanguageContext';
import { BookingStatus, PaymentStatus } from '@/types';

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  const { tx } = useLanguage();
  switch (status) {
    case 'pending':
      return <Badge variant="warning"><Clock className="w-3 h-3" />{tx('Në pritje të pronarit', 'Awaiting owner')}</Badge>;
    case 'confirmed':
      return <Badge variant="accent"><CheckCircle2 className="w-3 h-3" />{tx('E pranuar', 'Confirmed')}</Badge>;
    case 'active':
      return <Badge variant="primary"><PlayCircle className="w-3 h-3" />{tx('Në qira tani', 'On rent now')}</Badge>;
    case 'completed':
      return <Badge><Flag className="w-3 h-3" />{tx('E përfunduar', 'Completed')}</Badge>;
    case 'cancelled':
      return <Badge variant="danger"><XCircle className="w-3 h-3" />{tx('E anuluar', 'Cancelled')}</Badge>;
    default:
      return null;
  }
}

export function PaymentBadge({ status, method }: { status: PaymentStatus; method?: string }) {
  const { tx } = useLanguage();
  const how = method === 'card' ? tx('kartë', 'card') : tx('cash', 'cash');
  if (status === 'paid') return <Badge variant="accent"><Wallet className="w-3 h-3" />{tx('Paguar', 'Paid')} · {how}</Badge>;
  if (status === 'refunded') return <Badge><RotateCcw className="w-3 h-3" />{tx('Rimbursuar', 'Refunded')}</Badge>;
  return <Badge variant="default"><AlertCircle className="w-3 h-3" />{tx('Pa paguar', 'Unpaid')} · {how}</Badge>;
}

/** Short explanation of what happens next, shown on booking cards. */
export function nextStepText(status: BookingStatus, role: 'renter' | 'owner', tx: (sq: string, en: string) => string): string {
  if (role === 'renter') {
    return {
      pending: tx('Pronari do ta shqyrtojë kërkesën. Do të njoftoheni sapo ta pranojë.', 'The owner will review your request. You will be notified once accepted.'),
      confirmed: tx('Gati! Merreni automjetin në datën e marrjes.', 'All set! Pick up the car on the start date.'),
      active: tx('Kthejeni automjetin në datën e kthimit.', 'Return the car on the end date.'),
      completed: tx('Faleminderit! Lini një vlerësim për të ndihmuar të tjerët.', 'Thank you! Leave a review to help others.'),
      cancelled: '',
    }[status];
  }
  return {
    pending: tx('Pranojeni ose refuzojeni kërkesën.', 'Accept or decline this request.'),
    confirmed: tx('Kur t\'ia dorëzoni çelësat klientit, shtypni "Dorëzo automjetin".', 'When you hand over the keys, press "Hand over".'),
    active: tx('Kur automjeti të kthehet, shtypni "Automjeti u kthye".', 'When the car is returned, press "Car returned".'),
    completed: '',
    cancelled: '',
  }[status];
}
