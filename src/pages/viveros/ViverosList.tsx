import { useState, useEffect } from 'react';
import { Plus, MapPin, User, CheckCircle, XCircle, Edit, Trash2, ArrowRight, Leaf, Trees, X } from 'lucide-react';
import { viveroService, type Vivero } from '../../lib/api/viveroService';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import toast from 'react-hot-toast';
import InfoButton from '../../components/InfoButton';

export default function ViverosList() {
  const [viveros, setViveros] = useState<Vivero[]>([]);
  const [bandejas, setBandejas] = useState<any[]>([]);
  const [lotes, setLotes] = useState<any[]>([]);
  const [especies, setEspecies] = useState<any[]>([]);
  const [mortalidad, setMortalidad] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();
  const { user } = useAuth();

  // Form state
  const [nombre, setNombre] = useState('');
  const [ubicacion, setUbicacion] = useState('');
  const [responsable, setResponsable] = useState('');

  useEffect(() => {
    loadViveros();
  }, []);

  const loadViveros = async () => {
    setLoading(true);
    try {
      const [vivData, banData, lotData, espData, mortData] = await Promise.all([
        viveroService.getViveros(),
        viveroService.getBandejas(),
        viveroService.getLotes(),
        viveroService.getEspecies(),
        viveroService.getMortalidad()
      ]);
      setViveros(vivData);
      setBandejas(banData);
      setLotes(lotData);
      setEspecies(espData);
      setMortalidad(mortData);
    } catch (e: any) {
      toast.error('Error al cargar invernaderos: ' + (e.message || 'Error desconocido'));
    } finally {
      setLoading(false);
    }
  };

  const openForm = (vivero?: Vivero) => {
    if (vivero) {
      setEditingId(vivero.id);
      setNombre(vivero.nombre);
      setUbicacion(vivero.ubicacion);
      setResponsable(vivero.responsable);
    } else {
      setEditingId(null);
      setNombre('');
      setUbicacion('');
      setResponsable('');
    }
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      if (editingId) {
        await viveroService.actualizarVivero(editingId, { nombre, ubicacion, responsable });
        toast.success('Vivero actualizado correctamente');
      } else {
        await viveroService.crearVivero({ nombre, ubicacion, responsable, activo: true });
        toast.success('Vivero creado correctamente');
      }
      setShowForm(false);
      loadViveros();
    } catch (error: any) {
      toast.error(error.message || 'Error al guardar el vivero');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm("¿Está seguro de eliminar este Vivero? Esta acción no se puede deshacer.")) {
      try {
        await viveroService.eliminarVivero(id);
        toast.success('Vivero eliminado');
        loadViveros();
      } catch (error: any) {
        toast.error('Error al eliminar');
      }
    }
  };

  const handleVerMesones = (idVivero: string) => {
    navigate(`/mesones?vivero=${idVivero}`);
  };

  return (
    <div className="space-y-6 pb-20">
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-header-title">
            <span className="icon-badge icon-badge-primary"><Trees className="w-5 h-5" /></span>
            Invernaderos y Mesones
            <InfoButton
              title="Módulo Invernaderos"
              description="Este módulo sirve para administrar las instalaciones principales de tu vivero.\n\n• Crea y edita invernaderos y mesones.\n• Visualiza la capacidad total vs. uso real.\n• Accede a la ficha analítica de cada invernadero para ver estadísticas locales.\n• Revisa en la parte superior el KPI Global de todas las plantas vivas y muertas del sistema."
            />
          </h1>
          <p className="page-header-sub">Gestión global de capacidad, inventario y mortalidad.</p>
        </div>
      </div>

      {/* FAB */}
      {user?.puedeEditar && (
        <button
          onClick={() => openForm()}
          className="fab"
          title="Nuevo Invernadero"
        >
          <Plus className="w-6 h-6" />
          <span className="max-w-0 overflow-hidden whitespace-nowrap group-hover:max-w-xs group-hover:ml-2 group-hover:mr-1 transition-all duration-300 font-bold">
            Nuevo Invernadero
          </span>
        </button>
      )}

      {/* Modal Form - Premium */}
      {showForm && (
        <div className="modal-overlay">
          <div className="modal-content max-w-2xl">
            <div className="modal-header">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Trees className="w-5 h-5 text-primary" />
                {editingId ? 'Editar Invernadero' : 'Crear Nuevo Invernadero'}
              </h2>
              <button
                onClick={() => setShowForm(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="modal-body custom-scrollbar">
              <form id="vivero-form" onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="form-label">Nombre</label>
                  <input
                    required
                    type="text"
                    value={nombre}
                    onChange={e => setNombre(e.target.value)}
                    className="input-field"
                    placeholder="Ej. Talca Sur"
                  />
                </div>
                <div>
                  <label className="form-label">Ubicación</label>
                  <input
                    required
                    type="text"
                    value={ubicacion}
                    onChange={e => setUbicacion(e.target.value)}
                    className="input-field"
                    placeholder="Ciudad / Sector"
                  />
                </div>
                <div>
                  <label className="form-label">Responsable</label>
                  <input
                    required
                    type="text"
                    value={responsable}
                    onChange={e => setResponsable(e.target.value)}
                    className="input-field"
                    placeholder="Nombre del encargado"
                  />
                </div>
              </form>
            </div>
            <div className="modal-footer">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-5 py-2.5 text-slate-600 font-semibold hover:bg-slate-100 rounded-lg transition-colors text-sm"
              >
                Cancelar
              </button>
              <button
                type="submit"
                form="vivero-form"
                disabled={isSubmitting}
                className="btn-primary disabled:opacity-50"
              >
                {isSubmitting ? 'Guardando...' : (editingId ? 'Actualizar' : 'Guardar Invernadero')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Content */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="skeleton h-56 w-full" style={{ animationDelay: `${i * 0.1}s` }} />
          ))}
        </div>
      ) : (
        <div className="space-y-8">
          {/* Global KPIs by Species */}
          <div className="bg-surface border border-border rounded-2xl shadow-sm overflow-hidden">
            <div className="p-6 border-b border-border bg-slate-50">
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Leaf className="w-5 h-5 text-emerald-500" /> Inventario Global y Mortalidad (Todas las instalaciones)
              </h3>
            </div>
            <div className="p-6 grid grid-cols-2 md:grid-cols-4 gap-4">
              {(() => {
                const inv: Record<string, number> = {};
                const mort: Record<string, number> = {};

                bandejas.forEach(b => {
                  const lote = lotes.find(l => l.id === b.idLote);
                  const esp = lote ? especies.find(e => e.id === lote.idEspecie) : null;
                  const name = esp ? esp.nombre : 'Desconocida';
                  inv[name] = (inv[name] || 0) + Number(b.plantasActuales || 0);
                });

                mortalidad.forEach(m => {
                  const b = bandejas.find(ban => ban.id === m.idBandeja);
                  if (b) {
                    const lote = lotes.find(l => l.id === b.idLote);
                    const esp = lote ? especies.find(e => e.id === lote.idEspecie) : null;
                    const name = esp ? esp.nombre : 'Desconocida';
                    mort[name] = (mort[name] || 0) + Number(m.cantidad || 0);
                  }
                });

                const allSpecies = Array.from(new Set([...Object.keys(inv), ...Object.keys(mort)]));

                if (allSpecies.length === 0) {
                  return <div className="col-span-full text-slate-500 italic">No hay inventario registrado.</div>;
                }

                return allSpecies.map(nombreEsp => (
                  <div key={nombreEsp} className="stat-card">
                    <p className="text-xs font-bold text-slate-500 mb-1">{nombreEsp}</p>
                    <p className="text-2xl font-black text-slate-900 leading-none">{new Intl.NumberFormat('es-CL').format(inv[nombreEsp] || 0)}</p>
                    <p className="text-[10px] text-emerald-600 font-bold mb-2">plantas vivas totales</p>
                    <div className="pt-2 border-t border-slate-100">
                      <p className="text-sm font-bold text-red-500 leading-none">{new Intl.NumberFormat('es-CL').format(mort[nombreEsp] || 0)}</p>
                      <p className="text-[10px] text-red-400 font-bold">bajas globales</p>
                    </div>
                  </div>
                ));
              })()}
            </div>
          </div>

          {/* Viveros Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {viveros.length === 0 ? (
              <div className="col-span-full">
                <div className="empty-state">
                  <div className="empty-state-icon"><Trees className="w-6 h-6" /></div>
                  <p className="empty-state-title">Sin invernaderos registrados</p>
                  <p className="empty-state-desc">Crea el primer invernadero con el botón +</p>
                </div>
              </div>
            ) : (
              viveros.map(vivero => (
                <div key={vivero.id} className="bg-surface border border-border rounded-2xl flex flex-col shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group">
                  {/* Top gradient accent */}
                  <div className={`h-1.5 w-full ${vivero.activo ? 'bg-gradient-to-r from-primary to-emerald-400' : 'bg-gradient-to-r from-slate-300 to-slate-400'}`} />

                  {/* Premium faded background */}
                  <div
                    className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 opacity-5 group-hover:opacity-10 transition-all duration-500 pointer-events-none z-0"
                    style={{
                      backgroundImage: `url('/invernadero-bg.svg')`,
                      backgroundSize: 'contain',
                      backgroundRepeat: 'no-repeat',
                      backgroundPosition: 'center'
                    }}
                  />

                  <div className="relative z-10 p-6 flex flex-col h-full">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-xl font-bold text-slate-900">{vivero.nombre}</h3>
                        <p className="text-xs text-slate-500 font-mono mt-1">{vivero.id}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`badge ${vivero.activo ? 'badge-green' : 'badge-red'}`}>
                          {vivero.activo ? 'Activo' : 'Inactivo'}
                        </span>
                        {user?.puedeEditar && (
                          <button
                            onClick={() => openForm(vivero)}
                            className="icon-badge icon-badge-primary w-8 h-8"
                            title="Editar"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {user?.puedeEliminar && (
                          <button
                            onClick={() => handleDelete(vivero.id)}
                            className="icon-badge icon-badge-red w-8 h-8"
                            title="Eliminar"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="space-y-3 flex-1">
                      <div className="flex items-center gap-3 text-slate-600">
                        <MapPin className="w-4 h-4 text-slate-400" />
                        <span className="text-sm">{vivero.ubicacion}</span>
                      </div>
                      <div className="flex items-center gap-3 text-slate-600">
                        <User className="w-4 h-4 text-slate-400" />
                        <span className="text-sm">{vivero.responsable}</span>
                      </div>
                      <div className="flex items-center gap-3 text-slate-600">
                        {vivero.activo ? (
                          <><CheckCircle className="w-4 h-4 text-primary" /><span className="text-sm text-primary font-medium">Operativo</span></>
                        ) : (
                          <><XCircle className="w-4 h-4 text-red-500" /><span className="text-sm text-red-500 font-medium">Fuera de servicio</span></>
                        )}
                      </div>
                    </div>

                    <div className="mt-6 pt-4 border-t border-border space-y-2">
                      <button
                        onClick={() => navigate(`/viveros/${vivero.id}`)}
                        className="w-full flex justify-center items-center gap-2 px-4 py-2 bg-primary/10 text-primary rounded-lg text-sm font-bold hover:bg-primary hover:text-white transition-colors"
                      >
                        Ficha Analítica <ArrowRight className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleVerMesones(vivero.id)}
                        className="w-full flex justify-center items-center gap-2 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                      >
                        Gestionar Mesones
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
