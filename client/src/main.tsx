import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, HashRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { MotionConfig } from 'framer-motion';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { AuthProvider } from '@/contexts/AuthContext';
import { SocketProvider } from '@/contexts/SocketContext';
import ErrorBoundary from '@/components/system/ErrorBoundary';
import OfflineBanner from '@/components/system/OfflineBanner';
import App from './App';
import './index.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

// Packaged desktop/mobile apps load from file:// or capacitor://, where only hash URLs work.
const Router = import.meta.env.VITE_ROUTER === 'hash' ? HashRouter : BrowserRouter;
const isPhone = window.matchMedia('(max-width: 640px)').matches;

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <Router>
        <QueryClientProvider client={queryClient}>
          <LanguageProvider>
            <AuthProvider>
              <SocketProvider>
                <MotionConfig reducedMotion="user">
                  <OfflineBanner />
                  <App />
                </MotionConfig>
                <Toaster
                  position={isPhone ? 'top-center' : 'top-right'}
                  containerStyle={{ top: 'calc(16px + env(safe-area-inset-top))' }}
                  toastOptions={{
                    duration: 4000,
                    style: { background: '#0F172A', color: '#F8FAFC', borderRadius: '12px', maxWidth: '92vw' },
                  }}
                />
              </SocketProvider>
            </AuthProvider>
          </LanguageProvider>
        </QueryClientProvider>
      </Router>
    </ErrorBoundary>
  </React.StrictMode>
);
