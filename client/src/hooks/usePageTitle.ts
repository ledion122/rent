import { useEffect } from 'react';
import { BRAND } from '@/components/brand/Logo';

/** Sets the browser / app window title for the current page. */
export function usePageTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} · ${BRAND.name}` : `${BRAND.name} — ${BRAND.taglineSq}`;
  }, [title]);
}
