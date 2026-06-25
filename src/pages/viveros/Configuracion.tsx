import { useState } from 'react';
import { User, Bell, Shield, Moon, Monitor, CheckCircle, AlertOctagon, Key, Save } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { viveroService } from '../../lib/api/viveroService';
import toast from 'react-hot-toast';

export default function Configuracion() {
  const { user, updateLocalUser } = useAuth();
  const [notifications, setNotifications] = useState(true);
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('atm_dark_mode') === 'true');
  const [isResetting, setIsResetting] = useState(false);
  
  // My Profile State
  const [editNombre, setEditNombre] = useState(user?.nombre || '');
  const [editPin, setEditPin] = useState('');
  const [isUpdatingSelf, setIsUpdatingSelf] = useState(false);

  const handleToggleDarkMode = () => {
    const newVal = !darkMode;
    setDarkMode(newVal);
    localStorage.setItem('atm_dark_mode', String(newVal));
    if (newVal) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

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

  const handleUpdateSelf = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setIsUpdatingSelf(true);
    
    try {
      const updateData: any = { nombre: editNombre };
      if (editPin && editPin.trim().length > 0) {
        updateData.pin = editPin;
      }
      
      await viveroService.actualizarUsuario(user.id, updateData);
      updateLocalUser({ ...user, nombre: editNombre });
      toast.success('Datos actualizados correctamente');
      setEditPin(''); // clear PIN field
    } catch (error: any) {
      toast.error('Error al actualizar datos: ' + error.message);
    } finally {
      setIsUpdatingSelf(false);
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
              <Shield className="w-4 h-4 text-slate-400" /> Mis Datos Personales
            </h3>
            
            <form onSubmit={handleUpdateSelf} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">Tu Nombre</label>
                <input 
                  type="text" 
                  value={editNombre}
                  onChange={(e) => setEditNombre(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all font-medium text-sm"
                  required
                />
              </div>
              
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">Nuevo PIN (Opcional)</label>
                <div className="relative">
                  <Key className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input 
                    type="password" 
                    value={editPin}
                    onChange={(e) => setEditPin(e.target.value)}
                    placeholder="Dejar en blanco para no cambiar"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-4 py-2 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all font-mono font-bold tracking-widest text-sm"
                    maxLength={6}
                  />
                </div>
                <p className="text-[10px] text-slate-400 mt-1">Si cambias el PIN, lo necesitarás para el próximo inicio de sesión.</p>
              </div>

              <button 
                type="submit"
                disabled={isUpdatingSelf}
                className="w-full py-2 bg-primary text-white rounded-lg text-sm font-bold flex items-center justify-center gap-2 hover:bg-primary/90 transition-colors disabled:opacity-50"
              >
                <Save className="w-4 h-4" /> 
                {isUpdatingSelf ? 'Guardando...' : 'Actualizar mis datos'}
              </button>
            </form>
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
                    <p className="text-sm text-slate-500">Cambia la apariencia visual de la app.</p>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" className="sr-only peer" checked={darkMode} onChange={handleToggleDarkMode} />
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
