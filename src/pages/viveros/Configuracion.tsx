import { useState } from 'react';
import { User, Bell, Shield, Moon, Monitor, CheckCircle, AlertOctagon } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { viveroService } from '../../lib/api/viveroService';
import toast from 'react-hot-toast';

export default function Configuracion() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState(true);
  const [darkMode, setDarkMode] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  const handleSave = () => {
    toast.success('Configuraciones guardadas localmente.');
  };

  const handleFactoryReset = async () => {
    const confirm1 = window.confirm("⚠️ ADVERTENCIA CRÍTICA ⚠️\n\n¿Estás absolutamente seguro de que quieres BORRAR TODA LA BASE DE DATOS?\n\nEsto eliminará todos los registros de Invernaderos, Mesones, Lotes, Bandejas, etc. (Excepto los usuarios). Esta acción NO SE PUEDE DESHACER.");
    if (!confirm1) return;
    
    const confirm2 = window.prompt("Para confirmar la eliminación total, escribe la palabra: RESETEAR");
    if (confirm2 !== "RESETEAR") {
      toast.error('Reinicio cancelado. La palabra no coincide.');
      return;
    }

    setIsResetting(true);
    try {
      await viveroService.factoryReset();
      toast.success('Base de datos reiniciada a cero. Los IDs empezarán en 001.');
      setTimeout(() => {
        window.location.href = '/';
      }, 2000);
    } catch (e: any) {
      toast.error('Error al reiniciar: ' + e.message);
      setIsResetting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <header className="mb-8 print:hidden">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Configuración de Usuario</h1>
        <p className="text-slate-500 mt-1">Ajusta tus preferencias personales y de sistema.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        
        {/* Columna de Perfil */}
        <div className="col-span-1 space-y-6">
          <div className="bg-surface border border-border p-6 rounded-2xl shadow-sm flex flex-col items-center text-center">
            <div className="w-24 h-24 bg-primary/10 rounded-full flex items-center justify-center mb-4">
              <User className="w-12 h-12 text-primary" />
            </div>
            <h2 className="text-xl font-bold text-slate-900">{user?.nombre || 'Usuario'}</h2>
            <p className="text-sm text-slate-500 font-mono mt-1">ID: {user?.id || '---'}</p>
            <span className="mt-3 px-3 py-1 bg-slate-100 text-slate-600 rounded-full text-xs font-medium border border-slate-200">
              Rol: {user?.rol || 'Administrador'}
            </span>
          </div>

          <div className="bg-surface border border-border p-6 rounded-2xl shadow-sm">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4 flex items-center gap-2">
              <Shield className="w-4 h-4 text-slate-400" /> Seguridad
            </h3>
            <p className="text-xs text-slate-500 mb-4">Para cambiar tu PIN de acceso o rol, contacta a un administrador de base de datos.</p>
            <button className="w-full py-2 bg-slate-100 text-slate-400 rounded-lg text-sm font-medium cursor-not-allowed">
              Cambiar PIN (Bloqueado)
            </button>
          </div>
        </div>

        {/* Columna de Ajustes */}
        <div className="col-span-1 md:col-span-2 space-y-6">
          <div className="bg-surface border border-border p-6 rounded-2xl shadow-sm">
            <h3 className="text-lg font-bold text-slate-900 mb-6">Preferencias de la Aplicación</h3>
            
            <div className="space-y-6">
              {/* Notificaciones */}
              <div className="flex items-center justify-between pb-6 border-b border-border">
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-blue-50 text-blue-500 rounded-lg">
                    <Bell className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900">Notificaciones de Sistema</h4>
                    <p className="text-sm text-slate-500">Recibe alertas sobre nuevas versiones y errores.</p>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" className="sr-only peer" checked={notifications} onChange={() => setNotifications(!notifications)} />
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                </label>
              </div>

              {/* Tema Visual */}
              <div className="flex items-center justify-between pb-6 border-b border-border">
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-slate-100 text-slate-600 rounded-lg">
                    <Moon className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900">Modo Oscuro</h4>
                    <p className="text-sm text-slate-500">Cambia la apariencia visual de la app (Demo).</p>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" className="sr-only peer" checked={darkMode} onChange={() => setDarkMode(!darkMode)} />
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-slate-800"></div>
                </label>
              </div>

              {/* Dispositivo */}
              <div className="flex items-center justify-between">
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-emerald-50 text-emerald-500 rounded-lg">
                    <Monitor className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900">Animaciones de Interfaz</h4>
                    <p className="text-sm text-slate-500">Activa o desactiva las transiciones suaves.</p>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" className="sr-only peer" checked={true} readOnly />
                  <div className="w-11 h-6 bg-primary peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all"></div>
                </label>
              </div>

            </div>

            <div className="mt-8 pt-6 border-t border-border flex justify-end">
              <button onClick={handleSave} className="flex items-center gap-2 bg-primary text-white px-6 py-2 rounded-lg font-bold hover:bg-primary/90 transition-colors shadow-sm">
                <CheckCircle className="w-5 h-5" /> Guardar Preferencias
              </button>
            </div>
          </div>

          {/* DANGER ZONE - Solo Administradores */}
          {user?.rol?.toLowerCase().includes('admin') && (
            <div className="bg-red-50 border border-red-200 p-6 rounded-2xl shadow-sm mt-8">
              <h3 className="text-lg font-black text-red-700 mb-2 flex items-center gap-2">
                <AlertOctagon className="w-5 h-5" /> Zona de Peligro (Admin)
              </h3>
              <p className="text-sm text-red-600 mb-6">
                El siguiente botón eliminará <strong>absolutamente todos los datos operativos</strong> del sistema (Invernaderos, Mesones, Bandejas, Movimientos, etc.) para comenzar la aplicación desde cero. Los IDs de creación volverán a inicializarse en 001. Las cuentas de usuario no serán eliminadas.
              </p>
              <button 
                onClick={handleFactoryReset}
                disabled={isResetting}
                className="flex items-center justify-center w-full md:w-auto gap-2 bg-white text-red-600 border border-red-200 px-6 py-3 rounded-lg font-black hover:bg-red-600 hover:text-white transition-all shadow-sm disabled:opacity-50"
              >
                <AlertOctagon className="w-5 h-5" /> {isResetting ? 'Borrando Base de Datos...' : 'RESETEAR APLICACIÓN A CERO'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
