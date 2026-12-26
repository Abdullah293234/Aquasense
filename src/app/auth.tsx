import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';

export interface User {
  name: string;
  email: string;
  household: string;
  tankCapacity: number; // liters
}

interface StoredUser extends User {
  password: string;
}

const USERS_KEY = 'aquasense-users';
const SESSION_KEY = 'aquasense-session';

function getUsers(): StoredUser[] {
  try { return JSON.parse(localStorage.getItem(USERS_KEY) || '[]'); } catch { return []; }
}
function saveUsers(u: StoredUser[]) { localStorage.setItem(USERS_KEY, JSON.stringify(u)); }

interface AuthApi {
  user: User | null;
  login: (email: string, password: string) => { ok: boolean; error?: string };
  register: (u: User & { password: string }) => { ok: boolean; error?: string };
  logout: () => void;
  demoLogin: () => void;
  updateProfile: (patch: Partial<User>) => void;
}

const Ctx = createContext<AuthApi | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch { return null; }
  });

  const persist = useCallback((u: User | null) => {
    setUser(u);
    if (u) localStorage.setItem(SESSION_KEY, JSON.stringify(u));
    else localStorage.removeItem(SESSION_KEY);
  }, []);

  const login = useCallback((email: string, password: string) => {
    const users = getUsers();
    const found = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (!found) return { ok: false, error: 'No account found with this email. Please create an account.' };
    if (found.password !== password) return { ok: false, error: 'Incorrect password. Please try again.' };
    const { password: _p, ...rest } = found;
    persist(rest);
    return { ok: true };
  }, [persist]);

  const register = useCallback((u: User & { password: string }) => {
    const users = getUsers();
    if (users.some((x) => x.email.toLowerCase() === u.email.toLowerCase()))
      return { ok: false, error: 'An account with this email already exists.' };
    users.push(u);
    saveUsers(users);
    const { password: _p, ...rest } = u;
    persist(rest);
    return { ok: true };
  }, [persist]);

  const demoLogin = useCallback(() => {
    persist({ name: 'Abdullah', email: 'demo@aquasense.app', household: 'Rahman Household', tankCapacity: 1000 });
  }, [persist]);

  const logout = useCallback(() => persist(null), [persist]);

  const updateProfile = useCallback((patch: Partial<User>) => {
    setUser((u) => {
      if (!u) return u;
      const next = { ...u, ...patch };
      localStorage.setItem(SESSION_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  return <Ctx.Provider value={{ user, login, register, logout, demoLogin, updateProfile }}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthApi {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
