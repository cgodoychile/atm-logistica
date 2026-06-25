import { useState, useEffect } from 'react';
import { Plus, CheckSquare, Edit, Trash2, ArrowRight, Boxes } from 'lucide-react';
import { viveroService, type Meson, type Vivero } from '../../lib/api/viveroService';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import toast from 'react-hot-toast';
import InfoButton from '../../components/InfoButton';

export default function Mesones() {
  const [searchParams] = useSearchParams();
  const idViveroParam = searchParams.get('vivero');
  const navigate = useNavigate();
  const { user } = useAuth();

  const [mesones, setMesones] = useState<Meson[]>([]);
  const [viveros, setViveros] = useState<Vivero[]>([]);
  const [bandejas, setBandejas] = useState<any[]>([]);
  const [lotes, setLotes] = useState<any[]>([]);
  const [especies, setEspecies] = useState<any[]>([]);
  const [mortalidad, setMortalidad] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Form state
  const [nombre, setNombre] = useState('');
  const [codigoUnico, setCodigoUnico] = useState('');
  const [capacidadBandejas, setCapacidadBandejas] = useState<number>(0);
  const [idVivero, setIdVivero] = useState(idViveroParam || '');

  useEffect(() => {
    loadData();
  }, [idViveroParam]);

  const loadData = async () => {
    setLoading(true);
    const [mesonesData, viverosData, bandejasData, lotesData, especiesData, mortData] = await Promise.all([
      viveroService.getMesones(idViveroParam || undefined),
      viveroService.getViveros(),
      viveroService.getBandejas(),
      viveroService.getLotes(),
      viveroService.getEspecies(),
      viveroService.getMortalidad()
    ]);
    setMesones(mesonesData);
    setViveros(viverosData);
    setBandejas(bandejasData);
    setLotes(lotesData);
    setEspecies(especiesData);
    setMortalidad(mortData);
    if (idViveroParam && !idVivero) {
      setIdVivero(idViveroParam);
    }
    setLoading(false);
  };

  const openForm = (meson?: Meson) => {
    if (meson) {
      setEditingId(meson.id);
      setNombre(meson.nombre);
      setCodigoUnico(meson.codigoUnico || '');
      setCapacidadBandejas(meson.capacidadBandejas);
      setIdVivero(meson.idVivero);
    } else {
      setEditingId(null);
      const targetVivero = idViveroParam || (viveros.length > 0 ? viveros[0].id : '');
      const mesonesVivero = mesones.filter(m => m.idVivero === targetVivero);
      const corr = mesonesVivero.length + 1;
      setNombre(`Mesón ${corr}`);
      setCodigoUnico(`M-${corr.toString().padStart(3, '0')}`);
      setCapacidadBandejas(100);
      setIdVivero(targetVivero);
    }
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      if (editingId) {
        await viveroService.actualizarMeson(editingId, { nombre, codigoUnico: codigoUnico.toUpperCase(), capacidadBandejas: Number(capacidadBandejas), idVivero });
        toast.success('Mesón actualizado');
      } else {
        await viveroService.crearMeson({ nombre, codigoUnico: codigoUnico.toUpperCase(), capacidadBandejas: Number(capacidadBandejas), idVivero });
        toast.success('Mesón creado');
      }
      setShowForm(false);
      loadData();
    } catch (error: any) {
      toast.error(error.message || 'Error al guardar');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm("¿Está seguro de eliminar este Mesón?")) {
      try {
        await viveroService.eliminarMeson(id);
        toast.success('Mesón eliminado');
        loadData();
      } catch (error: any) {
        toast.error('Error al eliminar');
      }
    }
  };

  const handleVerBandejas = (idMeson: string) => {
    navigate(`/bandejas?meson=${idMeson}`);
  };

  return (
    <div className="space-y-6">
      <header className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            Gestión de Mesones
            <InfoButton 
              title="Módulo Mesones" 
              description="Los mesones son las mesas o plataformas dentro de los invernaderos donde colocas las bandejas.\n\n• Deben asignarse a un invernadero específico.\n• Tienen una capacidad máxima de bandejas para medir ocupación.\n• Se muestra el total de plantas vivas y el historial de bajas directamente sobre las bandejas apoyadas en este mesón." 
            />
          </h1>
          <p className="text-slate-500 mt-1">
            {idViveroParam 
              ? `Mesones del vivero seleccionado` 
              : `Control de estructuras físicas por invernadero.`}
          </p>
        </div>
      </header>

      {user?.puedeEditar && (
        <button 
          onClick={() => openForm()}
          className="fixed bottom-8 right-8 bg-primary text-white p-4 rounded-full shadow-xl hover:shadow-2xl hover:bg-primary/90 hover:-translate-y-1 transition-all z-50 flex items-center justify-center group"
          title="Nuevo Mesón"
        >
          <Plus className="w-6 h-6" />
          <span className="max-w-0 overflow-hidden whitespace-nowrap group-hover:max-w-xs group-hover:ml-2 group-hover:mr-1 transition-all duration-300 font-bold">
            Nuevo Mesón
          </span>
        </button>
      )}

      {/* Modal Form */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-3xl p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto custom-scrollbar">
            <h2 className="text-2xl font-bold text-slate-900 mb-6">
              {editingId ? 'Editar Mesón' : 'Crear Nuevo Mesón'}
            </h2>
            <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">Vivero Asignado</label>
                <select 
                  required
                  value={idVivero}
                  onChange={e => setIdVivero(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-slate-900 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                  disabled={!!idViveroParam && !editingId}
                >
                  <option value="">Seleccione Invernadero</option>
                  {viveros.map(v => (
                    <option key={v.id} value={v.id}>{v.nombre}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">Nombre del Mesón</label>
                <input 
                  required
                  type="text" 
                  value={nombre}
                  onChange={e => setNombre(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-slate-900 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                  placeholder="Ej. Mesón A-01"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">Código Único (Ej: M1)</label>
                <input 
                  required
                  type="text" 
                  value={codigoUnico}
                  onChange={e => setCodigoUnico(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ''))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-slate-900 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary uppercase font-mono"
                  placeholder="Ej. M1"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">Capacidad (Bandejas)</label>
                <input 
                  required
                  type="number" 
                  min="1"
                  value={capacidadBandejas || ''}
                  onChange={e => setCapacidadBandejas(Number(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-slate-900 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                  placeholder="Ej. 250"
                />
              </div>
              
              <div className="md:col-span-3 flex justify-end gap-3 mt-4 pt-4 border-t border-slate-100">
                <button 
                  type="button" 
                  onClick={() => setShowForm(false)}
                  className="px-6 py-2.5 rounded-lg text-slate-600 font-medium hover:bg-slate-100 transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  type="submit" 
                  disabled={isSubmitting}
                  className="px-6 py-2.5 bg-primary text-white font-bold rounded-lg hover:bg-primary/90 transition-colors shadow-sm disabled:opacity-50"
                >
                  {isSubmitting ? 'Guardando...' : (editingId ? 'Actualizar' : 'Guardar Mesón')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {loading ? (
        <div className="text-slate-900 animate-pulse">Cargando mesones...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...mesones].sort((a, b) => {
            const viveroA = viveros.find(v => v.id === a.idVivero)?.nombre || '';
            const viveroB = viveros.find(v => v.id === b.idVivero)?.nombre || '';
            const cmp = viveroA.localeCompare(viveroB);
            if (cmp !== 0) return cmp;
            return (a.codigoUnico || a.nombre).localeCompare((b.codigoUnico || b.nombre), undefined, { numeric: true });
          }).map(meson => {
            const bandejasDelMeson = bandejas.filter(b => String(b.idMeson) === String(meson.id));
            const lotesUnicos = Array.from(new Set(bandejasDelMeson.map(b => b.idLote))).filter(Boolean);
            const lotesInfo = lotesUnicos.map(idLote => {
              const lote = lotes.find(l => String(l.id) === String(idLote));
              const especie = lote ? especies.find(e => String(e.id) === String(lote.idEspecie)) : null;
              return {
                numeroLote: lote?.numeroLote || idLote,
                especie: especie?.nombre || 'Desc.'
              };
            });
            
            // Cálculos de Vivas y Muertas
            const plantasVivas = bandejasDelMeson.reduce((acc, b) => acc + Number(b.plantasActuales || 0), 0);
            const bandejasIds = bandejasDelMeson.map(b => String(b.id));
            const muertasDelMeson = mortalidad.filter(m => bandejasIds.includes(String(m.idBandeja)));
            const plantasMuertas = muertasDelMeson.reduce((acc, m) => acc + Number(m.cantidad || 0), 0);

            return (
              <div key={meson.id} className="bg-surface border border-border p-6 rounded-2xl flex flex-col shadow-sm hover:shadow-md transition-shadow">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-xl font-bold text-slate-900 flex items-center flex-wrap gap-2">
                      <span className="bg-slate-100 px-2 py-0.5 rounded text-sm font-mono text-slate-500 border border-slate-200 shadow-sm">{meson.codigoUnico || 'S/C'}</span>
                      {meson.nombre}
                    </h3>
                    <p className="text-[10px] text-slate-400 font-mono mt-1 px-1">ID: {meson.id}</p>
                  </div>
                  <div className="flex gap-2">
                    {user?.puedeEditar && (
                      <button onClick={() => openForm(meson)} className="text-slate-400 hover:text-secondary" title="Editar">
                        <Edit className="w-5 h-5" />
                      </button>
                    )}
                    {user?.puedeEliminar && (
                      <button onClick={() => handleDelete(meson.id)} className="text-slate-400 hover:text-red-500" title="Eliminar">
                        <Trash2 className="w-5 h-5" />
                      </button>
                    )}
                  </div>
                </div>
                
                <div className="space-y-3 flex-1">
                  <div className="flex items-center gap-3 text-slate-600">
                    <CheckSquare className="w-4 h-4 text-slate-400" />
                    <span className="text-sm">Capacidad: <strong>{meson.capacidadBandejas}</strong> bandejas</span>
                  </div>
                  
                  <div className="flex items-center gap-3 text-slate-600">
                    <Boxes className="w-4 h-4 text-slate-400" />
                    <span className="text-sm">Ocupación: <strong>{bandejasDelMeson.length}</strong> bandejas</span>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2 mt-2">
                    <div className="bg-emerald-50 border border-emerald-100 p-2 rounded-lg text-center">
                      <p className="text-xl font-black text-emerald-600 leading-none">{new Intl.NumberFormat('es-CL').format(plantasVivas)}</p>
                      <p className="text-[10px] font-bold text-emerald-800 uppercase mt-1 tracking-wider">Vivas</p>
                    </div>
                    <div className="bg-red-50 border border-red-100 p-2 rounded-lg text-center">
                      <p className="text-xl font-black text-red-500 leading-none">{new Intl.NumberFormat('es-CL').format(plantasMuertas)}</p>
                      <p className="text-[10px] font-bold text-red-800 uppercase mt-1 tracking-wider">Bajas</p>
                    </div>
                  </div>

                  {!idViveroParam && (
                    <div className="flex items-center gap-3 text-slate-600">
                      <span className="text-xs bg-slate-100 px-2 py-1 rounded text-slate-600 font-medium">
                        {viveros.find(v => v.id === meson.idVivero)?.nombre || 'Vivero Desconocido'}
                      </span>
                    </div>
                  )}

                  <div className="pt-3 mt-3 border-t border-slate-100">
                    <p className="text-[10px] font-bold text-slate-400 uppercase mb-2 tracking-wider">Variedades Actuales</p>
                    {lotesInfo.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {lotesInfo.map((info, idx) => (
                          <div key={idx} className="flex items-center gap-1 bg-emerald-50 border border-emerald-100 px-2 py-1 rounded shadow-sm">
                            <span className="text-[10px] font-bold text-emerald-800">Lote {info.numeroLote}</span>
                            <span className="text-[10px] font-medium text-emerald-600 border-l border-emerald-200 pl-1">{info.especie}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400 italic">Mesón vacío (Sin lotes asignados)</p>
                    )}
                  </div>
                </div>

              <div className="mt-6 pt-4 border-t border-border">
                <button 
                  onClick={() => handleVerBandejas(meson.id)}
                  className="w-full flex justify-center items-center gap-2 text-sm font-medium text-primary hover:text-secondary transition-colors"
                >
                  Ver Bandejas Asignadas <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
            );
          })}
          {mesones.length === 0 && (
             <div className="col-span-full py-12 text-center text-slate-500">
               No hay mesones registrados{idViveroParam && ' en este vivero'}.
             </div>
          )}
        </div>
      )}
    </div>
  );
}
