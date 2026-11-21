import { useState } from 'react';
import { cn, initials } from '@/lib/utils';

interface AvatarProps {
  src?: string;
  alt?: string;
  firstName?: string;
  lastName?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const sizes = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-14 h-14 text-base',
  xl: 'w-24 h-24 text-2xl',
};

export function Avatar({ src, alt = '', firstName, lastName, size = 'md', className }: AvatarProps) {
  const [broken, setBroken] = useState(false);

  if (!src || broken) {
    return (
      <div
        className={cn(
          'rounded-full bg-gradient-to-br from-primary-100 to-primary-200 text-primary-700 font-bold flex items-center justify-center flex-shrink-0',
          sizes[size],
          className
        )}
        aria-label={alt}
      >
        {initials(firstName, lastName) || '?'}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setBroken(true)}
      className={cn('rounded-full object-cover flex-shrink-0', sizes[size], className)}
    />
  );
}
