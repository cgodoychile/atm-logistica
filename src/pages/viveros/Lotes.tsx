import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Boxes, Leaf, Calendar, Edit, Trash2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { viveroService, type Lote, type Especie } from '../../lib/api/viveroService';
import { useAuth } from '../../contexts/AuthContext';
import InfoButton from '../../components/InfoButton';

export default function Lotes() {
  const navigate = useNavigate();
  const [lotes, setLotes] = useState<Lote[]>([]);
  const [especies, setEspecies] = useState<Especie[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const { user } = useAuth();

  // Form state
  const [numeroLote, setNumeroLote] = useState('');
  const [ano, setAno] = useState(new Date().getFullYear().toString());
  const [semana, setSemana] = useState('');
  const [fechaSiembra, setFechaSiembra] = useState(new Date().toISOString().split('T')[0]);
  const [idEspecie, setIdEspecie] = useState('');
  const [cantidadInicial, setCantidadInicial] = useState<number>(0);
  const [observaciones, setObservaciones] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [lotesData, espData] = await Promise.all([
        viveroService.getLotes(),
        viveroService.getEspecies()
      ]);
      setLotes(lotesData);
      setEspecies(espData);
    } catch (e: any) {
      toast.error('Error al cargar lotes: ' + e.message);
    } finally {
      setLoading(false);
    }
  };

  const openForm = (lote?: Lote) => {
    if (lote) {
      setEditingId(lote.id);
      setNumeroLote(lote.numeroLote || '');
      setAno(lote.ano || '');
      setSemana(lote.semana || '');
      setFechaSiembra(lote.fechaSiembra);
      setIdEspecie(lote.idEspecie);
      setCantidadInicial(lote.cantidadInicial);
      setObservaciones(lote.observaciones || '');
    } else {
      setEditingId(null);
      const anioActual = new Date().getFullYear().toString();
      const lotesAnio = lotes.filter(l => l.ano === anioActual);
      const corr = lotesAnio.length + 1;
      setNumeroLote(`L-${anioActual}-${corr.toString().padStart(3, '0')}`);
      setAno(anioActual);
      setSemana('');
      setFechaSiembra(new Date().toISOString().split('T')[0]);
      setIdEspecie('');
      setCantidadInicial(0);
      setObservaciones('');
    }
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      if (!idEspecie) {
        toast.error('Debe seleccionar una especie');
        setIsSubmitting(false);
        return;
      }

      if (editingId) {
        await viveroService.actualizarLote(editingId, {
          numeroLote: numeroLote.toUpperCase(),
          ano,
          semana,
          fechaSiembra,
          idEspecie,
          cantidadInicial: Number(cantidadInicial),
          observaciones
        });
        toast.success('Lote actualizado correctamente');
      } else {
        await viveroService.crearLote({
          numeroLote: numeroLote.toUpperCase(),
          ano,
          semana,
          fechaSiembra,
          idEspecie,
          cantidadInicial: Number(cantidadInicial),
          observaciones
        });
        toast.success('Lote creado correctamente');
      }

      setShowForm(false);
      loadData();
    } catch (error: any) {
      toast.error(error.message || 'Error al guardar el lote');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('¿Está seguro de eliminar este Lote?')) {
      try {
        await viveroService.eliminarLote(id);
        loadData();
        toast.success('Eliminado correctamente');
      } catch (error: any) {
        toast.error('Error al eliminar');
      }
    }
  };

  const getEspecieName = (id: string) => especies.find(v => v.id === id)?.nombre || 'Desconocida';
  const getEspecieSigla = (id: string) => especies.find(v => v.id === id)?.sigla || '???';

  return (
    <div className="space-y-6 pb-20">
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-header-title">
            <span className="icon-badge icon-badge-primary">
              <Boxes className="w-5 h-5" />
            </span>
            Gestión de Lotes
            <InfoButton
              title="Gestión de Lotes"
              description={"Un Lote representa una siembra específica de una especie en una semana determinada.\n\nAquí registras:\n• La especie sembrada.\n• La semana y año de siembra.\n• La cantidad inicial de semillas plantadas.\n\nCada bandeja que nazca de esta siembra compartirá la Trazabilidad Base de este Lote."}
            />
          </h1>
          <p className="page-header-sub">Control de siembra y parámetros para trazabilidad.</p>
        </div>
      </div>

      {/* FAB */}
      {user?.puedeEditar && (
        <button
          onClick={() => openForm()}
          className="fab"
          title="Nuevo Lote"
        >
          <Plus className="w-6 h-6" />
          <span className="max-w-0 overflow-hidden whitespace-nowrap group-hover:max-w-xs group-hover:ml-2 group-hover:mr-1 transition-all duration-300 font-bold">
            Nuevo Lote
          </span>
        </button>
      )}

      {/* Modal Form */}
      {showForm && (
        <div className="modal-overlay">
          <div className="modal-content max-w-3xl">
            <div className="modal-header">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Boxes className="w-5 h-5 text-primary" />
                {editingId ? 'Editar Lote' : 'Ingresar Nuevo Lote'}
              </h2>
              <button
                onClick={() => setShowForm(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="modal-body custom-scrollbar">
              <form id="form-lote" onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Columna 1: Nro Lote, Año, Semana, Fecha Siembra */}
                <div className="space-y-4">
                  <div>
                    <label className="form-label">N° Lote (Ej: L1)</label>
                    <input
                      required
                      type="text"
                      value={numeroLote}
                      onChange={e => setNumeroLote(e.target.value)}
                      className="input-field uppercase font-mono"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="form-label">Año</label>
                      <input
                        required
                        type="text"
                        value={ano}
                        maxLength={4}
                        onChange={e => setAno(e.target.value.replace(/\D/g, ''))}
                        className="input-field font-mono"
                      />
                    </div>
                    <div>
                      <label className="form-label">Semana</label>
                      <input
                        required
                        type="text"
                        value={semana}
                        maxLength={2}
                        onChange={e => setSemana(e.target.value.replace(/\D/g, ''))}
                        className="input-field font-mono"
                        placeholder="Ej. 15"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="form-label">Fecha de Siembra</label>
                    <input
                      required
                      type="date"
                      value={fechaSiembra}
                      onChange={e => setFechaSiembra(e.target.value)}
                      className="input-field"
                    />
                  </div>
                </div>

                {/* Columna 2: Especie, Cantidad semillas, Observaciones */}
                <div className="space-y-4">
                  <div>
                    <label className="form-label">Especie</label>
                    <select
                      required
                      value={idEspecie}
                      onChange={e => {
                        if (e.target.value === 'NEW') {
                          navigate('/especies');
                        } else {
                          setIdEspecie(e.target.value);
                        }
                      }}
                      className="select-field"
                    >
                      <option value="">Seleccione especie...</option>
                      {especies.map(v => (
                        <option key={v.id} value={v.id}>{v.nombre} ({v.sigla})</option>
                      ))}
                      <option value="NEW" className="font-bold text-primary bg-primary/10">+ Crear Nueva Especie</option>
                    </select>
                  </div>
                  <div>
                    <label className="form-label">Cantidad (Semillas)</label>
                    <input
                      required
                      type="number"
                      min="1"
                      value={cantidadInicial || ''}
                      onChange={e => setCantidadInicial(Number(e.target.value))}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="form-label">Observaciones</label>
                    <textarea
                      rows={2}
                      value={observaciones}
                      onChange={e => setObservaciones(e.target.value)}
                      className="input-field h-auto py-2.5"
                      placeholder="Notas adicionales..."
                    />
                  </div>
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
                form="form-lote"
                disabled={isSubmitting}
                className="btn-primary disabled:opacity-50"
              >
                {isSubmitting ? 'Guardando...' : (editingId ? 'Actualizar' : 'Registrar Lote')}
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
      ) : lotes.length === 0 ? (
        <div className="table-container">
          <div className="empty-state">
            <div className="empty-state-icon"><Boxes className="w-6 h-6" /></div>
            <p className="empty-state-title">Sin lotes registrados</p>
            <p className="empty-state-desc">Registra la primera siembra para comenzar el trazado.</p>
          </div>
        </div>
      ) : (
        <div className="table-container">
          <div className="table-scroll">
            <table className="table-premium">
              <thead>
                <tr>
                  <th>Lote Interno</th>
                  <th>Trazabilidad Base</th>
                  <th>Especie</th>
                  <th>Fecha Siembra</th>
                  <th className="text-right">Cant. Inicial</th>
                  <th>Observaciones</th>
                  <th className="text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {lotes.map(lote => {
                  const sigla = getEspecieSigla(lote.idEspecie);
                  const shortYear = (lote.ano?.toString() || '').substring(2, 4);
                  const trazabilidad = `${lote.numeroLote || 'L?'}-${sigla}-${shortYear}-S${lote.semana || '?'}`;

                  return (
                    <tr key={lote.id} className={lote.observaciones ? 'bg-amber-50/30 hover:bg-amber-50/60' : ''}>
                      <td className="font-mono text-slate-900 font-medium">
                        <div className="flex items-center gap-2">
                          <Boxes className="w-4 h-4 text-primary" />
                          {lote.numeroLote}
                        </div>
                      </td>
                      <td>
                        <span className="badge badge-slate font-mono">
                          {trazabilidad}
                        </span>
                      </td>
                      <td className="text-slate-900">
                        <div className="flex items-center gap-2">
                          <Leaf className="w-4 h-4 text-secondary" />
                          {getEspecieName(lote.idEspecie)}
                        </div>
                      </td>
                      <td>
                        <div className="flex items-center gap-2 text-slate-600">
                          <Calendar className="w-4 h-4 text-slate-400" />
                          {lote.fechaSiembra}
                        </div>
                      </td>
                      <td className="text-right font-medium text-slate-900">
                        {new Intl.NumberFormat('es-CL').format(lote.cantidadInicial)}
                      </td>
                      <td className="max-w-xs truncate">
                        {lote.observaciones ? (
                          <span className="badge badge-amber" title={lote.observaciones}>
                            {lote.observaciones}
                          </span>
                        ) : (
                          <span className="text-slate-400 text-xs italic">-</span>
                        )}
                      </td>
                      <td className="text-right">
                        <div className="flex justify-end gap-1">
                          {user?.puedeEditar && (
                            <button
                              onClick={() => openForm(lote)}
                              className="p-1.5 text-slate-400 hover:text-secondary rounded-lg hover:bg-slate-50 transition-colors"
                              title="Editar"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                          )}
                          {user?.puedeEliminar && (
                            <button
                              onClick={() => handleDelete(lote.id)}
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
