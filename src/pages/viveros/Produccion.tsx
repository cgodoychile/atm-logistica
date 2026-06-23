import { useState, useEffect } from 'react';
import { Plus, TrendingUp } from 'lucide-react';
import toast from 'react-hot-toast';
import { viveroService, type Crecimiento, type Bandeja } from '../../lib/api/viveroService';

export default function Produccion() {
  const [crecimientos, setCrecimientos] = useState<Crecimiento[]>([]);
  const [bandejas, setBandejas] = useState<Bandeja[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Form state
  const [idBandeja, setIdBandeja] = useState('');
  const [alturaPromedio, setAlturaPromedio] = useState<number>(0);
  const [diametro, setDiametro] = useState<number>(0);
  const [observacion, setObservacion] = useState('');
  const [fecha, setFecha] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    const [crecData, bandejasData] = await Promise.all([
      viveroService.getCrecimientos(),
      viveroService.getBandejas()
    ]);
    setCrecimientos(crecData);
    setBandejas(bandejasData);
    setLoading(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!idBandeja) return;
    setIsSubmitting(true);
    try {
      await viveroService.registrarCrecimiento({
        idBandeja,
        fecha,
        alturaPromedio: Number(alturaPromedio),
        diametro: Number(diametro),
        observacion
      });
      toast.success('Muestra registrada correctamente');
      setShowForm(false);
      setIdBandeja('');
      setAlturaPromedio(0);
      setDiametro(0);
      setObservacion('');
      loadData();
    } catch (error: any) {
      toast.error('Error al registrar muestra');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Control de Crecimiento</h1>
          <p className="text-slate-500 mt-1">Registro de variables biométricas por lote.</p>
        </div>
        <button 
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg font-medium hover:bg-primary/90 transition-colors shadow-sm"
        >
          <Plus className="w-5 h-5" /> Registrar Muestra
        </button>
      </header>

      {showForm && (
        <div className="bg-surface border border-border p-6 rounded-2xl mb-6 shadow-sm">
          <h2 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-primary" /> Ingresar Muestra de Crecimiento
          </h2>
          <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            
            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">Fecha de Medición</label>
              <input 
                required
                type="date" 
                value={fecha}
                onChange={e => setFecha(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-4 py-2 text-slate-900 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">Bandeja</label>
              <select 
                required
                value={idBandeja}
                onChange={e => setIdBandeja(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-4 py-2 text-slate-900 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              >
                <option value="">Seleccione bandeja...</option>
                {bandejas.map(b => (
                  <option key={b.id} value={b.id}>{b.codigoBandeja || b.id} (Vivas: {b.plantasActuales})</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">Altura Promedio (cm)</label>
              <input 
                required
                type="number" 
                step="0.1"
                min="0"
                value={alturaPromedio || ''}
                onChange={e => setAlturaPromedio(Number(e.target.value))}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-4 py-2 text-slate-900 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                placeholder="Ej. 15.5"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">Diámetro Cuello (mm)</label>
              <input 
                required
                type="number" 
                step="0.1"
                min="0"
                value={diametro || ''}
                onChange={e => setDiametro(Number(e.target.value))}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-4 py-2 text-slate-900 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                placeholder="Ej. 2.1"
              />
            </div>

            <div className="md:col-span-full">
              <label className="block text-sm font-medium text-slate-600 mb-1">Observaciones</label>
              <input 
                type="text" 
                value={observacion}
                onChange={e => setObservacion(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-4 py-2 text-slate-900 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                placeholder="Estado del follaje, aplicaciones, etc."
              />
            </div>

            <div className="md:col-span-full flex justify-end gap-2 mt-2 pt-4 border-t border-slate-200">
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
                {isSubmitting ? 'Guardando...' : 'Registrar Medición'}
              </button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div className="text-slate-900 animate-pulse">Cargando registros...</div>
      ) : (
        <div className="bg-surface border border-border rounded-2xl overflow-hidden shadow-sm">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50 text-slate-500 uppercase font-medium text-xs border-b border-border">
              <tr>
                <th className="px-6 py-4">ID Muestra</th>
                <th className="px-6 py-4">Fecha</th>
                <th className="px-6 py-4">Bandeja</th>
                <th className="px-6 py-4 text-right">Altura Promedio</th>
                <th className="px-6 py-4 text-right">Diámetro Cuello</th>
                <th className="px-6 py-4">Observaciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {crecimientos.map(crec => (
                <tr key={crec.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4 font-mono text-slate-500 text-xs">{crec.id}</td>
                  <td className="px-6 py-4 font-medium text-slate-900">{crec.fecha}</td>
                  <td className="px-6 py-4 font-mono font-bold text-primary">{(crec as any).idBandeja || (crec as any).idLote}</td>
                  <td className="px-6 py-4 text-right font-medium text-slate-900">{crec.alturaPromedio} cm</td>
                  <td className="px-6 py-4 text-right font-medium text-slate-900">{crec.diametro} mm</td>
                  <td className="px-6 py-4 text-slate-500 text-xs">{crec.observacion || '-'}</td>
                </tr>
              ))}
              {crecimientos.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-slate-500">
                    No hay mediciones registradas.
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
