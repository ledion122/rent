import { Link } from 'react-router-dom';
import { Facebook, Instagram, Linkedin, Mail, Phone, MapPin } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { Logo, BRAND } from '@/components/brand/Logo';

export default function Footer() {
  const { t, tx } = useLanguage();

  const columns = [
    {
      title: t('footer.quickLinks'),
      links: [
        { label: tx('Gjej makinë', 'Find a car'), path: '/search' },
        { label: tx('Jep makinën me qira', 'List your car'), path: '/list-vehicle' },
        { label: tx('Rezervimet e mia', 'My trips'), path: '/dashboard' },
        { label: tx('Paneli i pronarit', 'Host panel'), path: '/owner-dashboard' },
      ],
    },
    {
      title: t('footer.categories'),
      links: ['economy', 'compact', 'suv', 'luxury', 'van'].map((c) => ({
        label: t(`category.${c}` as never),
        path: `/search?category=${c}`,
      })),
    },
    {
      title: tx('Mbështetja', 'Support'),
      links: [
        { label: tx('Shkarko aplikacionin', 'Download the app'), path: '/download' },
        { label: t('footer.faq'), path: '/help' },
        { label: tx('Asistenti', 'Assistant'), path: '/ai-assistant' },
        { label: t('footer.terms'), path: '/terms' },
        { label: t('footer.privacy'), path: '/privacy' },
      ],
    },
  ];

  const socials = [
    { icon: Facebook, href: 'https://facebook.com', label: 'Facebook' },
    { icon: Instagram, href: 'https://instagram.com', label: 'Instagram' },
    { icon: Linkedin, href: 'https://linkedin.com', label: 'LinkedIn' },
  ];

  return (
    <footer className="bg-secondary-900 text-white pb-20 lg:pb-0">
      <div className="container-page py-12 sm:py-16">
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1.2fr] gap-x-6 gap-y-10">
          <div className="col-span-2 md:col-span-4 lg:col-span-1 space-y-4">
            <Link to="/" aria-label={BRAND.name}><Logo light /></Link>
            <p className="text-secondary-400 text-sm leading-relaxed max-w-sm">{t('footer.description')}</p>
            <div className="flex gap-2">
              {socials.map((s) => (
                <a key={s.label} href={s.href} target="_blank" rel="noreferrer" aria-label={s.label} className="w-10 h-10 rounded-xl bg-secondary-800 flex items-center justify-center hover:bg-primary-600 transition-colors">
                  <s.icon className="w-4 h-4" />
                </a>
              ))}
            </div>
          </div>

          {columns.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h3 className="font-semibold mb-4 text-sm uppercase tracking-wide text-white/90">{col.title}</h3>
              <ul className="space-y-2.5">
                {col.links.map((link) => (
                  <li key={link.path}>
                    <Link to={link.path} className="text-secondary-400 text-sm hover:text-white transition-colors">{link.label}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <div className="col-span-2 md:col-span-1">
            <h3 className="font-semibold mb-4 text-sm uppercase tracking-wide text-white/90">{t('footer.contact')}</h3>
            <ul className="space-y-2.5 text-sm text-secondary-400">
              <li className="flex items-center gap-2"><MapPin className="w-4 h-4 text-primary-400 flex-shrink-0" /> Prishtinë, Kosovë</li>
              <li><a href={`tel:${BRAND.phone.replace(/\s/g, '')}`} className="flex items-center gap-2 hover:text-white"><Phone className="w-4 h-4 text-primary-400 flex-shrink-0" /> {BRAND.phone}</a></li>
              <li><a href={`mailto:${BRAND.email}`} className="flex items-center gap-2 hover:text-white break-all"><Mail className="w-4 h-4 text-primary-400 flex-shrink-0" /> {BRAND.email}</a></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-secondary-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-secondary-500">
          <p>&copy; {new Date().getFullYear()} {BRAND.name}. {t('footer.rights')}</p>
          <p>{tx('Bërë me ❤ në Kosovë', 'Made with ❤ in Kosovo')}</p>
        </div>
      </div>
    </footer>
  );
}
