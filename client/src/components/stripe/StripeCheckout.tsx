import { useEffect, useState } from 'react';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import { Lock, Banknote } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button, LoadingSpinner } from '@/components/ui';
import { paymentService } from '@/services/paymentService';
import { formatPrice, getErrorMessage } from '@/lib/utils';
import { useLanguage } from '@/contexts/LanguageContext';

const stripeKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY as string | undefined;
const stripePromise = stripeKey && !stripeKey.includes('placeholder') ? loadStripe(stripeKey) : null;

function CheckoutForm({ bookingId, amount, onPaid, onClose }: { bookingId: string; amount: number; onPaid: () => void; onClose: () => void }) {
  const stripe = useStripe();
  const elements = useElements();
  const { tx } = useLanguage();
  const [processing, setProcessing] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;
    setProcessing(true);

    const { error, paymentIntent } = await stripe.confirmPayment({ elements, redirect: 'if_required' });

    if (error) {
      toast.error(error.message || tx('Pagesa dështoi', 'Payment failed'));
      setProcessing(false);
      return;
    }

    if (paymentIntent?.status === 'succeeded') {
      try {
        await paymentService.confirmPayment(bookingId, 'card');
        toast.success(tx('Pagesa u krye me sukses!', 'Payment successful!'));
        onPaid();
      } catch (err) {
        toast.error(getErrorMessage(err, tx('Pagesa u krye, por konfirmimi vonohet. Rifreskoni pas pak.', 'Payment went through but confirmation is delayed. Refresh shortly.')));
      }
    }
    setProcessing(false);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <PaymentElement />
      <div className="flex gap-2">
        <Button variant="outline" className="flex-1" onClick={onClose} disabled={processing}>{tx('Anulo', 'Cancel')}</Button>
        <Button type="submit" className="flex-1" loading={processing} disabled={!stripe}>
          <Lock className="w-4 h-4" /> {tx('Paguaj', 'Pay')} {formatPrice(amount)}
        </Button>
      </div>
    </form>
  );
}

interface Props {
  bookingId: string;
  amount: number;
  onPaid: () => void;
  onClose: () => void;
}

/** Creates (or reuses) a payment intent for a confirmed booking and shows the card form. */
export default function StripeCheckout({ bookingId, amount, onPaid, onClose }: Props) {
  const { tx } = useLanguage();
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'unavailable' | 'error'>('loading');
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    paymentService
      .createPaymentIntent(bookingId)
      .then(({ data }) => {
        if (!alive) return;
        if (!data.clientSecret || !stripePromise) setState('unavailable');
        else {
          setClientSecret(data.clientSecret);
          setState('ready');
        }
      })
      .catch((err) => {
        if (!alive) return;
        setError(getErrorMessage(err));
        setState('error');
      });
    return () => { alive = false; };
  }, [bookingId]);

  if (state === 'loading') return <LoadingSpinner className="py-10" />;

  if (state === 'unavailable' || state === 'error') {
    return (
      <div className="space-y-4 text-center">
        <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto"><Banknote className="w-6 h-6" /></div>
        <p className="text-sm text-secondary-600">
          {state === 'error' ? error : tx('Pagesa online nuk është aktive ende. Paguani cash te pronari kur ta merrni makinën.', 'Online payment is not active yet. Pay the owner in cash at pick-up.')}
        </p>
        <Button variant="outline" className="w-full" onClick={onClose}>{tx('Në rregull', 'OK')}</Button>
      </div>
    );
  }

  return (
    <Elements stripe={stripePromise} options={{ clientSecret: clientSecret!, appearance: { theme: 'stripe', variables: { colorPrimary: '#2563EB', borderRadius: '12px' } } }}>
      <CheckoutForm bookingId={bookingId} amount={amount} onPaid={onPaid} onClose={onClose} />
    </Elements>
  );
}
