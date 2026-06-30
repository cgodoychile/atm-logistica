/// <reference types="vite-plugin-pwa/client" />
import { MemoryRouter as Router, Routes, Route, Link, useLocation, Navigate } from 'react-router-dom';
import { Toaster, toast } from 'react-hot-toast';
import {
  LayoutDashboard, Trees, Boxes, Leaf, ArrowRightLeft,
  AlertTriangle, Factory, Tags, FileText, Settings,
  LogOut, Menu, ScanLine, Thermometer, Droplets, X, Users, Activity, QrCode
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { cn } from './lib/utils';
import Dashboard from './pages/Dashboard';
import ViverosList from './pages/viveros/ViverosList';
import Lotes from './pages/viveros/Lotes';
import Especies from './pages/viveros/Especies';
import Movimientos from './pages/viveros/Movimientos';
import MortalidadPage from './pages/viveros/Mortalidad';
import Produccion from './pages/viveros/Produccion';
import Etiquetas from './pages/viveros/Etiquetas';
import Informes from './pages/viveros/Informes';
import Configuracion from './pages/viveros/Configuracion';
import Mesones from './pages/viveros/Mesones';
import Bandejas from './pages/viveros/Bandejas';
import Scanner from './pages/viveros/Scanner';
import ViveroDetails from './pages/viveros/ViveroDetails';
import Clima from './pages/viveros/Clima';
import Aplicaciones from './pages/viveros/Aplicaciones';
import Usuarios from './pages/viveros/Usuarios';
import Auditoria from './pages/viveros/Auditoria';
import Login from './pages/Login';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { useRegisterSW } from 'virtual:pwa-register/react';
import GlobalScannerModal from './components/GlobalScannerModal';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  const location = useLocation();
  if (isLoading) {
    return (
      <div className='min-h-screen flex items-center justify-center bg-slate-950'>
        <div className='flex flex-col items-center gap-4'>
          <div className='relative'>
            <div className='w-14 h-14 rounded-full border-4 border-primary/20' />
            <div className='w-14 h-14 rounded-full border-4 border-transparent border-t-primary absolute inset-0 animate-spin' />
            <div className='absolute inset-0 flex items-center justify-center'>
              <div className='w-5 h-5 bg-primary/30 rounded-full animate-pulse' />
            </div>
          </div>
          <span className='text-slate-400 font-semibold text-sm'>Cargando ATM...</span>
        </div>
      </div>
    );
  }
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;

  // Control de acceso a módulos
  if (user.modulosAcceso && user.modulosAcceso !== '*' && location.pathname !== '/' && location.pathname !== '/configuracion') {
    const permitidos = user.modulosAcceso.split(',').map(m => m.trim());
    // Permitir subrutas como /viveros/VIV001 si tiene /viveros
    const tieneAcceso = permitidos.some(p => location.pathname === p || location.pathname.startsWith(`${p}/`));
    
    if (!tieneAcceso) {
      setTimeout(() => {
        toast.error('No tienes permisos para acceder a este módulo.', { id: 'acceso-denegado' });
      }, 0);
      return <Navigate to="/" replace />;
    }
  }

  return <>{children}</>;
}

