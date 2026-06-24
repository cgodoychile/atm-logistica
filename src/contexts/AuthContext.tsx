import { createContext, useContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import { viveroService, type Usuario } from '../lib/api/viveroService';

interface AuthContextType {
  user: Omit<Usuario, 'pin'> | null;
  login: (pin: string) => Promise<void>;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Omit<Usuario, 'pin'> | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Se elimina persistencia para forzar login al recargar (F5) o abrir nueva pestaña
    setIsLoading(false);
  }, []);

  const login = async (pin: string) => {
    const userData = await viveroService.login(pin);
    setUser(userData);
    viveroService.setCurrentUser(userData.nombre);
  };

  const logout = () => {
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, isLoading }}>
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
