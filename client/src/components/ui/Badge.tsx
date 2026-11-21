import { cn } from '@/lib/utils';

interface BadgeProps {
  variant?: 'default' | 'primary' | 'accent' | 'warning' | 'danger';
  children: React.ReactNode;
  className?: string;
}

const variants = {
  default: 'bg-secondary-100 text-secondary-700 ring-1 ring-inset ring-secondary-200',
  primary: 'badge-primary',
  accent: 'badge-accent',
  warning: 'badge-warning',
  danger: 'badge-danger',
};

export function Badge({ variant = 'default', children, className }: BadgeProps) {
  return <span className={cn('badge', variants[variant], className)}>{children}</span>;
}
