import { useState, useEffect } from 'react';
import { Shield, Plus, Edit, Trash2, Key, CheckSquare, Settings } from 'lucide-react';
import { viveroService, type Usuario } from '../../lib/api/viveroService';
import { useAuth } from '../../contexts/AuthContext';
import toast from 'react-hot-toast';

export default function Usuarios() {
  const { user } = useAuth();
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form State
  const [nombre, setNombre] = useState('');
  const [pin, setPin] = useState('');
  const [rol, setRol] = useState('Operario');
  const [activo, setActivo] = useState(true);
  const [puedeEditar, setPuedeEditar] = useState(false);
  const [puedeEliminar, setPuedeEliminar] = useState(false);
  
  // Modulos permitidos
  const modulosDisponibles = [
    { id: '/viveros', name: 'Invernaderos' },
    { id: '/mesones', name: 'Mesones' },
    { id: '/lotes', name: 'Lotes' },
    { id: '/especies', name: 'Especies' },
    { id: '/movimientos', name: 'Movimientos' },
    { id: '/mortalidad', name: 'Mortalidad' },
    { id: '/produccion', name: 'Producción' },
    { id: '/clima', name: 'Clima' },
    { id: '/aplicaciones', name: 'Aplicaciones' },
    { id: '/trazabilidad', name: 'Trazabilidad' },
    { id: '/etiquetas', name: 'Etiquetas' },
    { id: '/informes', name: 'Informes' },
    { id: '/configuracion', name: 'Configuración' }
  ];
  
  const [modulosAcceso, setModulosAcceso] = useState<string[]>([]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await viveroService.getUsuarios();
      setUsuarios(data);
    } catch (error) {
      toast.error('Error al cargar usuarios');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleModulo = (modId: string) => {
    setModulosAcceso(prev => 
      prev.includes(modId) ? prev.filter(p => p !== modId) : [...prev, modId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombre || !pin || !rol) {
      toast.error('Nombre, PIN y Rol son obligatorios');
      return;
    }
    
    setIsSubmitting(true);
    try {
      const payload = {
        nombre,
        pin,
        rol,
        activo,
        modulosAcceso: modulosAcceso.join(','),
        puedeEditar,
        puedeEliminar
      };

      if (editingId) {
        await viveroService.actualizarUsuario(editingId, payload);
        toast.success('Usuario actualizado exitosamente');
      } else {
        await viveroService.crearUsuario(payload);
        toast.success('Usuario creado exitosamente');
      }
      await loadData();
      resetForm();
    } catch (error: any) {
      toast.error(error.message || 'Error al guardar usuario');
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setNombre('');
    setPin('');
    setRol('Operario');
    setActivo(true);
    setPuedeEditar(false);
    setPuedeEliminar(false);
    setModulosAcceso([]);
    setEditingId(null);
    setShowForm(false);
  };

  const openEdit = (u: Usuario) => {
    setNombre(u.nombre);
    setPin(u.pin || '');
    setRol(u.rol);
    setActivo(u.activo);
    setPuedeEditar(u.puedeEditar === true);
    setPuedeEliminar(u.puedeEliminar === true);
    setModulosAcceso(u.modulosAcceso && u.modulosAcceso !== '*' ? u.modulosAcceso.split(',') : (u.modulosAcceso === '*' ? modulosDisponibles.map(m=>m.id) : []));
    setEditingId(u.id);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('¿Estás seguro de eliminar este usuario?')) return;
    try {
      await viveroService.eliminarUsuario(id);
      toast.success('Usuario eliminado');
      await loadData();
    } catch (e: any) {
      toast.error(e.message || 'Error al eliminar');
    }
  };

  if (!user?.rol?.toLowerCase().includes('admin')) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <Shield className="w-16 h-16 text-red-200 mb-4" />
        <h2 className="text-2xl font-bold text-slate-800">Acceso Restringido</h2>
        <p className="text-slate-500 mt-2 max-w-md">No tienes privilegios de Administrador para gestionar usuarios.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">Gestión de Usuarios</h1>
          <p className="text-slate-500 mt-1 font-medium">Administra tu equipo, sus accesos y permisos operacionales.</p>
        </div>
      </header>

      {/* FAB Button for Creation */}
      <button
        onClick={() => { resetForm(); setShowForm(true); }}
        className="fixed bottom-8 right-8 bg-primary text-white p-4 rounded-full shadow-xl hover:shadow-2xl hover:bg-primary/90 hover:-translate-y-1 transition-all z-50 flex items-center justify-center group"
        title="Crear Nuevo Usuario"
      >
        <Plus className="w-6 h-6" />
        <span className="max-w-0 overflow-hidden whitespace-nowrap group-hover:max-w-xs group-hover:ml-2 group-hover:mr-1 transition-all duration-300 font-bold">
          Nuevo Usuario
        </span>
      </button>

      {/* Modal Form */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/50 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl w-full max-w-4xl shadow-2xl border border-slate-200 flex flex-col max-h-[95vh] sm:max-h-[90vh]">
            <div className="flex justify-between items-center p-5 sm:p-6 border-b border-slate-100 shrink-0">
              <h2 className="text-xl sm:text-2xl font-bold text-slate-800 flex items-center gap-2">
                <Shield className="w-5 h-5 sm:w-6 sm:h-6 text-primary" /> 
                {editingId ? 'Editar Usuario' : 'Nuevo Usuario'}
              </h2>
              <button type="button" onClick={resetForm} className="text-slate-400 hover:text-slate-600 font-medium text-sm">Cerrar</button>
            </div>
            
          <form onSubmit={handleSubmit} className="flex flex-col overflow-hidden min-h-0 flex-1">
            <div className="p-5 sm:p-6 overflow-y-auto custom-scrollbar space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Nombre Completo</label>
                <input 
                  type="text" 
                  value={nombre} 
                  onChange={e => setNombre(e.target.value)} 
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all font-medium"
                  required 
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">PIN de Acceso</label>
                <div className="relative">
                  <Key className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input 
                    type="text" 
                    value={pin} 
                    onChange={e => setPin(e.target.value)} 
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all font-mono font-bold tracking-widest text-lg"
                    required 
                    maxLength={6}
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Rol</label>
                <select 
                  value={rol} 
                  onChange={e => setRol(e.target.value)} 
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all font-medium"
                >
                  <option value="Operario">Operario</option>
                  <option value="Administrador">Administrador</option>
                  <option value="Lector">Solo Lectura</option>
                </select>
              </div>
              <div className="flex flex-col justify-center">
                <label className="flex items-center gap-2 cursor-pointer mt-6">
                  <input 
                    type="checkbox" 
                    checked={activo} 
                    onChange={e => setActivo(e.target.checked)} 
                    className="w-5 h-5 text-primary rounded border-slate-300 focus:ring-primary"
                  />
                  <span className="font-bold text-slate-700">Usuario Activo</span>
                </label>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-6">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-4 flex items-center gap-2">
                <Settings className="w-4 h-4" /> Privilegios de Acceso
              </h3>
              
              <div className="flex flex-wrap gap-6 mb-6 bg-slate-50 p-4 rounded-xl border border-slate-100">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={puedeEditar} 
                    onChange={e => setPuedeEditar(e.target.checked)} 
                    className="w-5 h-5 text-blue-500 rounded border-slate-300 focus:ring-blue-500"
                  />
                  <span className="font-bold text-slate-700">Puede Editar Datos</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={puedeEliminar} 
                    onChange={e => setPuedeEliminar(e.target.checked)} 
                    className="w-5 h-5 text-red-500 rounded border-slate-300 focus:ring-red-500"
                  />
                  <span className="font-bold text-slate-700">Puede Eliminar Datos</span>
                </label>
              </div>

              <h4 className="text-sm font-bold text-slate-700 mb-3">Módulos Permitidos</h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {modulosDisponibles.map(mod => (
                  <label key={mod.id} className="flex items-center gap-2 p-3 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer transition-colors bg-white">
                    <input 
                      type="checkbox" 
                      checked={modulosAcceso.includes(mod.id) || modulosAcceso.includes('*')} 
                      onChange={() => handleToggleModulo(mod.id)} 
                      disabled={modulosAcceso.includes('*')}
                      className="w-4 h-4 text-primary rounded border-slate-300 focus:ring-primary"
                    />
                    <span className="text-sm font-medium text-slate-600">{mod.name}</span>
                  </label>
                ))}
                <label className="flex items-center gap-2 p-3 rounded-lg border border-primary/30 bg-primary/5 cursor-pointer transition-colors col-span-2 md:col-span-4">
                  <input 
                    type="checkbox" 
                    checked={modulosAcceso.includes('*')} 
                    onChange={(e) => setModulosAcceso(e.target.checked ? ['*'] : [])} 
                    className="w-4 h-4 text-primary rounded border-primary focus:ring-primary"
                  />
                  <span className="text-sm font-bold text-primary">Otorgar acceso total a todos los módulos actuales y futuros (Acceso Administrador)</span>
                </label>
              </div>
            </div>
            </div>

            <div className="flex justify-end gap-3 p-5 sm:p-6 border-t border-slate-100 bg-slate-50 shrink-0 rounded-b-2xl">
              <button 
                type="button" 
                onClick={resetForm} 
                className="px-6 py-2 rounded-lg font-bold text-slate-600 hover:bg-slate-100 transition-colors"
              >
                Cancelar
              </button>
              <button 
                type="submit" 
                disabled={isSubmitting}
                className="px-6 py-2 rounded-lg font-bold bg-primary text-white hover:bg-primary/90 transition-colors flex items-center gap-2 disabled:opacity-50"
              >
                {isSubmitting ? 'Guardando...' : editingId ? 'Actualizar Usuario' : 'Guardar Usuario'}
              </button>
            </div>
          </form>
          </div>
        </div>
      )}

      {loading ? (
        <div className="text-center py-12 text-slate-500 animate-pulse font-medium">Cargando directorio de usuarios...</div>
      ) : (
        <div className="bg-surface border border-border rounded-2xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-border">
                  <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Usuario</th>
                  <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Rol</th>
                  <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Permisos</th>
                  <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Estado</th>
                  <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {usuarios.map(u => (
                  <tr key={u.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center text-primary font-bold">
                          {u.nombre.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-bold text-slate-900">{u.nombre}</p>
                          <p className="text-[10px] font-mono text-slate-400">ID: {u.id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <span className="inline-block px-2.5 py-1 bg-slate-100 text-slate-600 rounded text-xs font-bold border border-slate-200">
                        {u.rol}
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="flex gap-1.5 flex-wrap">
                        {u.puedeEditar && <span className="px-2 py-0.5 bg-blue-50 text-blue-600 text-[10px] font-bold rounded border border-blue-100">Editar</span>}
                        {u.puedeEliminar && <span className="px-2 py-0.5 bg-red-50 text-red-600 text-[10px] font-bold rounded border border-red-100">Eliminar</span>}
                        {u.modulosAcceso === '*' ? (
                          <span className="px-2 py-0.5 bg-emerald-50 text-emerald-600 text-[10px] font-bold rounded border border-emerald-100">Todos los Módulos</span>
                        ) : (
                          <span className="text-[10px] text-slate-500">{u.modulosAcceso?.split(',').length || 0} módulos</span>
                        )}
                      </div>
                    </td>
                    <td className="p-4">
                      {u.activo ? (
                        <span className="inline-flex items-center gap-1.5 text-emerald-600 text-xs font-bold">
                          <span className="w-2 h-2 rounded-full bg-emerald-500"></span> Activo
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-slate-400 text-xs font-bold">
                          <span className="w-2 h-2 rounded-full bg-slate-300"></span> Inactivo
                        </span>
                      )}
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex justify-end gap-2">
                        <button onClick={() => openEdit(u)} className="p-2 text-slate-400 hover:text-primary transition-colors bg-white border border-slate-200 rounded shadow-sm hover:shadow">
                          <Edit className="w-4 h-4" />
                        </button>
                        <button onClick={() => handleDelete(u.id)} className="p-2 text-slate-400 hover:text-red-500 transition-colors bg-white border border-slate-200 rounded shadow-sm hover:shadow" disabled={u.id === user?.id}>
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {usuarios.length === 0 && (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-slate-500 font-medium">No hay usuarios registrados.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
