import { useMemo, useState } from 'react';
import { FaqList, useFaqs, type Faq } from '@/components/faq/Faq';
import { Link } from 'react-router-dom';
import { Search, Mail, Phone, MessageCircle, LifeBuoy } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { BRAND } from '@/components/brand/Logo';

export default function Help() {
  const { tx } = useLanguage();
  const faqs = useFaqs();
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<'all' | Faq['group']>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return faqs.filter((f) => (group === 'all' || f.group === group) && (!q || (f.q + f.a).toLowerCase().includes(q)));
  }, [faqs, query, group]);

  const groups = [
    { key: 'all', label: tx('Të gjitha', 'All') },
    { key: 'renter', label: tx('Për klientët', 'Renters') },
    { key: 'owner', label: tx('Për pronarët', 'Owners') },
    { key: 'account', label: tx('Llogaria', 'Account') },
  ] as const;

  return (
    <div>
      <section className="bg-hero text-white">
        <div className="container-page py-14 sm:py-20 text-center">
          <span className="inline-flex w-14 h-14 rounded-2xl bg-white/10 items-center justify-center mb-5"><LifeBuoy className="w-7 h-7" /></span>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight">{tx('Si mund të ndihmojmë?', 'How can we help?')}</h1>
          <div className="relative max-w-xl mx-auto mt-8">
            <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-secondary-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={tx('Kërko në pyetje…', 'Search questions…')}
              className="input-field pl-12 py-3.5 text-base"
            />
          </div>
        </div>
      </section>

      <section className="container-page py-12 sm:py-16 grid lg:grid-cols-[1fr_320px] gap-10">
        <div className="min-w-0">
          <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1 mb-6">
            {groups.map((g) => (
              <button key={g.key} onClick={() => setGroup(g.key)} className={group === g.key ? 'chip-on' : 'chip-off'}>{g.label}</button>
            ))}
          </div>
          {filtered.length ? (
            <FaqList key={group + query} items={filtered} />
          ) : (
            <p className="card p-8 text-center text-secondary-500">{tx('Asnjë pyetje nuk përputhet.', 'No matching questions.')}</p>
          )}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 self-start">
          <div className="card p-6">
            <h2 className="font-bold text-lg">{tx('Na kontakto', 'Contact us')}</h2>
            <p className="text-sm text-secondary-500 mt-1">{tx('Përgjigjemi brenda 24 orëve.', 'We reply within 24 hours.')}</p>
            <div className="mt-5 space-y-2">
              <a href={`mailto:${BRAND.email}`} className="flex items-center gap-3 p-3 rounded-xl hover:bg-secondary-50 text-sm font-medium"><Mail className="w-5 h-5 text-primary-600" /> {BRAND.email}</a>
              <a href={`tel:${BRAND.phone.replace(/\s/g, '')}`} className="flex items-center gap-3 p-3 rounded-xl hover:bg-secondary-50 text-sm font-medium"><Phone className="w-5 h-5 text-primary-600" /> {BRAND.phone}</a>
              <Link to="/ai-assistant" className="flex items-center gap-3 p-3 rounded-xl hover:bg-secondary-50 text-sm font-medium"><MessageCircle className="w-5 h-5 text-primary-600" /> {tx('Bisedo me asistentin', 'Chat with the assistant')}</Link>
            </div>
          </div>
        </aside>
      </section>
    </div>
  );
}
