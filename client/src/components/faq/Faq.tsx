import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { cn } from '@/lib/utils';

export type Faq = { q: string; a: string; group: 'renter' | 'owner' | 'account' };

export function useFaqs(): Faq[] {
  const { tx } = useLanguage();
  return [
    { group: 'renter', q: tx('Si rezervoj një makinë?', 'How do I book a car?'), a: tx('Kërko sipas qytetit dhe datave, hap makinën që të pëlqen dhe dërgo kërkesën. Pronari e pranon ose refuzon dhe ti merr njoftim menjëherë.', 'Search by city and dates, open the car you like and send a request. The owner accepts or declines and you are notified instantly.') },
    { group: 'renter', q: tx('A duhet të paguaj paraprakisht?', 'Do I need to pay upfront?'), a: tx('Jo. Mund të paguash me kartë online pasi pronari e pranon kërkesën, ose me para në dorë kur e merr makinën.', 'No. You can pay by card online once the owner accepts, or in cash when you pick up the car.') },
    { group: 'renter', q: tx('Si e anuloj një rezervim?', 'How do I cancel a booking?'), a: tx('Te "Rezervimet e mia" zgjidh rezervimin dhe shtyp "Anulo". Anulimi është falas para marrjes së makinës.', 'In "My trips" pick the booking and press "Cancel". Cancelling is free before pickup.') },
    { group: 'renter', q: tx('Çfarë dokumentesh më duhen?', 'What documents do I need?'), a: tx('Patentë shoferi të vlefshme dhe një dokument identifikimi. Disa pronarë kërkojnë depozitë, që shihet në faqen e makinës.', 'A valid driving licence and an ID. Some owners ask for a deposit, shown on the car page.') },
    { group: 'owner', q: tx('Sa kushton listimi i makinës?', 'How much does listing cost?'), a: tx('Listimi është falas. Ti vendos çmimin ditor, zbritjet për javë/muaj dhe datat kur makina është e lirë.', 'Listing is free. You set the daily price, weekly/monthly discounts and the dates the car is available.') },
    { group: 'owner', q: tx('A mund të refuzoj një kërkesë?', 'Can I decline a request?'), a: tx('Po. Çdo kërkesë vjen te "Paneli i pronarit" dhe ti vendos kë pranon.', 'Yes. Every request lands in your "Host panel" and you decide who to accept.') },
    { group: 'owner', q: tx('Si i marr pagesat?', 'How do I get paid?'), a: tx('Pagesat me kartë kalojnë përmes Stripe; pagesat cash i merr direkt nga klienti. Fitimet i sheh në panel.', 'Card payments go through Stripe; cash payments you collect directly. Earnings are shown in your panel.') },
    { group: 'account', q: tx('Kam harruar fjalëkalimin', 'I forgot my password'), a: tx('Në faqen e kyçjes shtyp "Ke harruar fjalëkalimin?" dhe ndiq lidhjen që të vjen me email.', 'On the login page press "Forgot password?" and follow the link sent to your email.') },
    { group: 'account', q: tx('Si e ndryshoj gjuhën?', 'How do I change the language?'), a: tx('Shtyp butonin SQ/EN lart në menu ose te Cilësimet.', 'Press the SQ/EN button in the top menu or go to Settings.') },
  ];
}

export function FaqList({ items, className }: { items: Faq[]; className?: string }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className={cn('divide-y divide-gray-100 card overflow-hidden', className)}>
      {items.map((f, i) => (
        <div key={f.q}>
          <button
            onClick={() => setOpen(open === i ? null : i)}
            aria-expanded={open === i}
            className="w-full flex items-center justify-between gap-4 text-left px-5 sm:px-6 py-4 sm:py-5 font-semibold hover:bg-secondary-50/60 transition-colors"
          >
            {f.q}
            <ChevronDown className={cn('w-5 h-5 text-secondary-400 flex-shrink-0 transition-transform', open === i && 'rotate-180')} />
          </button>
          {open === i && <p className="px-5 sm:px-6 pb-5 -mt-1 text-secondary-600 text-sm leading-relaxed animate-fade-in">{f.a}</p>}
        </div>
      ))}
    </div>
  );
}
