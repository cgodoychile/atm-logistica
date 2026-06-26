import { useState, useEffect } from 'react';
import { Plus, CheckSquare, Edit, Trash2, ArrowRight, Boxes, X } from 'lucide-react';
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
    try {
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
    } catch (e: any) {
      toast.error('Error al cargar mesones: ' + e.message);
    } finally {
      setLoading(false);
    }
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
    if (window.confirm('¿Está seguro de eliminar este Mesón?')) {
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
    <div className="space-y-6 pb-20">
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-header-title">
            <span className="icon-badge icon-badge-primary">
              <Boxes className="w-5 h-5" />
            </span>
            Gestión de Mesones
            <InfoButton
              title="Módulo Mesones"
              description={"Los mesones son las mesas o plataformas dentro de los invernaderos donde colocas las bandejas.\n\n• Deben asignarse a un invernadero específico.\n• Tienen una capacidad máxima de bandejas para medir ocupación.\n• Se muestra el total de plantas vivas y el historial de bajas directamente sobre las bandejas apoyadas en este mesón."}
            />
          </h1>
          <p className="page-header-sub">
            {idViveroParam
              ? 'Mesones del vivero seleccionado'
              : 'Control de estructuras físicas por invernadero.'}
          </p>
        </div>
      </div>

      {/* FAB */}
      {user?.puedeEditar && (
        <button
          onClick={() => openForm()}
          className="fab"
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
        <div className="modal-overlay">
          <div className="modal-content max-w-2xl">
            <div className="modal-header">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Boxes className="w-5 h-5 text-primary" />
                {editingId ? 'Editar Mesón' : 'Crear Nuevo Mesón'}
              </h2>
              <button
                onClick={() => setShowForm(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="modal-body custom-scrollbar">
              <form id="form-meson" onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="form-label">Vivero Asignado</label>
                  <select
                    required
                    value={idVivero}
                    onChange={e => setIdVivero(e.target.value)}
                    className="select-field"
                    disabled={!!idViveroParam && !editingId}
                  >
                    <option value="">Seleccione Invernadero</option>
                    {viveros.map(v => (
                      <option key={v.id} value={v.id}>{v.nombre}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="form-label">Nombre del Mesón</label>
                  <input
                    required
                    type="text"
                    value={nombre}
                    onChange={e => setNombre(e.target.value)}
                    className="input-field"
                    placeholder="Ej. Mesón A-01"
                  />
                </div>
                <div>
                  <label className="form-label">Código Único (Ej: M1)</label>
                  <input
                    required
                    type="text"
                    value={codigoUnico}
                    onChange={e => setCodigoUnico(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ''))}
                    className="input-field uppercase font-mono"
                    placeholder="Ej. M1"
                  />
                </div>
                <div>
                  <label className="form-label">Capacidad (Bandejas)</label>
                  <input
                    required
                    type="number"
                    min="1"
                    value={capacidadBandejas || ''}
                    onChange={e => setCapacidadBandejas(Number(e.target.value))}
                    className="input-field"
                    placeholder="Ej. 250"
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
                form="form-meson"
                disabled={isSubmitting}
                className="btn-primary disabled:opacity-50"
              >
                {isSubmitting ? 'Guardando...' : (editingId ? 'Actualizar' : 'Guardar Mesón')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cards / Skeleton / Empty State */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="skeleton h-56 w-full" style={{ animationDelay: `${i * 0.1}s` }} />
          ))}
        </div>
      ) : mesones.length === 0 ? (
        <div className="col-span-full">
          <div className="empty-state">
            <div className="empty-state-icon"><Boxes className="w-6 h-6" /></div>
            <p className="empty-state-title">Sin mesones registrados</p>
            <p className="empty-state-desc">
              No hay mesones{idViveroParam ? ' en este vivero' : ''} aún. Usa el botón + para agregar.
            </p>
          </div>
        </div>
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

            const ocupacionPct = meson.capacidadBandejas > 0
              ? Math.min(100, Math.round((bandejasDelMeson.length / meson.capacidadBandejas) * 100))
              : 0;
            const estaOcupado = bandejasDelMeson.length > 0;

            return (
              <div key={meson.id} className="card flex flex-col relative overflow-hidden">
                {/* Borde izquierdo coloreado si está ocupado */}
                {estaOcupado && (
                  <div className="absolute left-0 top-0 w-1.5 h-full bg-primary/80 rounded-l-2xl" />
                )}

                <div className="flex justify-between items-start mb-4">
                  <div className="flex-1">
                    <h3 className="text-lg font-bold text-slate-900 flex items-center flex-wrap gap-2">
                      <span className="badge badge-slate font-mono">{meson.codigoUnico || 'S/C'}</span>
                      {meson.nombre}
                    </h3>
                    {!idViveroParam && (
                      <span className="text-xs bg-slate-100 px-2 py-0.5 rounded text-slate-500 font-medium mt-1 inline-block">
                        {viveros.find(v => v.id === meson.idVivero)?.nombre || 'Vivero Desconocido'}
                      </span>
                    )}
                  </div>
                  {/* Badge conteo bandejas */}
                  <div className="flex items-center gap-1.5">
                    <span className="badge badge-primary text-xs font-bold">
                      {bandejasDelMeson.length} bdj
                    </span>
                    <div className="flex gap-1">
                      {user?.puedeEditar && (
                        <button
                          onClick={() => openForm(meson)}
                          className="p-1.5 text-slate-400 hover:text-secondary rounded-lg hover:bg-slate-50 transition-colors"
                          title="Editar"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                      )}
                      {user?.puedeEliminar && (
                        <button
                          onClick={() => handleDelete(meson.id)}
                          className="p-1.5 text-slate-400 hover:text-red-500 rounded-lg hover:bg-red-50 transition-colors"
                          title="Eliminar"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-3 flex-1">
                  <div className="flex items-center gap-3 text-slate-600">
                    <CheckSquare className="w-4 h-4 text-slate-400" />
                    <span className="text-sm">Capacidad: <strong>{meson.capacidadBandejas}</strong> bandejas</span>
                  </div>

                  {/* Barra de ocupación */}
                  <div>
                    <div className="flex justify-between text-xs text-slate-500 mb-1">
                      <span className="flex items-center gap-1">
                        <Boxes className="w-3 h-3" /> Ocupación
                      </span>
                      <span className="font-semibold">{bandejasDelMeson.length} / {meson.capacidadBandejas}</span>
                    </div>
                    <div className="progress-bar">
                      <div
                        className="progress-bar-fill"
                        style={{
                          width: `${ocupacionPct}%`,
                          background: ocupacionPct > 90 ? '#ef4444' : ocupacionPct > 70 ? '#ef8515' : '#96be1f'
                        }}
                      />
                    </div>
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
        </div>
      )}
    </div>
  );
}
