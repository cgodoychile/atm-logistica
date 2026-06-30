import { useState, useEffect } from 'react';
import { Plus, Grid3X3, Edit, Trash2, ArrowLeft, X } from 'lucide-react';
import { viveroService, getTrazabilidad as getTrazabilidadHelper, type Bandeja, type Meson, type Lote, type Especie } from '../../lib/api/viveroService';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import toast from 'react-hot-toast';
import InfoButton from '../../components/InfoButton';

export default function Bandejas() {
  const [searchParams, setSearchParams] = useSearchParams();
  const idMesonParam = searchParams.get('meson');
  const navigate = useNavigate();
  const { user } = useAuth();

  const [bandejas, setBandejas] = useState<Bandeja[]>([]);
  const [mesones, setMesones] = useState<Meson[]>([]);
  const [lotes, setLotes] = useState<Lote[]>([]);
  const [especies, setEspecies] = useState<Especie[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form state
  const [codigoBandeja, setCodigoBandeja] = useState('');
  const [idMeson, setIdMeson] = useState(idMesonParam || '');
  const [idLote, setIdLote] = useState('');
  const [cavidades, setCavidades] = useState<number>(50);
  const [plantasActuales, setPlantasActuales] = useState<number>(50);
  const [etapa, setEtapa] = useState('En proceso');
  const [fechaIngreso, setFechaIngreso] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    loadData();
  }, [idMesonParam]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [bandejasData, mesonesData, lotesData, espData] = await Promise.all([
        viveroService.getBandejas(idMesonParam || undefined),
        viveroService.getMesones(),
        viveroService.getLotes(),
        viveroService.getEspecies()
      ]);
      setBandejas(bandejasData);
      setMesones(mesonesData);
      setLotes(lotesData);
      setEspecies(espData);
      if (idMesonParam && !idMeson) {
        setIdMeson(idMesonParam);
      }
      
      // Auto-open form from query params
      const bandejaIdParam = searchParams.get('bandejaId');
      const actionParam = searchParams.get('action');
      if (bandejaIdParam && actionParam === 'edit') {
        const matchParam = bandejaIdParam.toUpperCase();
        const band = bandejasData.find((b: Bandeja) => {
          const l = lotesData.find(lx => lx.id === b.idLote);
          const e = l ? espData.find(ex => ex.id === l.idEspecie) : undefined;
          const traz = getTrazabilidadHelper(b, l, e).toUpperCase();
          return b.id.toUpperCase() === matchParam || 
                 (b.codigoBandeja && b.codigoBandeja.toUpperCase() === matchParam) || 
                 traz === matchParam;
        });
        if (band) {
          setEditingId(band.id);
          setCodigoBandeja(band.codigoBandeja || '');
          setIdMeson(band.idMeson);
          setIdLote(band.idLote);
          setCavidades(band.cavidades || (band as any).celdas || 50);
          setPlantasActuales(band.plantasActuales);
          setEtapa(band.etapa || 'En proceso');
          setFechaIngreso(band.fechaIngreso);
          setShowForm(true);
        } else {
          toast.error('La bandeja escaneada no existe.');
        }
        setSearchParams({});
      }
    } catch (e: any) {
      toast.error('Error al cargar bandejas: ' + e.message);
    } finally {
      setLoading(false);
    }
  };

  const openForm = (bandeja?: Bandeja) => {
    if (bandeja) {
      setEditingId(bandeja.id);
      setCodigoBandeja(bandeja.codigoBandeja || '');
      setIdMeson(bandeja.idMeson);
      setIdLote(bandeja.idLote);
      setCavidades(bandeja.cavidades || (bandeja as any).celdas || 50);
      setPlantasActuales(bandeja.plantasActuales);
      setEtapa(bandeja.etapa || 'En proceso');
      setFechaIngreso(bandeja.fechaIngreso);
    } else {
      setEditingId(null);
      setCodigoBandeja('');
      setIdMeson(idMesonParam || '');
      setIdLote('');
      setCavidades(50);
      setPlantasActuales(50);
      setEtapa('En proceso');
      setFechaIngreso(new Date().toISOString().split('T')[0]);
    }
    setShowForm(true);
  };

  useEffect(() => {
    if (showForm && !editingId && idLote) {
      const bandejasDelLote = bandejas.filter(b => String(b.idLote) === String(idLote));
      const corr = bandejasDelLote.length + 1;
      setCodigoBandeja(`BND-${corr.toString().padStart(3, '0')}`);
    } else if (showForm && !editingId && !idLote) {
      setCodigoBandeja('');
    }
  }, [idLote, showForm, editingId, bandejas]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      if (editingId) {
        await viveroService.actualizarBandeja(editingId, {
          codigoBandeja: codigoBandeja.toUpperCase(),
          idMeson,
          idLote,
          cavidades: Number(cavidades),
          plantasActuales: Number(plantasActuales),
          etapa,
          fechaIngreso
        });
      } else {
        await viveroService.crearBandeja({
          codigoBandeja: codigoBandeja.toUpperCase(),
          idMeson,
          idLote,
          cavidades: Number(cavidades),
          plantasActuales: Number(plantasActuales),
          etapa,
          fechaIngreso
        });
      }
      toast.success('Guardado correctamente');
      setShowForm(false);
      loadData();
    } catch (error: any) {
      toast.error(error.message || 'Error al guardar');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('¿Está seguro de eliminar esta Bandeja?')) {
      try {
        await viveroService.eliminarBandeja(id);
        loadData();
        toast.success('Eliminado correctamente');
      } catch (error: any) {
        toast.error('Error al eliminar');
      }
    }
  };

  const getTrazabilidad = (bandeja: Bandeja) => {
    const lote = lotes.find(l => l.id === bandeja.idLote);
    if (!lote) return bandeja.codigoBandeja || bandeja.id;
    const especie = especies.find(e => e.id === lote.idEspecie);
    const sigla = especie?.sigla || '???';
    const shortYear = (lote.ano?.toString() || '').substring(2, 4);
    return `${lote.numeroLote || 'L?'}-${sigla}-${shortYear}-S${lote.semana || '?'}-${bandeja.codigoBandeja || 'S/C'}`;
  };

  const mesonActual = idMesonParam ? mesones.find(m => m.id === idMesonParam) : null;

  return (
    <div className="space-y-6 pb-20">
      {/* Page Header */}
      <div className="page-header">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <button onClick={() => navigate(-1)} className="text-slate-400 hover:text-primary transition-colors flex items-center gap-1 text-sm font-medium">
              <ArrowLeft className="w-4 h-4" /> Volver
            </button>
          </div>
          <h1 className="page-header-title">
            <span className="icon-badge icon-badge-primary">
              <Grid3X3 className="w-5 h-5" />
            </span>
            {mesonActual ? `Bandejas de ${mesonActual.nombre}` : 'Todas las Bandejas'}
            <InfoButton
              title="Módulo Bandejas"
              description={"Las bandejas son la unidad mínima rastreable de tu vivero.\n\n• Cada bandeja pertenece obligatoriamente a un Mesón y proviene de un Lote de siembra.\n• A cada bandeja se le asigna un código único (Ej: BND-001) para el código de barras.\n• Su stock de 'Plantas Actuales' disminuye automáticamente cuando registras Mortalidad."}
            />
          </h1>
          <p className="page-header-sub">Gestión individual de bandejas sembradas.</p>
        </div>
        <button
          onClick={() => openForm()}
          className="btn-primary"
        >
          <Plus className="w-4 h-4" /> Nueva Bandeja
        </button>
      </div>

      {/* Modal Form */}
      {showForm && (
        <div className="modal-overlay">
          <div className="modal-content max-w-3xl">
            <div className="modal-header">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Grid3X3 className="w-5 h-5 text-primary" />
                {editingId ? 'Editar Bandeja' : 'Registrar Nueva Bandeja'}
              </h2>
              <button
                onClick={() => setShowForm(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="modal-body custom-scrollbar">
              <form id="form-bandeja" onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">

                <div>
                  <label className="form-label">Código Bandeja (Ej: B001)</label>
                  <input
                    required
                    type="text"
                    value={codigoBandeja}
                    onChange={e => setCodigoBandeja(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ''))}
                    className="input-field font-mono uppercase"
                  />
                </div>

                <div>
                  <label className="form-label">Lote Asociado</label>
                  <select
                    required
                    value={idLote}
                    onChange={e => setIdLote(e.target.value)}
                    className="select-field"
                  >
                    <option value="">Seleccione lote...</option>
                    {lotes.map(l => {
                      const espInfo = especies.find(v => v.id === l.idEspecie);
                      const sigla = espInfo?.sigla || '???';
                      const shortYear = (l.ano?.toString() || '').substring(2, 4);
                      const trazabilidad = `${l.numeroLote || 'L?'}-${sigla}-${shortYear}-S${l.semana || '?'}`;
                      return (
                        <option key={l.id} value={l.id}>{trazabilidad} ({espInfo?.nombre || ''})</option>
                      );
                    })}
                  </select>
                </div>

                {!idMesonParam && (
                  <div>
                    <label className="form-label">Mesón Ubicación</label>
                    <select
                      required
                      value={idMeson}
                      onChange={e => setIdMeson(e.target.value)}
                      className="select-field"
                    >
                      <option value="">Seleccione mesón...</option>
                      {mesones.map(m => (
                        <option key={m.id} value={m.id}>{m.nombre}</option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="form-label">Cavidades de la Bandeja</label>
                  <select
                    required
                    value={cavidades}
                    onChange={e => {
                      const val = Number(e.target.value);
                      setCavidades(val);
                      if (plantasActuales > val) setPlantasActuales(val);
                    }}
                    className="select-field"
                  >
                    <option value={50}>50 cavidades</option>
                    <option value={72}>72 cavidades</option>
                  </select>
                </div>

                <div>
                  <label className="form-label">Plantas Actuales (Vivas)</label>
                  <input
                    required
                    type="number"
                    min="0"
                    max={cavidades}
                    value={plantasActuales || ''}
                    onChange={e => setPlantasActuales(Number(e.target.value))}
                    className="input-field"
                  />
                </div>

                <div>
                  <label className="form-label">Etapa Actual</label>
                  <select
                    required
                    value={etapa}
                    onChange={e => setEtapa(e.target.value)}
                    className="select-field"
                  >
                    <option value="En proceso">En proceso</option>
                    <option value="Enraizamiento">Enraizamiento</option>
                    <option value="Aclimatización">Aclimatización</option>
                    <option value="Trasplante">Trasplante</option>
                  </select>
                </div>

                <div>
                  <label className="form-label">Fecha Ingreso al Mesón</label>
                  <input
                    required
                    type="date"
                    value={fechaIngreso}
                    onChange={e => setFechaIngreso(e.target.value)}
                    className="input-field"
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
                form="form-bandeja"
                disabled={isSubmitting}
                className="btn-primary disabled:opacity-50"
              >
                {isSubmitting ? 'Guardando...' : (editingId ? 'Actualizar' : 'Guardar Bandeja')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tabla / Skeleton / Empty State */}
      {loading ? (
        <div className="table-container">
          <div className="p-4 space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="skeleton h-12 w-full" style={{ animationDelay: `${i * 0.08}s` }} />
            ))}
          </div>
        </div>
      ) : bandejas.length === 0 ? (
        <div className="table-container">
          <div className="empty-state">
            <div className="empty-state-icon"><Grid3X3 className="w-6 h-6" /></div>
            <p className="empty-state-title">Sin bandejas registradas</p>
            <p className="empty-state-desc">No hay bandejas en este mesón aún. Usa el botón + para agregar.</p>
          </div>
        </div>
      ) : (
        <div className="table-container">
          <div className="table-scroll">
            <table className="table-premium">
              <thead>
                <tr>
                  <th>Cód. Bandeja</th>
                  <th>Trazabilidad Total</th>
                  {!idMesonParam && <th>Mesón</th>}
                  <th>Etapa</th>
                  <th>Estado (Vivas/Celdas)</th>
                  <th className="text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {bandejas.map(bandeja => {
                  const numCavidades = bandeja.cavidades || (bandeja as any).celdas || 50;
                  const pctSupervivencia = Math.round((bandeja.plantasActuales / numCavidades) * 100);
                  const statusColor = pctSupervivencia > 90 ? 'text-primary' : pctSupervivencia > 70 ? 'text-secondary' : 'text-red-500';

                  return (
                    <tr key={bandeja.id}>
                      <td className="font-mono text-slate-900 font-medium">
                        <div className="flex items-center gap-2">
                          <Grid3X3 className="w-4 h-4 text-primary" />
                          {bandeja.codigoBandeja || 'S/C'}
                        </div>
                      </td>
                      <td>
                        <span className="badge badge-slate font-mono">
                          {getTrazabilidad(bandeja)}
                        </span>
                      </td>
                      {!idMesonParam && (
                        <td>
                          <span className="font-medium text-slate-700">
                            {mesones.find(m => m.id === bandeja.idMeson)?.nombre || bandeja.idMeson}
                          </span>
                        </td>
                      )}
                      <td>
                        <span className="badge badge-slate">
                          {bandeja.etapa || 'En proceso'}
                        </span>
                      </td>
                      <td className="font-medium">
                        <span className={`${statusColor} font-bold`}>{bandeja.plantasActuales}</span>
                        <span className="text-slate-400"> / {numCavidades}</span>
                        <span className={`ml-2 text-xs px-2 py-0.5 rounded-full bg-slate-100 ${statusColor}`}>
                          {pctSupervivencia}%
                        </span>
                        <div className="progress-bar mt-1 w-16">
                          <div
                            className="progress-bar-fill"
                            style={{
                              width: `${pctSupervivencia}%`,
                              background: pctSupervivencia > 90 ? '#96be1f' : pctSupervivencia > 70 ? '#ef8515' : '#ef4444'
                            }}
                          />
                        </div>
                      </td>
                      <td className="text-right">
                        <div className="flex justify-end gap-1">
                          {user?.puedeEditar && (
                            <button
                              onClick={() => openForm(bandeja)}
                              className="p-1.5 text-slate-400 hover:text-secondary rounded-lg hover:bg-slate-50 transition-colors"
                              title="Editar"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                          )}
                          {user?.puedeEliminar && (
                            <button
                              onClick={() => handleDelete(bandeja.id)}
                              className="p-1.5 text-slate-400 hover:text-red-500 rounded-lg hover:bg-red-50 transition-colors"
                              title="Eliminar"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
