import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Boxes, Leaf, Calendar, Edit, Trash2 } from 'lucide-react';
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
    const [lotesData, espData] = await Promise.all([
      viveroService.getLotes(),
      viveroService.getEspecies()
    ]);
    setLotes(lotesData);
    setEspecies(espData);
    setLoading(false);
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
    if (window.confirm("¿Está seguro de eliminar este Lote?")) {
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
    <div className="space-y-6">
      <header className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            Gestión de Lotes
            <InfoButton 
              title="Gestión de Lotes" 
              description="Un Lote representa una siembra específica de una especie en una semana determinada.\n\nAquí registras:\n• La especie sembrada.\n• La semana y año de siembra.\n• La cantidad inicial de semillas plantadas.\n\nCada bandeja que nazca de esta siembra compartirá la Trazabilidad Base de este Lote." 
            />
          </h1>
          <p className="text-slate-500 mt-1">Control de siembra y parámetros para trazabilidad.</p>
        </div>
      </header>

      {user?.puedeEditar && (
        <button 
          onClick={() => openForm()}
          className="fixed bottom-8 right-8 bg-primary text-white p-4 rounded-full shadow-xl hover:shadow-2xl hover:bg-primary/90 hover:-translate-y-1 transition-all z-50 flex items-center justify-center group"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-3xl p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto custom-scrollbar">
            <h2 className="text-2xl font-bold text-slate-900 mb-6">
            {editingId ? 'Editar Lote' : 'Ingresar Nuevo Lote'}
          </h2>
          <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <div className="col-span-1">
                  <label className="block text-sm font-medium text-slate-600 mb-1">N° Lote (Ej: L1)</label>
                  <input 
                    required
                    type="text" 
                    value={numeroLote}
                    onChange={e => setNumeroLote(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-slate-900 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary uppercase font-mono"
                  />
                </div>
                <div className="col-span-1">
                  <label className="block text-sm font-medium text-slate-600 mb-1">Año</label>
                  <input 
                    required
                    type="text" 
                    value={ano}
                    maxLength={4}
                    onChange={e => setAno(e.target.value.replace(/\D/g, ''))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-slate-900 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary font-mono"
                  />
                </div>
                <div className="col-span-1">
                  <label className="block text-sm font-medium text-slate-600 mb-1">Semana</label>
                  <input 
                    required
                    type="text" 
                    value={semana}
                    maxLength={2}
                    onChange={e => setSemana(e.target.value.replace(/\D/g, ''))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-slate-900 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary font-mono"
                    placeholder="Ej. 15"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">Fecha de Siembra</label>
                <input 
                  required
                  type="date" 
                  value={fechaSiembra}
                  onChange={e => setFechaSiembra(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-slate-900 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">Especie</label>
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
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-slate-900 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                >
                  <option value="">Seleccione especie...</option>
                  {especies.map(v => (
                    <option key={v.id} value={v.id}>{v.nombre} ({v.sigla})</option>
                  ))}
                  <option value="NEW" className="font-bold text-primary bg-primary/10">+ Crear Nueva Especie</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">Cantidad (Semillas)</label>
                  <input 
                    required
                    type="number" 
                    min="1"
                    value={cantidadInicial || ''}
                    onChange={e => setCantidadInicial(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-slate-900 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">Observaciones</label>
                  <input 
                    type="text" 
                    value={observaciones}
                    onChange={e => setObservaciones(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-slate-900 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>
            </div>

            <div className="md:col-span-2 flex justify-end gap-2 mt-4 pt-4 border-t border-border">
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
                {isSubmitting ? 'Guardando...' : (editingId ? 'Actualizar' : 'Registrar Lote')}
              </button>
            </div>
          </form>
          </div>
        </div>
      )}

      {loading ? (
        <div className="text-slate-900 animate-pulse">Cargando lotes...</div>
      ) : (
        <div className="bg-surface border border-border rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50 text-slate-500 uppercase font-medium text-xs border-b border-border">
                <tr>
                  <th className="px-6 py-4">Lote Interno</th>
                  <th className="px-6 py-4">Trazabilidad Base</th>
                  <th className="px-6 py-4">Especie</th>
                  <th className="px-6 py-4">Fecha Siembra</th>
                  <th className="px-6 py-4 text-right">Cant. Inicial</th>
                  <th className="px-6 py-4">Observaciones</th>
                  <th className="px-6 py-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {lotes.map(lote => {
                  const sigla = getEspecieSigla(lote.idEspecie);
                  const shortYear = (lote.ano?.toString() || '').substring(2, 4);
                  const trazabilidad = `${lote.numeroLote || 'L?'}-${sigla}-${shortYear}-S${lote.semana || '?'}`;
                  
                  return (
                    <tr key={lote.id} className={`transition-colors ${lote.observaciones ? 'bg-amber-50/30 hover:bg-amber-50/60' : 'hover:bg-slate-50'}`}>
                      <td className="px-6 py-4 font-mono text-slate-900 font-medium">
                        <div className="flex items-center gap-2">
                          <Boxes className="w-4 h-4 text-primary" />
                          {lote.numeroLote}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="bg-slate-100 border border-slate-200 px-2 py-1 rounded text-xs font-mono font-medium text-slate-700">
                          {trazabilidad}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-slate-900">
                        <div className="flex items-center gap-2">
                          <Leaf className="w-4 h-4 text-secondary" />
                          {getEspecieName(lote.idEspecie)}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-slate-400" />
                          {lote.fechaSiembra}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right font-medium text-slate-900">
                        {new Intl.NumberFormat('es-CL').format(lote.cantidadInicial)}
                      </td>
                      <td className="px-6 py-4 max-w-xs truncate">
                        {lote.observaciones ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-amber-100 text-amber-800 border border-amber-300 shadow-sm animate-pulse" title={lote.observaciones}>
                            {lote.observaciones}
                          </span>
                        ) : (
                          <span className="text-slate-400 text-xs italic">-</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex justify-end gap-2">
                          {user?.puedeEditar && (
                            <button onClick={() => openForm(lote)} className="text-slate-400 hover:text-secondary" title="Editar">
                              <Edit className="w-4 h-4" />
                            </button>
                          )}
                          {user?.puedeEliminar && (
                            <button onClick={() => handleDelete(lote.id)} className="text-slate-400 hover:text-red-500" title="Eliminar">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {lotes.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-6 py-8 text-center text-slate-500">
                      No hay lotes registrados.
                    </td>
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
