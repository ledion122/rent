import { Link } from 'react-router-dom';
import { FileText, Lock } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { BRAND } from '@/components/brand/Logo';
import { cn } from '@/lib/utils';

type Section = { h: string; p: string };

export default function Legal({ kind }: { kind: 'terms' | 'privacy' }) {
  const { tx } = useLanguage();
  const isTerms = kind === 'terms';
  const title = isTerms ? tx('Kushtet e përdorimit', 'Terms of service') : tx('Politika e privatësisë', 'Privacy policy');

  const terms: Section[] = [
    { h: tx('1. Rreth platformës', '1. About the platform'), p: tx(`${BRAND.name} lidh pronarët e makinave (individë dhe kompani) me klientët që duan të marrin makinë me qira. ${BRAND.name} nuk është pronar i makinave dhe nuk është palë në kontratën e qirasë.`, `${BRAND.name} connects car owners (individuals and companies) with renters. ${BRAND.name} does not own the cars and is not a party to the rental contract.`) },
    { h: tx('2. Llogaria', '2. Your account'), p: tx('Duhet të keni të paktën 18 vjeç dhe të jepni të dhëna të sakta. Jeni përgjegjës për ruajtjen e fjalëkalimit tuaj.', 'You must be at least 18 and provide accurate details. You are responsible for keeping your password safe.') },
    { h: tx('3. Rezervimet', '3. Bookings'), p: tx('Kërkesa bëhet rezervim vetëm kur pronari e pranon. Çmimi final shfaqet para dërgimit të kërkesës.', 'A request becomes a booking only once the owner accepts it. The final price is shown before you send the request.') },
    { h: tx('4. Pagesat dhe anulimet', '4. Payments and cancellations'), p: tx('Pagesat me kartë përpunohen nga Stripe. Anulimi është falas para marrjes së makinës, përveç nëse pronari ka vendosur ndryshe në listim.', 'Card payments are processed by Stripe. Cancelling is free before pickup unless the owner states otherwise in the listing.') },
    { h: tx('5. Detyrimet e pronarëve', '5. Owner obligations'), p: tx('Pronarët garantojnë që makina është e regjistruar, e siguruar dhe në gjendje teknike të rregullt.', 'Owners guarantee the car is registered, insured and roadworthy.') },
    { h: tx('6. Vlerësimet', '6. Reviews'), p: tx('Vetëm klientët që e kanë përfunduar qiranë mund të lënë vlerësim. Vlerësimet fyese hiqen.', 'Only renters who completed a rental can leave a review. Abusive reviews are removed.') },
  ];

  const privacy: Section[] = [
    { h: tx('Çfarë mbledhim', 'What we collect'), p: tx('Emrin, email-in, numrin e telefonit, fotot e makinave dhe historikun e rezervimeve. Të dhënat e kartës nuk ruhen te ne — ato i përpunon Stripe.', 'Your name, email, phone number, car photos and booking history. Card details are never stored by us — Stripe processes them.') },
    { h: tx('Pse i përdorim', 'Why we use it'), p: tx('Për të krijuar llogarinë, për të lidhur klientët me pronarët, për njoftime për rezervimet dhe për siguri.', 'To run your account, connect renters with owners, send booking notifications and keep the platform safe.') },
    { h: tx('Me kë i ndajmë', 'Who we share it with'), p: tx('Vetëm me palën tjetër të rezervimit (emri dhe telefoni) dhe me ofruesit tanë teknikë (hostimi, email, pagesat). Nuk i shesim të dhënat.', 'Only with the other party of a booking (name and phone) and our technical providers (hosting, email, payments). We never sell your data.') },
    { h: tx('Të drejtat tuaja', 'Your rights'), p: tx(`Mund të kërkoni kopje, korrigjim ose fshirje të të dhënave duke shkruar te ${BRAND.email}.`, `You can request a copy, correction or deletion of your data by writing to ${BRAND.email}.`) },
    { h: tx('Cookies dhe ruajtja lokale', 'Cookies and local storage'), p: tx('Përdorim vetëm ruajtje të domosdoshme për kyçjen dhe preferencën e gjuhës. Nuk përdorim cookies reklamuese.', 'We only use storage required for sign-in and your language preference. No advertising cookies.') },
  ];

  const sections = isTerms ? terms : privacy;
  const Icon = isTerms ? FileText : Lock;

  return (
    <div className="container-page py-10 sm:py-16">
      <div className="max-w-3xl mx-auto">
        <div className="flex gap-2 mb-8">
          <Link to="/terms" className={cn(isTerms ? 'chip-on' : 'chip-off')}>{tx('Kushtet', 'Terms')}</Link>
          <Link to="/privacy" className={cn(!isTerms ? 'chip-on' : 'chip-off')}>{tx('Privatësia', 'Privacy')}</Link>
        </div>
        <span className="w-12 h-12 rounded-2xl bg-primary-50 text-primary-600 flex items-center justify-center mb-4"><Icon className="w-6 h-6" /></span>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">{title}</h1>
        <p className="text-secondary-500 mt-2 text-sm">{tx('Përditësuar më', 'Last updated')}: 11.12.2026</p>
        <div className="card p-6 sm:p-10 mt-8 space-y-7">
          {sections.map((s) => (
            <section key={s.h}>
              <h2 className="font-bold text-lg">{s.h}</h2>
              <p className="text-secondary-600 mt-2 leading-relaxed">{s.p}</p>
            </section>
          ))}
        </div>
        <p className="text-sm text-secondary-500 mt-6">
          {tx('Pyetje?', 'Questions?')} <Link to="/help" className="text-primary-600 font-semibold hover:underline">{tx('Qendra e ndihmës', 'Help centre')}</Link>
        </p>
      </div>
    </div>
  );
}
