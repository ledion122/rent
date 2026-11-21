import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, CheckCheck } from 'lucide-react';
import { useSocket } from '@/contexts/SocketContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { cn, timeAgo } from '@/lib/utils';
import { INotification } from '@/types';


export default function NotificationBell() {
  const { notifications, unreadCount, markAllRead, markRead } = useSocket();
  const { tx } = useLanguage();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const openNotification = (n: INotification) => {
    if (!n.read) markRead(n._id);
    setOpen(false);
    navigate(n.link || '/dashboard');
  };

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="relative p-2 rounded-xl text-secondary-600 hover:bg-secondary-100 transition-colors"
        aria-label={tx('Njoftimet', 'Notifications')}
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="absolute right-0 mt-2 w-[22rem] max-w-[calc(100vw-2rem)] bg-white rounded-2xl shadow-soft-lg border border-gray-100 overflow-hidden"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
              <p className="font-bold text-sm">{tx('Njoftimet', 'Notifications')}</p>
              {unreadCount > 0 && (
                <button onClick={markAllRead} className="flex items-center gap-1 text-xs font-semibold text-primary-600 hover:underline">
                  <CheckCheck className="w-3.5 h-3.5" /> {tx('Shëno të lexuara', 'Mark all read')}
                </button>
              )}
            </div>
            <div className="max-h-96 overflow-auto">
              {notifications.length === 0 ? (
                <div className="py-10 text-center text-sm text-secondary-400">
                  <Bell className="w-8 h-8 mx-auto mb-2 opacity-40" />
                  {tx('Nuk keni njoftime', 'No notifications yet')}
                </div>
              ) : (
                notifications.map((n) => (
                  <button
                    key={n._id}
                    onClick={() => openNotification(n)}
                    className={cn(
                      'w-full text-left px-4 py-3 flex gap-3 hover:bg-secondary-50 transition-colors border-b border-gray-50 last:border-0',
                      !n.read && 'bg-primary-50/50'
                    )}
                  >
                    <span className={cn('mt-1.5 w-2 h-2 rounded-full flex-shrink-0', n.read ? 'bg-transparent' : 'bg-primary-500')} />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-secondary-900">{n.title}</span>
                      <span className="block text-xs text-secondary-500 mt-0.5 line-clamp-2">{n.message}</span>
                      <span className="block text-[11px] text-secondary-400 mt-1">{timeAgo(n.createdAt)}</span>
                    </span>
                  </button>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
