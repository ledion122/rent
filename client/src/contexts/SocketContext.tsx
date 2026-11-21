import { createContext, useContext, useEffect, useState, useCallback, ReactNode } from 'react';
import { io, Socket } from 'socket.io-client';
import toast from 'react-hot-toast';
import { useAuth } from './AuthContext';
import { API_ORIGIN, tokenStore } from '@/services/api';
import { notificationService } from '@/services/notificationService';
import { INotification } from '@/types';

interface SocketContextType {
  socket: Socket | null;
  notifications: INotification[];
  unreadCount: number;
  /** Increments whenever a booking-related notification arrives, so pages can refetch. */
  bookingVersion: number;
  markAllRead: () => Promise<void>;
  markRead: (id: string) => Promise<void>;
  reload: () => Promise<void>;
}

const SocketContext = createContext<SocketContextType>({
  socket: null,
  notifications: [],
  unreadCount: 0,
  bookingVersion: 0,
  markAllRead: async () => {},
  markRead: async () => {},
  reload: async () => {},
});

export function SocketProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [notifications, setNotifications] = useState<INotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [bookingVersion, setBookingVersion] = useState(0);

  const reload = useCallback(async () => {
    try {
      const { data } = await notificationService.getAll();
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // notifications are non-critical
    }
  }, []);

  useEffect(() => {
    if (!user) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    reload();

    const s = io(API_ORIGIN || '/', {
      withCredentials: true,
      auth: { token: tokenStore.get() },
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
    });

    s.on('notification', (n: INotification) => {
      setNotifications((prev) => [n, ...prev].slice(0, 50));
      setUnreadCount((c) => c + 1);
      if (n.type === 'booking' || n.type === 'payment') setBookingVersion((v) => v + 1);
      toast(n.title, { icon: '🔔' });
    });

    setSocket(s);
    // Fallback for hosts without websockets (e.g. serverless): poll every minute.
    const poll = window.setInterval(reload, 60000);

    return () => {
      window.clearInterval(poll);
      s.close();
      setSocket(null);
    };
  }, [user?._id, reload]); // eslint-disable-line react-hooks/exhaustive-deps

  const markAllRead = useCallback(async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnreadCount(0);
    try { await notificationService.markAllAsRead(); } catch { /* ignore */ }
  }, []);

  const markRead = useCallback(async (id: string) => {
    setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, read: true } : n)));
    setUnreadCount((c) => Math.max(0, c - 1));
    try { await notificationService.markAsRead(id); } catch { /* ignore */ }
  }, []);

  return (
    <SocketContext.Provider value={{ socket, notifications, unreadCount, bookingVersion, markAllRead, markRead, reload }}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  return useContext(SocketContext);
}
