import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { authRepository, mergeGuestData, type MergeResult } from '../db/authRepository';
import { isCryptoAvailable } from '../db/crypto';
import type { UserRecord } from '../types';
import { ownerId } from './owner';
import { useStore } from './StoreContext';

export interface AuthResult extends MergeResult {
  user: UserRecord;
}

interface AuthContextValue {
  user: UserRecord | null;
  loading: boolean;
  cryptoAvailable: boolean;
  owner: string;
  login: (email: string, password: string) => Promise<AuthResult>;
  register: (input: { name: string; email: string; password: string }) => Promise<AuthResult>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { status, db } = useStore();
  const [user, setUser] = useState<UserRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const cryptoAvailable = useMemo(() => isCryptoAvailable(), []);

  const refreshSession = useCallback(async () => {
    if (!db) {
      setUser(null);
      setLoading(false);
      return;
    }
    const session = await authRepository.getSession(db);
    if (!session) {
      setUser(null);
      setLoading(false);
      return;
    }
    const found = await authRepository.getUser(db, session.userId);
    if (!found) {
      await authRepository.clearSession(db);
      setUser(null);
    } else {
      setUser(found);
    }
    setLoading(false);
  }, [db]);

  useEffect(() => {
    if (status === 'error') {
      setUser(null);
      setLoading(false);
      return undefined;
    }
    if (status !== 'ready' || !db) {
      setLoading(true);
      return undefined;
    }
    let cancelled = false;
    setLoading(true);
    void (async () => {
      try {
        if (!cancelled) await refreshSession();
      } catch {
        if (!cancelled) {
          setUser(null);
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [status, db, refreshSession]);

  const requireDb = useCallback(() => {
    if (!db) {
      throw new Error('El almacenamiento local aún no está listo. Intenta nuevamente.');
    }
    return db;
  }, [db]);

  const login = useCallback(
    async (email: string, password: string): Promise<AuthResult> => {
      const database = requireDb();
      const found = await authRepository.verifyLogin(database, email, password);
      const merge = await mergeGuestData(database, found.id);
      setUser(found);
      return { user: found, ...merge };
    },
    [requireDb],
  );

  const register = useCallback(
    async (input: { name: string; email: string; password: string }): Promise<AuthResult> => {
      const database = requireDb();
      const created = await authRepository.register(database, input);
      const merge = await mergeGuestData(database, created.id);
      setUser(created);
      return { user: created, ...merge };
    },
    [requireDb],
  );

  const logout = useCallback(async () => {
    if (db) {
      await authRepository.clearSession(db);
    }
    setUser(null);
  }, [db]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      cryptoAvailable,
      owner: ownerId(user ? { userId: user.id } : null),
      login,
      register,
      logout,
      refreshSession,
    }),
    [user, loading, cryptoAvailable, login, register, logout, refreshSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe usarse dentro de AuthProvider');
  }
  return context;
}
