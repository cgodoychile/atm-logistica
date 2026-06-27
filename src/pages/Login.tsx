import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Leaf, Lock, User, CheckCircle2, ArrowRight, AlertCircle, ShieldOff } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function Login() {
  const [username, setUsername] = useState('');
  const [pin, setPin]           = useState('');
  const [error, setError]       = useState('');
  const [loading, setLoading]   = useState(false);
  const [step, setStep]         = useState<'login' | 'loading' | 'ready'>('login');
  const [progress, setProgress] = useState(0);
  const [pinVisible, setPinVisible] = useState(false);

  const { login, user, isLocked, lockRemainingMs } = useAuth();
  const navigate = useNavigate();

  const formatLockTime = (ms: number) => {
    const m = Math.floor(ms / 60000);
    const s = Math.floor((ms % 60000) / 1000);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLocked) return;
    if (username.trim() === '') { setError('Ingrese su nombre de usuario'); return; }
    if (pin.length < 4)         { setError('El PIN debe tener al menos 4 dígitos'); return; }

    setError('');
    setLoading(true);
    try {
      await login(pin, username.trim());
      setStep('loading');
    } catch (err: any) {
      setError(err.message || 'Credenciales incorrectas. Verifique usuario y PIN.');
      setLoading(false);
    }
  };


  useEffect(() => {
    if (step === 'loading') {
      const interval = setInterval(() => {
        setProgress(p => {
          if (p >= 100) { clearInterval(interval); setStep('ready'); return 100; }
          return p + 2;
        });
      }, 28);
      return () => clearInterval(interval);
    }
  }, [step]);

  const handlePinChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/\D/g, '');
    if (val.length <= 6) setPin(val);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 relative overflow-hidden font-sans">

      {/* Ambient blobs */}
      <div className="absolute top-[-15%] left-[-8%]  w-[480px] h-[480px] bg-primary/10   rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-8%] w-[520px] h-[520px] bg-emerald-500/8 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-primary/3 rounded-full blur-[160px] pointer-events-none" />

      {/* Grid overlay */}
      <div className="absolute inset-0 pointer-events-none" style={{
        backgroundImage: 'linear-gradient(rgba(255,255,255,0.02) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.02) 1px, transparent 1px)',
        backgroundSize: '48px 48px'
      }} />

      <div className="relative w-full max-w-[420px] mx-4 z-10">

        {/* ── LOGIN STEP ── */}
        {step === 'login' && (
          <div className="animate-scale-in">

            {/* Card */}
            <div className="bg-white/[0.04] backdrop-blur-2xl border border-white/10 rounded-[2rem] shadow-[0_32px_80px_rgba(0,0,0,0.5)] overflow-hidden">

              {/* Header strip */}
              <div className="h-1 w-full bg-gradient-to-r from-transparent via-primary to-transparent opacity-60" />

              <div className="p-8 sm:p-10">
                {/* Logo */}
                <div className="flex flex-col items-center mb-9">
                  <div className="relative mb-6">
                    <div className="absolute inset-0 bg-primary/30 blur-xl rounded-full scale-150" />
                    <div className="relative bg-primary/15 border border-primary/25 p-4 rounded-2xl shadow-[0_0_30px_rgba(150,190,31,0.2)]">
                      <Leaf className="w-9 h-9 text-primary drop-shadow-[0_0_12px_rgba(150,190,31,0.8)]" />
                    </div>
                  </div>
                  <h1 className="text-2xl font-black text-white tracking-tight">ATM Forestal</h1>
                  <p className="text-slate-500 text-xs font-semibold mt-1.5 tracking-widest uppercase">Plataforma de Logística</p>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="space-y-4">

                  {/* Username */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-2">
                      Usuario
                    </label>
                    <div className="relative group">
                      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                        <User className="h-4 w-4 text-slate-600 group-focus-within:text-primary/70 transition-colors" />
                      </div>
                      <input
                        type="text"
                        value={username}
                        onChange={e => { setUsername(e.target.value); setError(''); }}
                        className="w-full pl-10 pr-4 py-3.5 bg-black/25 border border-white/8 rounded-xl text-white text-sm font-medium placeholder:text-slate-700 focus:outline-none focus:border-primary/40 focus:bg-black/35 focus:ring-1 focus:ring-primary/30 transition-all duration-200"
                        placeholder="Nombre de usuario"
                        autoFocus
                        autoComplete="username"
                      />
                    </div>
                  </div>

                  {/* PIN */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-2">
                      Código de Acceso
                    </label>
                    <div className="relative group">
                      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                        <Lock className="h-4 w-4 text-slate-600 group-focus-within:text-primary/70 transition-colors" />
                      </div>
                      <input
                        type={pinVisible ? 'text' : 'password'}
                        inputMode="numeric"
                        pattern="[0-9]*"
                        value={pin}
                        onChange={handlePinChange}
                        className="w-full pl-10 pr-14 py-3.5 bg-black/25 border border-white/8 rounded-xl text-center text-xl tracking-[0.6em] font-black text-white placeholder:text-slate-700 placeholder:tracking-normal focus:outline-none focus:border-primary/40 focus:bg-black/35 focus:ring-1 focus:ring-primary/30 transition-all duration-200"
                        placeholder="••••"
                        autoComplete="current-password"
                      />
                      <button
                        type="button"
                        onClick={() => setPinVisible(v => !v)}
                        className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-600 hover:text-slate-400 transition-colors"
                        tabIndex={-1}
                      >
                        <span className="text-[10px] font-bold">{pinVisible ? 'OCULTAR' : 'VER'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Lockout banner */}
                  {isLocked && (
                    <div className="flex items-center gap-2.5 bg-orange-500/10 border border-orange-500/30 py-3 px-4 rounded-xl animate-fade-in">
                      <ShieldOff className="w-5 h-5 text-orange-400 shrink-0" />
                      <div>
                        <p className="text-sm font-bold text-orange-300">Acceso bloqueado temporalmente</p>
                        <p className="text-xs text-orange-400/80 mt-0.5">Reintente en <span className="font-mono font-bold">{formatLockTime(lockRemainingMs)}</span></p>
                      </div>
                    </div>
                  )}

                  {/* Error */}
                  {error && !isLocked && (
                    <div className="flex items-center gap-2.5 bg-red-500/10 border border-red-500/20 py-2.5 px-4 rounded-xl animate-fade-in">
                      <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                      <p className="text-sm font-medium text-red-300">{error}</p>
                    </div>
                  )}

                  {/* Submit */}
                  <button
                    type="submit"
                    disabled={loading || isLocked || pin.length < 4 || username.trim() === ''}
                    className="w-full mt-2 bg-primary text-slate-950 py-3.5 rounded-xl font-black text-sm tracking-wide hover:brightness-110 transition-all duration-200 shadow-[0_4px_20px_rgba(150,190,31,0.3)] hover:shadow-[0_8px_30px_rgba(150,190,31,0.5)] hover:-translate-y-0.5 disabled:opacity-40 disabled:hover:translate-y-0 disabled:hover:shadow-none disabled:cursor-not-allowed flex items-center justify-center gap-2 relative overflow-hidden group"
                  >
                    <span className="absolute inset-0 bg-white/0 group-hover:bg-white/10 transition-colors duration-300 rounded-xl" />
                    {loading ? (
                      <span className="flex items-center gap-2">
                        <span className="w-4 h-4 border-2 border-slate-900/40 border-t-slate-900 rounded-full animate-spin" />
                        Verificando...
                      </span>
                    ) : isLocked ? '🔒 Acceso bloqueado' : 'Iniciar Sesión'}
                  </button>
                </form>

                {/* Footer note */}
                <p className="mt-7 text-center text-[11px] text-slate-600 leading-relaxed">
                  Acceso restringido. Use las credenciales asignadas por el administrador.
                </p>
              </div>
            </div>

            {/* Version */}
            <p className="text-center text-[10px] text-slate-700 mt-4 font-mono">ATM Forestal v2.0 · Logística Forestal</p>
          </div>
        )}

        {/* ── LOADING / READY STEP ── */}
        {(step === 'loading' || step === 'ready') && (
          <div className="animate-scale-in">
            <div className="bg-white/[0.04] backdrop-blur-2xl border border-white/10 rounded-[2rem] p-10 shadow-[0_32px_80px_rgba(0,0,0,0.5)] flex flex-col items-center text-center overflow-hidden">

              <div className="h-1 w-full bg-gradient-to-r from-transparent via-primary to-transparent opacity-60 absolute top-0 left-0" />

              {/* Icon */}
              <div className="relative mb-8">
                <div className="absolute inset-0 bg-primary/20 blur-2xl rounded-full scale-150" />
                {step === 'ready' ? (
                  <div className="relative w-24 h-24 bg-primary/15 border-2 border-primary/40 rounded-full flex items-center justify-center animate-scale-in shadow-[0_0_40px_rgba(150,190,31,0.4)]">
                    <CheckCircle2 className="w-12 h-12 text-primary drop-shadow-[0_0_15px_rgba(150,190,31,0.8)]" />
                  </div>
                ) : (
                  <div className="relative w-24 h-24 bg-black/40 border-2 border-white/10 rounded-full flex items-center justify-center overflow-hidden shadow-inner">
                    <Leaf className="w-9 h-9 text-slate-500 relative z-10 animate-pulse" />
                    <div
                      className="absolute bottom-0 left-0 right-0 bg-primary/50 transition-all duration-75 ease-linear"
                      style={{ height: `${progress}%` }}
                    />
                  </div>
                )}
              </div>

              <h2 className="text-2xl font-black text-white mb-2 tracking-tight">
                {step === 'ready' ? '¡Bienvenido!' : 'Autenticando...'}
                {step === 'ready' && user ? `, ${user.nombre.split(' ')[0]}` : ''}
              </h2>
              <p className="text-slate-400 text-sm mb-10 font-medium">
                {step === 'loading' ? 'Preparando su entorno de trabajo...' : 'Sesión iniciada correctamente.'}
              </p>

              {/* Progress */}
              <div className="w-full max-w-[240px] mb-10">
                <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden border border-white/5">
                  <div
                    className="h-full bg-gradient-to-r from-primary to-accent shadow-[0_0_12px_rgba(150,190,31,0.8)] rounded-full transition-all duration-75 ease-linear"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <div className="flex justify-between mt-2">
                  <span className="text-[10px] text-primary/70 font-mono uppercase tracking-widest">Cargando módulos</span>
                  <span className="text-[10px] text-primary/70 font-mono">{Math.round(progress)}%</span>
                </div>
              </div>

              {/* CTA */}
              <button
                onClick={() => navigate('/', { replace: true })}
                className={`w-full flex items-center justify-center gap-2 bg-white text-slate-950 py-3.5 rounded-xl font-black text-sm tracking-wide transition-all duration-500 ${
                  step === 'ready'
                    ? 'opacity-100 translate-y-0 shadow-[0_8px_30px_rgba(255,255,255,0.25)] hover:shadow-[0_12px_40px_rgba(255,255,255,0.4)] hover:-translate-y-0.5'
                    : 'opacity-0 translate-y-6 pointer-events-none'
                }`}
              >
                Entrar a la App <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
