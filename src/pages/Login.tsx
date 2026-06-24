import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Leaf, Lock, CheckCircle2, ArrowRight } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';

export default function Login() {
  const [username, setUsername] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<'login' | 'loading' | 'ready'>('login');
  const [progress, setProgress] = useState(0);

  const { login, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (username.trim() === '') {
      setError('Debe ingresar un nombre de usuario');
      return;
    }
    if (pin.length < 4) {
      setError('El PIN debe tener al menos 4 dígitos');
      return;
    }

    setError('');
    setLoading(true);
    
    try {
      await login(pin);
      // Login exitoso, pasamos a la pantalla de bienvenida
      setStep('loading');
    } catch (err: any) {
      setError(err.message || 'Error al iniciar sesión');
      setLoading(false);
    }
  };

  useEffect(() => {
    if (step === 'loading') {
      const interval = setInterval(() => {
        setProgress(p => {
          if (p >= 100) {
            clearInterval(interval);
            setStep('ready');
            return 100;
          }
          return p + 2; // ~1.5 segundos en total
        });
      }, 30);
      return () => clearInterval(interval);
    }
  }, [step]);

  const handlePinChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/\D/g, ''); // Solo números
    if (val.length <= 6) { // Max 6 digits
      setPin(val);
    }
  };

  const handleContinue = () => {
    const from = location.state?.from?.pathname + (location.state?.from?.search || '') || '/';
    navigate(from, { replace: true });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-900 relative overflow-hidden font-sans">
      {/* Background Premium Decor */}
      <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] bg-primary/10 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[500px] h-[500px] bg-emerald-500/10 rounded-full blur-[100px] pointer-events-none" />

      <div className="relative w-full max-w-md bg-white/5 backdrop-blur-2xl p-8 sm:p-10 rounded-[2.5rem] shadow-2xl border border-white/10 z-10 mx-4">
        
        {step === 'login' && (
          <div className="animate-in fade-in zoom-in duration-500">
            <div className="flex flex-col items-center mb-10">
              <div className="bg-primary/20 p-4 rounded-3xl mb-6 shadow-[0_0_30px_rgba(150,190,31,0.3)] border border-primary/20">
                <Leaf className="w-10 h-10 text-primary drop-shadow-[0_0_15px_rgba(150,190,31,0.8)]" />
              </div>
              <h1 className="text-3xl font-black text-white tracking-tight">ATM Forestal</h1>
              <p className="text-slate-400 font-medium mt-2 text-sm tracking-wide uppercase">Plataforma Logística</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 ml-1">
                  Usuario
                </label>
                <div className="relative group">
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full px-5 py-4 bg-black/20 border border-white/10 rounded-2xl font-medium text-white placeholder:text-slate-600 focus:outline-none focus:border-primary/50 focus:bg-black/40 focus:ring-1 focus:ring-primary/50 transition-all duration-300"
                    placeholder="Nombre de usuario"
                    autoFocus
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 ml-1">
                  Código de Acceso
                </label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
                    <Lock className="h-5 w-5 text-slate-500 group-focus-within:text-primary transition-colors" />
                  </div>
                  <input
                    type="password"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={pin}
                    onChange={handlePinChange}
                    className="w-full pl-14 pr-5 py-4 bg-black/20 border border-white/10 rounded-2xl text-center text-2xl tracking-[0.5em] font-bold text-white placeholder:text-slate-700 focus:outline-none focus:border-primary/50 focus:bg-black/40 focus:ring-1 focus:ring-primary/50 transition-all duration-300"
                    placeholder="****"
                  />
                </div>
                {error && (
                  <p className="mt-4 text-sm font-medium text-red-400 text-center animate-pulse bg-red-400/10 py-2.5 rounded-xl border border-red-400/20">
                    {error}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={loading || pin.length < 4 || username.trim() === ''}
                className="w-full bg-primary text-slate-900 py-4 rounded-2xl font-bold text-lg hover:bg-primary/90 transition-all duration-300 shadow-[0_0_20px_rgba(150,190,31,0.2)] hover:shadow-[0_0_30px_rgba(150,190,31,0.4)] hover:-translate-y-1 disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:shadow-none disabled:cursor-not-allowed mt-4 flex items-center justify-center gap-2"
              >
                {loading ? 'Verificando...' : 'Iniciar Sesión'}
              </button>
            </form>

            <div className="mt-8 pt-6 border-t border-white/10 text-center">
              <p className="text-xs text-slate-500 font-medium leading-relaxed">
                Acceso restringido. Por favor, ingrese las credenciales proporcionadas por el administrador del sistema.
              </p>
            </div>
          </div>
        )}

        {(step === 'loading' || step === 'ready') && (
          <div className="flex flex-col items-center justify-center py-10 animate-in fade-in zoom-in-95 duration-500">
            <div className="relative mb-8">
              <div className="absolute inset-0 bg-primary/20 blur-2xl rounded-full" />
              {step === 'ready' ? (
                <div className="w-24 h-24 bg-primary/20 border-2 border-primary rounded-full flex items-center justify-center relative z-10 shadow-[0_0_40px_rgba(150,190,31,0.4)] animate-in zoom-in duration-300">
                  <CheckCircle2 className="w-12 h-12 text-primary drop-shadow-[0_0_15px_rgba(150,190,31,0.8)]" />
                </div>
              ) : (
                <div className="w-24 h-24 bg-black/40 border-2 border-white/10 rounded-full flex items-center justify-center relative z-10 overflow-hidden shadow-inner">
                  <Leaf className="w-10 h-10 text-slate-500 animate-pulse" />
                  <div 
                    className="absolute bottom-0 left-0 right-0 bg-primary/40 transition-all duration-100 ease-linear backdrop-blur-sm"
                    style={{ height: `${progress}%` }}
                  />
                </div>
              )}
            </div>

            <h2 className="text-3xl font-black text-white mb-3 text-center tracking-tight">
              Bienvenido{user ? `, ${user.nombre.split(' ')[0]}` : ''}
            </h2>
            <p className="text-slate-400 text-sm mb-12 text-center font-medium">
              {step === 'loading' 
                ? 'Preparando su entorno de trabajo...' 
                : 'Su sesión ha sido iniciada correctamente.'}
            </p>

            <div className="w-full max-w-[260px] mb-12">
              <div className="h-2 w-full bg-black/40 rounded-full overflow-hidden border border-white/5 relative">
                <div 
                  className="absolute top-0 left-0 h-full bg-primary shadow-[0_0_15px_rgba(150,190,31,0.8)] transition-all duration-100 ease-linear rounded-full"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="flex justify-between mt-3">
                <span className="text-[10px] text-primary font-mono tracking-widest uppercase opacity-80 shadow-primary drop-shadow-md">Cargando módulos</span>
                <span className="text-[10px] text-primary font-mono tracking-widest opacity-80 shadow-primary drop-shadow-md">{Math.round(progress)}%</span>
              </div>
            </div>

            <button
              onClick={handleContinue}
              className={`w-full flex items-center justify-center gap-2 bg-white text-slate-900 py-4 rounded-2xl font-bold text-lg transition-all duration-500 ${
                step === 'ready' 
                  ? "opacity-100 translate-y-0 shadow-[0_0_30px_rgba(255,255,255,0.3)] hover:shadow-[0_0_40px_rgba(255,255,255,0.5)] hover:-translate-y-1" 
                  : "opacity-0 translate-y-8 pointer-events-none"
              }`}
            >
              Continuar a la App <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
