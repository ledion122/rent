import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ShieldCheck, CalendarCheck, Wallet } from 'lucide-react';
import { Logo, BRAND } from '@/components/brand/Logo';
import { useLanguage } from '@/contexts/LanguageContext';
import { usePageTitle } from '@/hooks/usePageTitle';

interface AuthShellProps {
  title: string;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
}

/** Shared two-column layout for login / register / password pages. */
export default function AuthShell({ title, subtitle, children }: AuthShellProps) {
  const { tx } = useLanguage();
  usePageTitle(title);
  const points = [
    { icon: CalendarCheck, text: tx('Rezervo në pak minuta, pa telefonata', 'Book in minutes, no phone calls') },
    { icon: ShieldCheck, text: tx('Anulim falas para marrjes së makinës', 'Free cancellation before pickup') },
    { icon: Wallet, text: tx('Paguaj me kartë ose cash në marrje', 'Pay by card or cash at pickup') },
  ];

  return (
    <div className="min-h-screen min-h-[100dvh] flex bg-white">
      <div className="hidden lg:flex w-[46%] bg-hero relative overflow-hidden">
        <img
          src="https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=1400&q=70"
          alt=""
          className="absolute inset-0 w-full h-full object-cover opacity-25"
        />
        <div className="relative z-10 flex flex-col justify-between p-14 w-full">
          <Link to="/"><Logo light /></Link>
          <div>
            <h2 className="text-4xl font-extrabold text-white leading-tight text-balance">
              {tx('Makina e duhur, në kohën e duhur, kudo në Kosovë.', 'The right car, at the right time, anywhere in Kosovo.')}
            </h2>
            <ul className="mt-8 space-y-4">
              {points.map((p) => (
                <li key={p.text} className="flex items-center gap-3 text-white/80">
                  <span className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center"><p.icon className="w-5 h-5" /></span>
                  {p.text}
                </li>
              ))}
            </ul>
          </div>
          <p className="text-white/40 text-sm">&copy; {new Date().getFullYear()} {BRAND.name}</p>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-5 sm:p-10 pt-[calc(1.25rem+env(safe-area-inset-top))] pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
          <Link to="/" className="lg:hidden flex justify-center mb-8"><Logo /></Link>
          <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
          {subtitle && <p className="text-secondary-500 mt-2">{subtitle}</p>}
          <div className="mt-8">{children}</div>
        </motion.div>
      </div>
    </div>
  );
}
