import { useId } from 'react';
import { cn } from '@/lib/utils';

export const BRAND = {
  name: 'Rrugo',
  domain: 'rrugo.app',
  email: 'info@rrugo.app',
  phone: '+383 44 000 000',
  taglineSq: 'Makina me qira kudo në Kosovë',
  taglineEn: 'Car rentals anywhere in Kosovo',
} as const;

/** The Rrugo mark: a winding road inside a rounded tile. */
export function LogoMark({ className }: { className?: string }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 32 32" className={cn('w-9 h-9 flex-shrink-0', className)} aria-hidden="true">
      <defs>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#3B82F6" />
          <stop offset="1" stopColor="#1D4ED8" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill={`url(#g${id})`} />
      <path d="M9.5 26c0-7.5 13-7.5 13-14.5 0-2-.6-3.6-1.6-5" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
      <path d="M9.5 26c0-7.5 13-7.5 13-14.5 0-2-.6-3.6-1.6-5" fill="none" stroke="#1D4ED8" strokeWidth="1.4" strokeLinecap="round" strokeDasharray="2.2 2.6" />
      <circle cx="24.5" cy="7.5" r="2.6" fill="#34D399" stroke="#fff" strokeWidth="1.2" />
    </svg>
  );
}

export function Logo({ light = false, className }: { light?: boolean; className?: string }) {
  return (
    <span className={cn('flex items-center gap-2', className)}>
      <LogoMark />
      <span className={cn('text-xl font-extrabold tracking-tight', light ? 'text-white' : 'text-secondary-900')}>
        Rrug<span className="text-primary-500">o</span>
      </span>
    </span>
  );
}

export default Logo;
