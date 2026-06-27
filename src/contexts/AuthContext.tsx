import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { ReactNode } from 'react';
import { viveroService, type Usuario } from '../lib/api/viveroService';

// ==========================================
// CONSTANTES DE SEGURIDAD
// ==========================================
const MAX_ATTEMPTS   = 5;                  // Intentos antes de bloqueo
const LOCK_DURATION  = 15 * 60 * 1000;    // 15 minutos de bloqueo
const SESSION_EXPIRY = 4 * 60 * 60 * 1000; // 4 horas máximas de sesión

interface AuthContextType {
  user: Omit<Usuario, 'pin'> | null;
  login: (pin: string, nombre: string) => Promise<void>;
  logout: () => void;
  updateLocalUser: (userData: Omit<Usuario, 'pin'>) => void;
  isLoading: boolean;
  loginAttempts: number;
  isLocked: boolean;
  lockRemainingMs: number;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser]             = useState<Omit<Usuario, 'pin'> | null>(null);
  const [isLoading, setIsLoading]   = useState(true);
  const [loginAttempts, setLoginAttempts] = useState(0);
  const [isLocked, setIsLocked]     = useState(false);
  const [lockRemainingMs, setLockRemainingMs] = useState(0);

  // Verificar bloqueo y sesión expirada al montar
  useEffect(() => {
    // Bloqueo activo
    const lockUntil = Number(localStorage.getItem('atm_lock_until') || 0);
    if (Date.now() < lockUntil) {
      setIsLocked(true);
      setLoginAttempts(MAX_ATTEMPTS);
    }

    // Sesión guardada
    const storedUser = localStorage.getItem('atm_user');
    const loginTime  = Number(localStorage.getItem('atm_login_time') || 0);
    if (storedUser && loginTime) {
      const elapsed = Date.now() - loginTime;
      if (elapsed < SESSION_EXPIRY) {
        try {
          const parsed = JSON.parse(storedUser);
          setUser(parsed);
          viveroService.setCurrentUser(parsed.nombre);
        } catch {
          localStorage.removeItem('atm_user');
          localStorage.removeItem('atm_login_time');
        }
      } else {
        // Sesión expirada
        localStorage.removeItem('atm_user');
        localStorage.removeItem('atm_login_time');
      }
    }
    setIsLoading(false);
  }, []);

  // Ticker del bloqueo (cuenta regresiva cada segundo)
  useEffect(() => {
    if (!isLocked) return;
    const lockUntil = Number(localStorage.getItem('atm_lock_until') || 0);
    const tick = setInterval(() => {
      const remaining = lockUntil - Date.now();
      if (remaining <= 0) {
        setIsLocked(false);
        setLoginAttempts(0);
        setLockRemainingMs(0);
        localStorage.removeItem('atm_lock_until');
        clearInterval(tick);
      } else {
        setLockRemainingMs(remaining);
      }
    }, 1000);
    return () => clearInterval(tick);
  }, [isLocked]);

  const login = async (pin: string, nombre: string) => {
    if (isLocked) throw new Error('Cuenta bloqueada temporalmente. Intente más tarde.');

    try {
      const userData = await viveroService.login(pin, nombre);
      // Éxito: limpiar intentos
      setLoginAttempts(0);
      localStorage.removeItem('atm_lock_until');
      setUser(userData);
      localStorage.setItem('atm_user', JSON.stringify(userData));
      localStorage.setItem('atm_login_time', String(Date.now()));
      viveroService.setCurrentUser(userData.nombre);
    } catch (err: any) {
      // Incrementar intentos fallidos
      const newAttempts = loginAttempts + 1;
      setLoginAttempts(newAttempts);

      if (newAttempts >= MAX_ATTEMPTS) {
        const until = Date.now() + LOCK_DURATION;
        localStorage.setItem('atm_lock_until', String(until));
        setIsLocked(true);
        setLockRemainingMs(LOCK_DURATION);
        throw new Error(`Demasiados intentos. Acceso bloqueado por 15 minutos.`);
      }

      const remaining = MAX_ATTEMPTS - newAttempts;
      throw new Error(`Credenciales incorrectas. ${remaining} intento${remaining !== 1 ? 's' : ''} restante${remaining !== 1 ? 's' : ''}.`);
    }
  };

  const logout = useCallback(() => {
    setUser(null);
    viveroService.invalidateCache();
    localStorage.removeItem('atm_user');
    localStorage.removeItem('atm_login_time');
  }, []);

  const updateLocalUser = (userData: Omit<Usuario, 'pin'>) => {
    setUser(userData);
    localStorage.setItem('atm_user', JSON.stringify(userData));
    viveroService.setCurrentUser(userData.nombre);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, updateLocalUser, isLoading, loginAttempts, isLocked, lockRemainingMs }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth debe ser usado dentro de un AuthProvider');
  }
  return context;
}
