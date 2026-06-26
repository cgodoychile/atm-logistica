import { createContext, useContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import { viveroService, type Usuario } from '../lib/api/viveroService';

interface AuthContextType {
  user: Omit<Usuario, 'pin'> | null;
  login: (pin: string, nombre: string) => Promise<void>;
  logout: () => void;
  updateLocalUser: (userData: Omit<Usuario, 'pin'>) => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Omit<Usuario, 'pin'> | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const storedUser = localStorage.getItem('atm_user');
    if (storedUser) {
      try {
        const parsed = JSON.parse(storedUser);
        setUser(parsed);
        viveroService.setCurrentUser(parsed.nombre);
      } catch(e) {
        localStorage.removeItem('atm_user');
      }
    }
    setIsLoading(false);
  }, []);

  const login = async (pin: string, nombre: string) => {
    const userData = await viveroService.login(pin, nombre);
    setUser(userData);
    localStorage.setItem('atm_user', JSON.stringify(userData));
    viveroService.setCurrentUser(userData.nombre);
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('atm_user');
  };

  const updateLocalUser = (userData: Omit<Usuario, 'pin'>) => {
    setUser(userData);
    localStorage.setItem('atm_user', JSON.stringify(userData));
    viveroService.setCurrentUser(userData.nombre);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, updateLocalUser, isLoading }}>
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
