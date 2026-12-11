import { LogoMark } from '@/components/brand/Logo';

/** Shown while a lazily loaded page is downloading. */
export function PageLoader({ fullScreen = false }: { fullScreen?: boolean }) {
  return (
    <div className={fullScreen ? 'min-h-screen flex items-center justify-center bg-surface' : 'min-h-[60vh] flex items-center justify-center'}>
      <div className="flex flex-col items-center gap-4" role="status" aria-label="Loading">
        <LogoMark className="w-12 h-12 animate-pulse-soft" />
        <div className="w-24 h-1 rounded-full bg-secondary-100 overflow-hidden">
          <div className="h-full w-1/3 bg-primary-500 rounded-full animate-[loader_1s_ease-in-out_infinite]" />
        </div>
      </div>
    </div>
  );
}

export default PageLoader;