function Layout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const location = useLocation();
  const { user, logout } = useAuth();

  // ── 3D Cursor Tilt para tarjetas ──
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const cards = document.querySelectorAll<HTMLElement>('.card');
      cards.forEach(card => {
        const rect = card.getBoundingClientRect();
        if (
          e.clientX >= rect.left - 20 && e.clientX <= rect.right + 20 &&
          e.clientY >= rect.top - 20  && e.clientY <= rect.bottom + 20
        ) {
          const x = e.clientX - rect.left;
          const y = e.clientY - rect.top;
          const rx = ((y / rect.height) - 0.5) * -12;
          const ry = ((x / rect.width)  - 0.5) *  12;
          card.style.setProperty('--rx', `${rx}deg`);
          card.style.setProperty('--ry', `${ry}deg`);
        } else {
          card.style.setProperty('--rx', '0deg');
          card.style.setProperty('--ry', '0deg');
        }
      });
    };
    document.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => document.removeEventListener('mousemove', handleMouseMove);
  }, []);
  const navGroups = [
    {
      label: 'Principal',
      links: [
        { name: 'Dashboard KPI', path: '/', icon: <LayoutDashboard className="w-4 h-4" /> },
      ]
    },
    {
      label: 'Infraestructura',
      links: [
        { name: 'Invernaderos', path: '/viveros', icon: <Trees className="w-4 h-4" /> },
        { name: 'Módulos (Mesones)', path: '/mesones', icon: <Boxes className="w-4 h-4" /> },
        { name: 'Bandejas', path: '/bandejas', icon: <Boxes className="w-4 h-4" /> },
        { name: 'Gestión de Lotes', path: '/lotes', icon: <Boxes className="w-4 h-4" /> },
        { name: 'Especies', path: '/especies', icon: <Leaf className="w-4 h-4" /> },
      ]
    },
    {
      label: 'Operaciones',
      links: [
        { name: 'Movimientos', path: '/movimientos', icon: <ArrowRightLeft className="w-4 h-4" /> },
        { name: 'Mortalidad', path: '/mortalidad', icon: <AlertTriangle className="w-4 h-4" /> },
        { name: 'Crecimiento', path: '/produccion', icon: <Factory className="w-4 h-4" /> },
      ]
    },
    {
      label: 'Invernadero',
      links: [
        { name: 'Clima / Ambiente', path: '/clima', icon: <Thermometer className="w-4 h-4" /> },
        { name: 'Manejos Agronómicos', path: '/aplicaciones', icon: <Droplets className="w-4 h-4" /> },
      ]
    },
    {
      label: 'Trazabilidad',
      links: [
        { name: 'Escáner QR', path: '/trazabilidad', icon: <ScanLine className="w-4 h-4" /> },
        { name: 'Etiquetas Zebra', path: '/etiquetas', icon: <Tags className="w-4 h-4" /> },
        { name: 'Informes', path: '/informes', icon: <FileText className="w-4 h-4" /> },
      ]
    },
    ...(user?.rol?.toLowerCase().includes('admin') ? [{
      label: 'Administración',
      links: [
        { name: 'Usuarios y Permisos', path: '/usuarios', icon: <Users className="w-4 h-4" /> },
        { name: 'Auditoría', path: '/auditoria', icon: <Activity className="w-4 h-4" /> },
      ]
    }] : [])
  ];

  return (
    <div className="h-screen print:h-auto w-full overflow-hidden print:overflow-visible bg-background flex print:block">
      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden backdrop-blur-sm"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={cn(
        "fixed inset-y-0 left-0 z-50 w-64 bg-white/95 backdrop-blur-xl border-r border-slate-200/80 transform transition-all duration-300 lg:relative lg:translate-x-0 flex flex-col print:hidden shadow-xl lg:shadow-none",
        sidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        {/* Logo */}
        <div className="p-5 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-primary/20 to-accent/10 p-2 rounded-xl border border-primary/20">
              <img src="/logo.png" alt="ATM Logo" className="w-7 h-7 object-contain"
                onError={(e) => { e.currentTarget.style.display = 'none'; }} />
            </div>
            <div>
              <h1 className="text-lg font-black text-slate-900 tracking-tight leading-none">ATM</h1>
              <p className="text-[9px] uppercase text-primary font-black tracking-widest leading-none mt-0.5">Logística Forestal</p>
            </div>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden p-1 text-slate-400 hover:text-slate-600">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-3 space-y-4 overflow-y-auto">
          {navGroups.map(group => (
            <div key={group.label}>
              <div className="flex items-center justify-between px-3 mb-1.5">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{group.label}</p>
                <span className="text-[9px] font-bold text-slate-300">{group.links.length}</span>
              </div>
              <div className="space-y-0.5">
                {group.links.map(link => {
                  const isActive = location.pathname === link.path;
                  return (
                    <Link
                      key={link.path}
                      to={link.path}
                      onClick={() => setSidebarOpen(false)}
                      className={cn(
                        "nav-link",
                        isActive && "active"
                      )}
                    >
                      <span className="nav-icon">{link.icon}</span>
                      {link.name}
                      {isActive && (
                        <span className="ml-auto w-1.5 h-1.5 rounded-full bg-primary animate-pulse-green" />
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Footer */}
        <div className="p-3 border-t border-border space-y-1">
          <Link
            to="/configuracion"
            onClick={() => setSidebarOpen(false)}
            className={cn(
              "flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 text-sm text-slate-500 hover:bg-slate-50 hover:text-slate-900 font-medium",
              location.pathname === '/configuracion' && "bg-primary/10 text-primary font-bold"
            )}
          >
            <Settings className="w-4 h-4" /> Configuración
          </Link>
          <button
            onClick={() => logout()}
            className="flex w-full items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 text-red-500 hover:bg-red-50 hover:text-red-600 font-medium text-sm"
          >
            <LogOut className="w-4 h-4" /> Cerrar Sesión
          </button>
          <div className="text-center text-[10px] text-slate-400 font-mono pt-2">v1.0.1 (Update QR)</div>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0 h-screen print:h-auto overflow-hidden bg-slate-50/50 print:overflow-visible relative print:block">
        {/* Desktop & Mobile Header (Top Bar) */}
        <header className="flex items-center justify-between px-4 lg:px-8 py-3.5 border-b border-slate-200/70 bg-white/80 backdrop-blur-xl print:hidden sticky top-0 z-30 shadow-sm">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 bg-slate-100 rounded-lg text-slate-700 hover:bg-slate-200 transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="lg:hidden flex items-center gap-2">
              <img src="/logo.png" alt="ATM Logo" className="w-6 h-6 object-contain" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
              <h1 className="text-base font-black text-slate-900 hidden sm:block">ATM Forestal</h1>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={() => setIsScannerOpen(true)}
              className="flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-xl font-bold hover:bg-slate-800 transition-colors shadow-sm"
              title="Escanear Bandeja"
            >
              <QrCode className="w-4 h-4 text-primary" />
              <span className="hidden sm:inline">Escanear</span>
            </button>
            {user && (
              <div className="flex items-center gap-3 pr-2 lg:border-r lg:border-slate-200 lg:pr-6">
                <div className="text-right hidden sm:block">
                  <p className="text-sm font-bold text-slate-900 leading-tight">{user.nombre}</p>
                  <p className="text-[10px] font-black tracking-widest uppercase text-primary">{user.rol}</p>
                </div>
                <div className="text-right block sm:hidden">
                  <p className="text-xs font-bold text-slate-900 leading-tight">{user.nombre}</p>
                  <span className="badge badge-primary text-[9px] px-1.5 py-0.5">{user.rol}</span>
                </div>
                <div
                  className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center text-primary font-black shadow-inner border border-primary/20"
                  title={`${user.nombre} — ${user.rol}`}
                >
                  {user.nombre.charAt(0).toUpperCase()}
                </div>
              </div>
            )}
            <Link to="/configuracion" className="p-2 text-slate-400 hover:text-primary transition-colors hidden sm:block">
              <Settings className="w-5 h-5" />
            </Link>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 print:p-0 print:overflow-visible print:block">
          <div className="animate-fade-in pb-20 print:pb-0">
            {children}
          </div>
        </main>
      </div>
      
      {isScannerOpen && (
        <GlobalScannerModal onClose={() => setIsScannerOpen(false)} />
      )}
    </div>
  );
}

// Limpiar la URL visualmente al cargar (solo si no hay path ni query relevante)
if (typeof window !== 'undefined' && window.location.pathname !== '/' && !window.location.search) {
  window.history.replaceState(null, '', '/');
}

function App() {
  useEffect(() => {
    if (localStorage.getItem('atm_dark_mode') === 'true') {
      document.documentElement.classList.add('dark');
    }
  }, []);

  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegistered(r: ServiceWorkerRegistration | undefined) {
      // Opcional: chequear actualizaciones periódicamente si se desea
      if (r) {
        setInterval(() => {
          r.update();
        }, 120_000);
      }
    }
  });

  useEffect(() => {
    if (needRefresh) {
      toast(
        (t) => (
          <div className="flex flex-col gap-2">
            <span className="font-bold">¡Nueva versión disponible!</span>
            <span className="text-sm">Se requiere actualizar para aplicar los cambios y correcciones.</span>
            <button 
              onClick={() => {
                toast.dismiss(t.id);
                updateServiceWorker(true);
              }}
              className="mt-2 bg-white text-green-600 px-4 py-2 rounded-lg font-bold hover:bg-green-50 transition-colors self-end text-sm shadow-sm"
            >
              Actualizar Ahora
            </button>
          </div>
        ),
        {
          duration: Infinity,
          style: { background: '#22c55e', color: 'white' },
          icon: '🔄'
        }
      );
    }
  }, [needRefresh, updateServiceWorker]);

  return (
    <AuthProvider>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: { fontFamily: 'Inter, sans-serif', fontSize: '14px', fontWeight: '600', borderRadius: '12px' },
          success: {
            style: { background: '#ecfccb', color: '#3f6212', border: '1px solid #a3e635' },
            iconTheme: { primary: '#65a30d', secondary: '#fff' },
          },
          error: {
            style: { background: '#fee2e2', color: '#991b1b', border: '1px solid #f87171' },
            iconTheme: { primary: '#dc2626', secondary: '#fff' },
          },
        }}
      />
      <Router initialEntries={[window.location.pathname + window.location.search]}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/*" element={
            <ProtectedRoute>
              <Layout>
                <Routes>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/viveros" element={<ViverosList />} />
                  <Route path="/viveros/:id" element={<ViveroDetails />} />
                  <Route path="/lotes" element={<Lotes />} />
                  <Route path="/especies" element={<Especies />} />
                  <Route path="/movimientos" element={<Movimientos />} />
                  <Route path="/mortalidad" element={<MortalidadPage />} />
                  <Route path="/produccion" element={<Produccion />} />
                  <Route path="/etiquetas" element={<Etiquetas />} />
                  <Route path="/informes" element={<Informes />} />
                  <Route path="/configuracion" element={<Configuracion />} />
                  <Route path="/mesones" element={<Mesones />} />
                  <Route path="/bandejas" element={<Bandejas />} />
                  <Route path="/trazabilidad" element={<Scanner />} />
                  <Route path="/clima" element={<Clima />} />
                  <Route path="/aplicaciones" element={<Aplicaciones />} />
                  <Route path="/usuarios" element={<Usuarios />} />
                  <Route path="/auditoria" element={<Auditoria />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Layout>
            </ProtectedRoute>
          } />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
