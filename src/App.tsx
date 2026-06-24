import { HashRouter as Router, Routes, Route, Link, useLocation, Navigate } from 'react-router-dom';
import { Toaster, toast } from 'react-hot-toast';
import { LayoutDashboard, Trees, Boxes, Leaf, ArrowRightLeft, AlertTriangle, Factory, Tags, FileText, Settings, LogOut, Menu, ScanLine } from 'lucide-react';
import { useState, useEffect } from 'react';
import { cn } from './lib/utils';
import Dashboard from './pages/Dashboard';
import ViverosList from './pages/viveros/ViverosList';
import Lotes from './pages/viveros/Lotes';
import Especies from './pages/viveros/Especies';
import Movimientos from './pages/viveros/Movimientos';
import Mortalidad from './pages/viveros/Mortalidad';
import Produccion from './pages/viveros/Produccion';
import Etiquetas from './pages/viveros/Etiquetas';
import Informes from './pages/viveros/Informes';
import Configuracion from './pages/viveros/Configuracion';
import Mesones from './pages/viveros/Mesones';
import Bandejas from './pages/viveros/Bandejas';
import Scanner from './pages/viveros/Scanner';
import ViveroDetails from './pages/viveros/ViveroDetails';
import Login from './pages/Login';
import { AuthProvider, useAuth } from './contexts/AuthContext';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  const location = useLocation();
  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center bg-slate-50"><div className="animate-pulse text-primary font-bold">Cargando ATM...</div></div>;
  }
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  return <>{children}</>;
}

