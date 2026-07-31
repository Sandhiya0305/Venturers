import { useCallback, useEffect, useState } from 'react';
import { api, getToken, setToken, clearToken } from '../api/client';
import type { User } from '../types';

export interface UseAuthResult {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string, role?: string) => Promise<User>;
  logout: () => Promise<void>;
  isAdmin: boolean;
  isManager: boolean;
  isKitchen: boolean;
  isWaiter: boolean;
}

/** Auth state hook: restores the session from the stored JWT, exposes login/logout. */
export function useAuth(): UseAuthResult {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // On mount: restore session from localStorage token via /api/auth/me
  useEffect(() => {
    let mounted = true;

    const restore = async () => {
      const token = getToken();
      if (!token) {
        if (mounted) setIsLoading(false);
        return;
      }
      try {
        const data = await api.get<{ success: boolean; user: User }>('/api/auth/me');
        if (mounted && data?.user) setUser(data.user);
      } catch {
        clearToken();
      } finally {
        if (mounted) setIsLoading(false);
      }
    };

    restore();
    return () => {
      mounted = false;
    };
  }, []);

  const login = useCallback(async (email: string, password: string, role?: string): Promise<User> => {
    const data = await api.post<{ success: boolean; user: User; token: string }>('/api/auth/login', {
      email,
      password,
      role
    });
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    try {
      await api.post('/api/auth/logout', {});
    } catch {
      // best-effort logout; clear locally regardless
    }
    clearToken();
    setUser(null);
  }, []);

  const role = user?.role;

  return {
    user,
    isLoading,
    login,
    logout,
    isAdmin: role === 'admin' || role === 'manager',
    isManager: role === 'manager',
    isKitchen: role === 'kitchen',
    isWaiter: role === 'waiter'
  };
}
