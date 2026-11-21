import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { authService } from '@/services/authService';
import { tokenStore } from '@/services/api';
import { IUser } from '@/types';

export interface RegisterInput {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  password: string;
  role: 'individual' | 'business';
}

interface AuthContextType {
  user: IUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<IUser>;
  register: (data: RegisterInput) => Promise<IUser>;
  logout: () => Promise<void>;
  updateUser: (user: IUser) => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<IUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    if (!tokenStore.get()) {
      setUser(null);
      return;
    }
    try {
      const { data } = await authService.getMe();
      setUser(data.user);
    } catch {
      tokenStore.clear();
      setUser(null);
    }
  }, []);

  useEffect(() => {
    refreshUser().finally(() => setLoading(false));

    // api.ts fires this when the session can no longer be refreshed.
    const onLogout = () => setUser(null);
    window.addEventListener('auth:logout', onLogout);
    return () => window.removeEventListener('auth:logout', onLogout);
  }, [refreshUser]);

  const login = async (email: string, password: string) => {
    const { data } = await authService.login({ email, password });
    tokenStore.set(data.token, data.refreshToken);
    setUser(data.user);
    return data.user as IUser;
  };

  const register = async (formData: RegisterInput) => {
    const { data } = await authService.register(formData);
    tokenStore.set(data.token, data.refreshToken);
    setUser(data.user);
    return data.user as IUser;
  };

  const logout = async () => {
    try {
      await authService.logout();
    } catch {
      // the session is cleared locally either way
    }
    tokenStore.clear();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateUser: setUser, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
