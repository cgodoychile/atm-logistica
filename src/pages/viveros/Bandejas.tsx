import { useState, useEffect } from 'react';
import { Plus, Grid3X3, Edit, Trash2, ArrowLeft } from 'lucide-react';
import { viveroService, type Bandeja, type Meson, type Lote, type Variedad } from '../../lib/api/viveroService';
import { useSearchParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

export default function Bandejas() {
  const [searchParams] = useSearchParams();
  const idMesonParam = searchParams.get('meson');
  const navigate = useNavigate();

  const [bandejas, setBandejas] = useState<Bandeja[]>([]);
  const [mesones, setMesones] = useState<Meson[]>([]);
  const [lotes, setLotes] = useState<Lote[]>([]);
  const [variedades, setVariedades] = useState<Variedad[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  // Form state
  const [idMeson, setIdMeson] = useState(idMesonParam || '');
  const [idLote, setIdLote] = useState('');
  const [celdas, setCeldas] = useState<number>(100);
  const [plantasActuales, setPlantasActuales] = useState<number>(100);
  const [fechaIngreso, setFechaIngreso] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    loadData();
  }, [idMesonParam]);

  const loadData = async () => {
    setLoading(true);
    const [bandejasData, mesonesData, lotesData, varData] = await Promise.all([
      viveroService.getBandejas(idMesonParam || undefined),
      viveroService.getMesones(),
      viveroService.getLotes(),
      viveroService.getVariedades()
    ]);
    setBandejas(bandejasData);
    setMesones(mesonesData);
    setLotes(lotesData);
    setVariedades(varData);
    if (idMesonParam && !idMeson) {
      setIdMeson(idMesonParam);
    }
    setLoading(false);
  };

  const openForm = (bandeja?: Bandeja) => {
    if (bandeja) {
      setEditingId(bandeja.id);
      setIdMeson(bandeja.idMeson);
      setIdLote(bandeja.idLote);
      setCeldas(bandeja.celdas);
      setPlantasActuales(bandeja.plantasActuales);
      setFechaIngreso(bandeja.fechaIngreso);
    } else {
      setEditingId(null);
      setIdMeson(idMesonParam || '');
      setIdLote('');
      setCeldas(100);
      setPlantasActuales(100);
      setFechaIngreso(new Date().toISOString().split('T')[0]);
    }
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
        setIsSubmitting(true);
    try {
if (editingId) {
      await viveroService.actualizarBandeja(editingId, { 
        idMeson, idLote, celdas: Number(celdas), plantasActuales: Number(plantasActuales), fechaIngreso 
      });
    } else {
      await viveroService.crearBandeja({ 
        idMeson, idLote, celdas: Number(celdas), plantasActuales: Number(plantasActuales), fechaIngreso 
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
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            {mesonActual ? `Bandejas de ${mesonActual.nombre}` : 'Todas las Bandejas'}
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

      {showForm && (
        <div className="bg-surface border border-border p-6 rounded-2xl mb-6 shadow-sm">
          <h2 className="text-xl font-bold text-slate-900 mb-4">
            {editingId ? 'Editar Bandeja' : 'Registrar Nueva Bandeja'}
          </h2>
          <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">Lote Asociado</label>
              <select 
                required
                value={idLote}
                onChange={e => setIdLote(e.target.value)}
                className="w-full bg-slate-50 border border-border rounded-lg px-4 py-2 text-slate-900 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              >
                <option value="">Seleccione lote...</option>
                {lotes.map(l => {
                  const varInfo = variedades.find(v => v.id === l.idVariedad);
                  return (
                    <option key={l.id} value={l.id}>{l.id} - {varInfo ? varInfo.nombre : l.idVariedad}</option>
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
                  className="w-full bg-slate-50 border border-border rounded-lg px-4 py-2 text-slate-900 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                >
                  <option value="">Seleccione mesón...</option>
                  {mesones.map(m => (
                    <option key={m.id} value={m.id}>{m.nombre}</option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">Total Celdas</label>
              <input 
                required
                type="number" 
                min="1"
                value={celdas || ''}
                onChange={e => setCeldas(Number(e.target.value))}
                className="w-full bg-slate-50 border border-border rounded-lg px-4 py-2 text-slate-900 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">Plantas Actuales (Vivas)</label>
              <input 
                required
                type="number" 
                min="0"
                max={celdas}
                value={plantasActuales || ''}
                onChange={e => setPlantasActuales(Number(e.target.value))}
                className="w-full bg-slate-50 border border-border rounded-lg px-4 py-2 text-slate-900 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">Fecha Ingreso al Mesón</label>
              <input 
                required
                type="date" 
                value={fechaIngreso}
                onChange={e => setFechaIngreso(e.target.value)}
                className="w-full bg-slate-50 border border-border rounded-lg px-4 py-2 text-slate-900 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </div>

            <div className="md:col-span-full flex justify-end gap-2 mt-2">
              <button 
                type="button" 
                onClick={() => setShowForm(false)}
                className="px-4 py-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
              >
                Cancelar
              </button>
              <button 
                type="submit" 
                disabled={isSubmitting}
                className="disabled:opacity-50 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors shadow-sm"
              >
                {isSubmitting ? 'Guardando...' : (editingId ? 'Actualizar' : 'Guardar Bandeja')}
              </button>
            </div>
          </form>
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
                  <th className="px-6 py-4">ID Bandeja</th>
                  <th className="px-6 py-4">Lote Asociado</th>
                  {!idMesonParam && <th className="px-6 py-4">Mesón</th>}
                  <th className="px-6 py-4">Estado (Vivas/Celdas)</th>
                  <th className="px-6 py-4">Fecha Ingreso</th>
                  <th className="px-6 py-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {bandejas.map(bandeja => {
                  const pctSupervivencia = Math.round((bandeja.plantasActuales / bandeja.celdas) * 100);
                  const statusColor = pctSupervivencia > 90 ? 'text-primary' : pctSupervivencia > 70 ? 'text-secondary' : 'text-red-500';

                  return (
                    <tr key={bandeja.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4 font-mono text-slate-900 font-medium">
                        <div className="flex items-center gap-2">
                          <Grid3X3 className="w-4 h-4 text-primary" />
                          {bandeja.id}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-slate-900 font-mono text-xs flex flex-col">
                        <span>{bandeja.idLote}</span>
                        <span className="text-[10px] text-slate-500 font-sans mt-0.5">
                          {variedades.find(v => v.id === lotes.find(l => l.id === bandeja.idLote)?.idVariedad)?.nombre || ''}
                        </span>
                      </td>
                      {!idMesonParam && (
                        <td className="px-6 py-4">
                          {mesones.find(m => m.id === bandeja.idMeson)?.nombre || bandeja.idMeson}
                        </td>
                      )}
                      <td className="px-6 py-4 font-medium">
                        <span className={`${statusColor} font-bold`}>{bandeja.plantasActuales}</span>
                        <span className="text-slate-400"> / {bandeja.celdas}</span>
                        <span className={`ml-2 text-xs px-2 py-0.5 rounded-full bg-slate-100 ${statusColor}`}>
                          {pctSupervivencia}%
                        </span>
                      </td>
                      <td className="px-6 py-4 text-slate-500">
                        {bandeja.fechaIngreso}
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