function Layout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const { user, logout } = useAuth();

  const links = [
    { name: 'Dashboard KPI', path: '/', icon: <LayoutDashboard className="w-5 h-5" /> },
    { name: 'Viveros y Mesones', path: '/viveros', icon: <Trees className="w-5 h-5" /> },
    { name: 'Gestión de Lotes', path: '/lotes', icon: <Boxes className="w-5 h-5" /> },
    { name: 'Especies', path: '/especies', icon: <Leaf className="w-5 h-5" /> },
    { name: 'Movimientos', path: '/movimientos', icon: <ArrowRightLeft className="w-5 h-5" /> },
    { name: 'Mortalidad', path: '/mortalidad', icon: <AlertTriangle className="w-5 h-5" /> },
    { name: 'Producción', path: '/produccion', icon: <Factory className="w-5 h-5" /> },
    { name: 'Trazabilidad (QR)', path: '/trazabilidad', icon: <ScanLine className="w-5 h-5" /> },
    { name: 'Etiquetas Zebra', path: '/etiquetas', icon: <Tags className="w-5 h-5" /> },
    { name: 'Informes', path: '/informes', icon: <FileText className="w-5 h-5" /> },
  ];

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar Mobile Overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={cn(
        "fixed inset-y-0 left-0 z-50 w-64 bg-surface border-r border-border transform transition-transform duration-300 lg:relative lg:translate-x-0 flex flex-col print:hidden",
        sidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="p-6 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="bg-white p-1 rounded-lg">
              <img src="/logo.png" alt="ATM Logo" className="w-8 h-8 object-contain" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">ATM</h1>
              <p className="text-[10px] uppercase text-primary font-black tracking-widest">Logística Forestal</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          {links.map(link => {
            const isActive = location.pathname === link.path;
            return (
              <Link
                key={link.path}
                to={link.path}
                onClick={() => setSidebarOpen(false)}
                className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 font-medium",
                  isActive 
                    ? "bg-primary/10 text-primary border border-primary/30 shadow-[0_0_15px_rgba(150,190,31,0.15)]" 
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                )}
              >
                {link.icon}
                {link.name}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-border space-y-2">
          {user && (
            <div className="px-4 py-2 mb-2 bg-slate-50 rounded-lg border border-slate-100">
              <p className="text-xs text-slate-500 font-medium">Sesión actual:</p>
              <p className="text-sm font-bold text-slate-900 truncate">{user.nombre}</p>
              <p className="text-xs font-bold text-primary">{user.rol}</p>
            </div>
          )}
          <div className="pt-6 mt-6 border-t border-border">
            <Link
              to="/configuracion"
              onClick={() => setSidebarOpen(false)}
              className={cn(
                "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group text-slate-500 hover:bg-slate-50 hover:text-slate-900",
                location.pathname === '/configuracion' && "bg-primary/10 text-primary font-bold shadow-sm"
              )}
            >
              <Settings className={cn(
                "w-5 h-5 transition-transform group-hover:scale-110",
                location.pathname === '/configuracion' ? "text-primary" : "text-slate-400 group-hover:text-slate-600"
              )} />
              Configuración
            </Link>
            <button 
              onClick={() => logout()}
              className="flex w-full items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 text-red-500 hover:bg-red-50 hover:text-red-600 font-medium"
            >
              <LogOut className="w-5 h-5" /> Cerrar Sesión
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden print:overflow-visible">
        {/* Mobile Header */}
        <header className="lg:hidden flex items-center justify-between p-4 border-b border-border bg-surface/80 backdrop-blur-md print:hidden">
          <div className="flex items-center gap-3">
            <div className="bg-transparent p-1 rounded">
              <img src="/logo.png" alt="ATM Logo" className="w-6 h-6 object-contain" />
            </div>
            <h1 className="text-lg font-bold text-slate-900 tracking-tight">ATM</h1>
          </div>
          <button 
            onClick={() => setSidebarOpen(true)}
            className="p-2 bg-slate-100 rounded-lg text-slate-900"
          >
            <Menu className="w-6 h-6" />
          </button>
        </header>

        <main className="flex-1 overflow-y-auto p-4 md:p-8 print:p-0 print:overflow-visible">
          {children}
        </main>
      </div>
    </div>
  );
}

function App() {
  // Detector simple de nuevas versiones (para sugerir al usuario que recargue)
  useEffect(() => {
    const checkForUpdates = async () => {
      try {
        const res = await fetch(`/?t=${Date.now()}`);
        const text = await res.text();
        const currentScripts = Array.from(document.scripts).map(s => s.src).filter(s => s.includes('/assets/index-'));
        const match = text.match(/\/assets\/index-[^"]+\.js/g);
        if (match && currentScripts.length > 0) {
          const newScript = match[0];
          const currentScript = currentScripts[0];
          // Si el hash del archivo index-*.js cambió, hay una nueva versión
          if (!currentScript.includes(newScript)) {
            toast('¡Nueva versión de ATM disponible! Actualizando...', { 
              icon: '🔄', 
              duration: 4000,
              style: { background: '#22c55e', color: 'white', fontWeight: 'bold' } 
            });
            setTimeout(() => window.location.reload(), 4000);
          }
        }
      } catch (e) {
        // Ignorar si hay error de red
      }
    };

    // Revisar cada 2 minutos
    const interval = setInterval(checkForUpdates, 1000 * 120);
    return () => clearInterval(interval);
  }, []);

  return (
    <AuthProvider>
      <Toaster 
        position="top-right"
        toastOptions={{
          duration: 4000,
          success: {
            style: {
              background: '#ecfccb', // bg-lime-100
              color: '#3f6212', // text-lime-900
              border: '1px solid #a3e635',
              fontWeight: 'bold',
            },
            iconTheme: {
              primary: '#65a30d',
              secondary: '#fff',
            },
          },
          error: {
            style: {
              background: '#fee2e2', // bg-red-100
              color: '#991b1b', // text-red-900
              border: '1px solid #f87171',
              fontWeight: 'bold',
            },
            iconTheme: {
              primary: '#dc2626',
              secondary: '#fff',
            },
          },
        }}
      />
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/*" element={
            <ProtectedRoute>
              <Layout>
                <Routes>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/viveros" element={<ViverosList />} />
                  <Route path="/lotes" element={<Lotes />} />
                  <Route path="/especies" element={<Especies />} />
                  <Route path="/movimientos" element={<Movimientos />} />
                  <Route path="/mortalidad" element={<Mortalidad />} />
                  <Route path="/produccion" element={<Produccion />} />
                  <Route path="/etiquetas" element={<Etiquetas />} />
                  <Route path="/informes" element={<Informes />} />
                  <Route path="/configuracion" element={<Configuracion />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                  <Route path="/mesones" element={<Mesones />} />
                  <Route path="/bandejas" element={<Bandejas />} />
                  <Route path="/trazabilidad" element={<Scanner />} />
                  <Route path="/viveros/:id" element={<ViveroDetails />} />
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
