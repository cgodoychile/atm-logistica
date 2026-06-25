import { useState, useEffect } from 'react';
import { AlertTriangle, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { viveroService, type Mortalidad, type Bandeja } from '../../lib/api/viveroService';

export default function Mortalidad() {
  const [mortalidadList, setMortalidadList] = useState<Mortalidad[]>([]);
  const [bandejas, setBandejas] = useState<Bandeja[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Form state
  const [idBandeja, setIdBandeja] = useState('');
  const [cantidad, setCantidad] = useState<number>(0);
  const [tipoMuerte, setTipoMuerte] = useState('Hongo');
  const [observacion, setObservacion] = useState('');
  const [fecha, setFecha] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    const [morData, bandejasData] = await Promise.all([
      viveroService.getMortalidad(),
      viveroService.getBandejas()
    ]);
    setMortalidadList(morData);
    setBandejas(bandejasData);
    setLoading(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!idBandeja) return;
    setIsSubmitting(true);
    try {
      await viveroService.registrarMortalidad({
        idBandeja,
        fecha,
        cantidad: Number(cantidad),
        tipoMuerte,
        observacion
      });
      toast.success('Baja registrada correctamente');
      setShowForm(false);
      setIdBandeja('');
      setCantidad(0);
      setObservacion('');
      loadData();
    } catch (error: any) {
      toast.error('Error al registrar baja');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Control de Mortalidad</h1>
          <p className="text-slate-500 mt-1">Registro de bajas y diagnóstico de causas.</p>
        </div>
        <button 
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 bg-red-500 text-white px-4 py-2 rounded-lg font-medium hover:bg-red-600 transition-colors shadow-sm"
        >
          <Plus className="w-5 h-5" /> Registrar Baja
        </button>
      </header>

      {/* Modal Form */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-3xl p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto custom-scrollbar">
            <h2 className="text-2xl font-bold text-slate-900 mb-6 flex items-center gap-2">
              <AlertTriangle className="w-6 h-6 text-red-500" /> Registrar Nueva Baja
            </h2>
            <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            
            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">Fecha de Detección</label>
              <input 
                required
                type="date" 
                value={fecha}
                onChange={e => setFecha(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-4 py-2 text-slate-900 focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">Bandeja Afectada</label>
              <select 
                required
                value={idBandeja}
                onChange={e => setIdBandeja(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-4 py-2 text-slate-900 focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500"
              >
                <option value="">Seleccione bandeja...</option>
                {bandejas.map(b => (
                  <option key={b.id} value={b.id}>{b.codigoBandeja || b.id} (Vivas: {b.plantasActuales})</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">Cantidad de Plantas</label>
              <input 
                required
                type="number" 
                min="1"
                value={cantidad || ''}
                onChange={e => setCantidad(Number(e.target.value))}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-4 py-2 text-slate-900 focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500"
                placeholder="Ej. 15"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">Causa de Muerte</label>
              <select 
                required
                value={tipoMuerte}
                onChange={e => setTipoMuerte(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-4 py-2 text-slate-900 focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500"
              >
                <option value="Hongo">Hongo / Enfermedad</option>
                <option value="Sequía">Falta de Riego (Sequía)</option>
                <option value="Ahogamiento">Exceso de Riego (Ahogamiento)</option>
                <option value="Daño Mecánico">Daño Mecánico / Animales</option>
                <option value="Helada">Helada / Temperatura</option>
                <option value="Desconocida">Desconocida</option>
              </select>
            </div>

            <div className="md:col-span-2 lg:col-span-2">
              <label className="block text-sm font-medium text-slate-600 mb-1">Observaciones</label>
              <input 
                type="text" 
                value={observacion}
                onChange={e => setObservacion(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-4 py-2 text-slate-900 focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500"
                placeholder="Detalles adicionales (opcional)"
              />
            </div>

            <div className="md:col-span-full flex justify-end gap-3 mt-4 pt-4 border-t border-slate-200">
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
                className="px-6 py-2.5 bg-red-500 text-white font-bold rounded-lg hover:bg-red-600 transition-colors shadow-sm disabled:opacity-50"
              >
                {isSubmitting ? 'Guardando...' : 'Registrar Baja'}
              </button>
            </div>
          </form>
          </div>
        </div>
      )}

      {loading ? (
        <div className="text-slate-900 animate-pulse">Cargando registros...</div>
      ) : (
        <div className="bg-surface border border-border rounded-2xl overflow-hidden shadow-sm">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50 text-slate-500 uppercase font-medium text-xs border-b border-border">
              <tr>
                <th className="px-6 py-4">ID Registro</th>
                <th className="px-6 py-4">Fecha</th>
                <th className="px-6 py-4">Bandeja</th>
                <th className="px-6 py-4 text-right">Cantidad</th>
                <th className="px-6 py-4">Causa</th>
                <th className="px-6 py-4">Observaciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {mortalidadList.map(mor => (
                <tr key={mor.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4 font-mono text-slate-500 text-xs">{mor.id}</td>
                  <td className="px-6 py-4 font-medium text-slate-900">{mor.fecha}</td>
                  <td className="px-6 py-4 font-mono font-bold text-primary">{(mor as any).idBandeja || (mor as any).idLote}</td>
                  <td className="px-6 py-4 text-right font-bold text-red-500">{mor.cantidad} bajas</td>
                  <td className="px-6 py-4">
                    <span className="bg-red-50 text-red-600 px-2 py-1 rounded-md text-xs font-medium border border-red-100">
                      {mor.tipoMuerte}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-slate-500 text-xs">{mor.observacion || '-'}</td>
                </tr>
              ))}
              {mortalidadList.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-slate-500">
                    No hay registros de mortalidad.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
