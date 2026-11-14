import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { jwtDecode } from 'jwt-decode';
export type Role = 'ROLE_CUSTOMER' | 'ROLE_AGENT' | 'ROLE_ADMIN';
interface JwtPayload { sub: string; exp: number; role: Role; userId: number; fullName?: string }
const empty = { token: null, role: null, userId: null, username: null };
function session(token: string) {
  const decoded = jwtDecode<JwtPayload>(token);
  if (!Number.isFinite(decoded.exp) || decoded.exp * 1000 <= Date.now() || !['ROLE_CUSTOMER', 'ROLE_AGENT', 'ROLE_ADMIN'].includes(decoded.role) || !Number.isSafeInteger(decoded.userId) || decoded.userId <= 0 || typeof decoded.sub !== 'string' || !decoded.sub) throw new Error('Your session is invalid or has expired. Please sign in again.');
  return { token, role: decoded.role, userId: decoded.userId, username: decoded.fullName || decoded.sub };
}
interface AuthState { token: string | null; role: Role | null; userId: number | null; username: string | null; setToken: (token: string) => void; logout: () => void; isAuthenticated: () => boolean }
export const useAuthStore = create<AuthState>()(persist((set, get) => ({ ...empty,
  setToken: token => { try { set(session(token)); } catch (error) { set(empty); throw error; } },
  logout: () => set(empty),
  isAuthenticated: () => { try { return !!get().token && !!session(get().token!); } catch { return false; } },
}), { name: 'insurance-auth-storage', partialize: s => ({ token: s.token }), merge: (persisted, current) => { const token = (persisted as { token?: string } | undefined)?.token; try { return { ...current, ...(token ? session(token) : empty) }; } catch { return { ...current, ...empty }; } } }));
