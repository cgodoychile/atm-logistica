import { useState, useEffect } from 'react';
import { Plus, Grid3X3, Edit, Trash2, ArrowLeft } from 'lucide-react';
import { viveroService, type Bandeja, type Meson, type Lote, type Especie } from '../../lib/api/viveroService';
import { useSearchParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import InfoButton from '../../components/InfoButton';

export default function Bandejas() {
  const [searchParams] = useSearchParams();
  const idMesonParam = searchParams.get('meson');
  const navigate = useNavigate();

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
    setLoading(false);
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
    if (window.confirm("¿Está seguro de eliminar esta Bandeja?")) {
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
    <div className="space-y-6">
      <header className="flex justify-between items-center mb-8">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <button onClick={() => navigate(-1)} className="text-slate-400 hover:text-primary transition-colors flex items-center gap-1 text-sm font-medium">
              <ArrowLeft className="w-4 h-4" /> Volver
            </button>
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            {mesonActual ? `Bandejas de ${mesonActual.nombre}` : 'Todas las Bandejas'}
            <InfoButton 
              title="Módulo Bandejas" 
              description="Las bandejas son la unidad mínima rastreable de tu vivero.\n\n• Cada bandeja pertenece obligatoriamente a un Mesón y proviene de un Lote de siembra.\n• A cada bandeja se le asigna un código único (Ej: BND-001) para el código de barras.\n• Su stock de 'Plantas Actuales' disminuye automáticamente cuando registras Mortalidad." 
            />
          </h1>
          <p className="text-slate-500 mt-1">Gestión individual de bandejas sembradas.</p>
        </div>
        <button 
          onClick={() => openForm()}
          className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg font-medium hover:bg-primary/90 transition-colors shadow-sm"
        >
          <Plus className="w-5 h-5" /> Nueva Bandeja
        </button>
      </header>

      {/* Modal Form */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-3xl p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto custom-scrollbar">
            <h2 className="text-2xl font-bold text-slate-900 mb-6">
            {editingId ? 'Editar Bandeja' : 'Registrar Nueva Bandeja'}
          </h2>
          <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            
            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">Código Bandeja (Ej: B001)</label>
              <input 
                required
                type="text" 
                value={codigoBandeja}
                onChange={e => setCodigoBandeja(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ''))}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-slate-900 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary font-mono uppercase"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">Lote Asociado</label>
              <select 
                required
                value={idLote}
                onChange={e => setIdLote(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-slate-900 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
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
                <label className="block text-sm font-medium text-slate-600 mb-1">Mesón Ubicación</label>
                <select 
                  required
                  value={idMeson}
                  onChange={e => setIdMeson(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-slate-900 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                >
                  <option value="">Seleccione mesón...</option>
                  {mesones.map(m => (
                    <option key={m.id} value={m.id}>{m.nombre}</option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">Cavidades de la Bandeja</label>
              <select 
                required
                value={cavidades}
                onChange={e => {
                  const val = Number(e.target.value);
                  setCavidades(val);
                  if (plantasActuales > val) setPlantasActuales(val);
                }}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-slate-900 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              >
                <option value={50}>50 cavidades</option>
                <option value={72}>72 cavidades</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">Plantas Actuales (Vivas)</label>
              <input 
                required
                type="number" 
                min="0"
                max={cavidades}
                value={plantasActuales || ''}
                onChange={e => setPlantasActuales(Number(e.target.value))}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-slate-900 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">Etapa Actual</label>
              <select 
                required
                value={etapa}
                onChange={e => setEtapa(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-slate-900 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              >
                <option value="En proceso">En proceso</option>
                <option value="Enraizamiento">Enraizamiento</option>
                <option value="Aclimatización">Aclimatización</option>
                <option value="Trasplante">Trasplante</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">Fecha Ingreso al Mesón</label>
              <input 
                required
                type="date" 
                value={fechaIngreso}
                onChange={e => setFechaIngreso(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-slate-900 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </div>

            <div className="md:col-span-full flex justify-end gap-3 mt-4 pt-4 border-t border-slate-100">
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
                {isSubmitting ? 'Guardando...' : (editingId ? 'Actualizar' : 'Guardar Bandeja')}
              </button>
            </div>
          </form>
          </div>
        </div>
      )}

      {loading ? (
        <div className="text-slate-900 animate-pulse">Cargando bandejas...</div>
      ) : (
        <div className="bg-surface border border-border rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50 text-slate-500 uppercase font-medium text-xs border-b border-border">
                <tr>
                  <th className="px-6 py-4">Cód. Bandeja</th>
                  <th className="px-6 py-4">Trazabilidad Total</th>
                  {!idMesonParam && <th className="px-6 py-4">Mesón</th>}
                  <th className="px-6 py-4">Etapa</th>
                  <th className="px-6 py-4">Estado (Vivas/Celdas)</th>
                  <th className="px-6 py-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {bandejas.map(bandeja => {
                  const numCavidades = bandeja.cavidades || (bandeja as any).celdas || 50;
                  const pctSupervivencia = Math.round((bandeja.plantasActuales / numCavidades) * 100);
                  const statusColor = pctSupervivencia > 90 ? 'text-primary' : pctSupervivencia > 70 ? 'text-secondary' : 'text-red-500';

                  return (
                    <tr key={bandeja.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4 font-mono text-slate-900 font-medium">
                        <div className="flex items-center gap-2">
                          <Grid3X3 className="w-4 h-4 text-primary" />
                          {bandeja.codigoBandeja || 'S/C'}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="bg-slate-100 border border-slate-200 px-2 py-1 rounded text-xs font-mono font-medium text-slate-700">
                          {getTrazabilidad(bandeja)}
                        </span>
                      </td>
                      {!idMesonParam && (
                        <td className="px-6 py-4">
                          <span className="font-medium text-slate-700">
                            {mesones.find(m => m.id === bandeja.idMeson)?.nombre || bandeja.idMeson}
                          </span>
                        </td>
                      )}
                      <td className="px-6 py-4">
                        <span className="bg-slate-100 text-slate-600 px-2 py-1 rounded-md text-xs font-medium border border-slate-200">
                          {bandeja.etapa || 'En proceso'}
                        </span>
                      </td>
                      <td className="px-6 py-4 font-medium">
                        <span className={`${statusColor} font-bold`}>{bandeja.plantasActuales}</span>
                        <span className="text-slate-400"> / {numCavidades}</span>
                        <span className={`ml-2 text-xs px-2 py-0.5 rounded-full bg-slate-100 ${statusColor}`}>
                          {pctSupervivencia}%
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex justify-end gap-2">
                          <button onClick={() => openForm(bandeja)} className="text-slate-400 hover:text-secondary" title="Editar">
                            <Edit className="w-4 h-4" />
                          </button>
                          <button onClick={() => handleDelete(bandeja.id)} className="text-slate-400 hover:text-red-500" title="Eliminar">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {bandejas.length === 0 && (
                  <tr>
                    <td colSpan={idMesonParam ? 5 : 6} className="px-6 py-8 text-center text-slate-500">
                      No hay bandejas registradas.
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
