import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import { Home, Trees, PackageSearch, Users, ClipboardCheck, Settings, LogOut, Menu } from 'lucide-react';
import { useState } from 'react';
import { cn } from './lib/utils';
import Dashboard from './pages/Dashboard';
import Obras from './pages/Obras';
import Inventario from './pages/Inventario';
import Formularios from './pages/Formularios';
import RRHH from './pages/RRHH';

function Layout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  const links = [
    { name: 'Dashboard Principal', path: '/', icon: <Home className="w-5 h-5" /> },
    { name: 'Gestión de Obras', path: '/obras', icon: <Trees className="w-5 h-5" /> },
    { name: 'Inventario y Logística', path: '/inventario', icon: <PackageSearch className="w-5 h-5" /> },
    { name: 'Formularios Terreno', path: '/formularios', icon: <ClipboardCheck className="w-5 h-5" /> },
    { name: 'Recursos Humanos', path: '/rrhh', icon: <Users className="w-5 h-5" /> },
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
        "fixed inset-y-0 left-0 z-50 w-64 bg-surface border-r border-border transform transition-transform duration-300 lg:relative lg:translate-x-0 flex flex-col",
        sidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="p-6 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="bg-white p-1 rounded-lg">
              <img src="/logo.png" alt="ATM Logo" className="w-8 h-8 object-contain" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white tracking-tight">ATM</h1>
              <p className="text-[10px] uppercase text-primary/80 font-black tracking-widest">Logística Forestal</p>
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
                    ? "bg-primary/20 text-accent border border-primary/30 shadow-[0_0_15px_rgba(46,204,113,0.1)]" 
                    : "text-slate-400 hover:bg-slate-800 hover:text-white"
                )}
              >
                {link.icon}
                {link.name}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-border space-y-2">
          <button className="flex w-full items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 text-slate-400 hover:bg-slate-800 hover:text-white font-medium">
            <Settings className="w-5 h-5" /> Configuración
          </button>
          <button className="flex w-full items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 text-red-400 hover:bg-red-500/10 hover:text-red-300 font-medium">
            <LogOut className="w-5 h-5" /> Cerrar Sesión
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        {/* Mobile Header */}
        <header className="lg:hidden flex items-center justify-between p-4 border-b border-border bg-surface/50 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <div className="bg-white p-1 rounded text-white">
              <img src="/logo.png" alt="ATM Logo" className="w-6 h-6 object-contain" />
            </div>
            <h1 className="text-lg font-bold text-white tracking-tight">ATM</h1>
          </div>
          <button 
            onClick={() => setSidebarOpen(true)}
            className="p-2 bg-slate-800 rounded-lg text-white"
          >
            <Menu className="w-6 h-6" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-4 md:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}

function App() {
  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/obras" element={<Obras />} />
          <Route path="/inventario" element={<Inventario />} />
          <Route path="/formularios" element={<Formularios />} />
          <Route path="/rrhh" element={<RRHH />} />
        </Routes>
      </Layout>
    </Router>
  );
}

export default App;
