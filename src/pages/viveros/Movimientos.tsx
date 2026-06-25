import { useState, useEffect } from 'react';
import { ArrowRightLeft, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { viveroService, type Movimiento, type Bandeja, type Meson } from '../../lib/api/viveroService';

import { useAuth } from '../../contexts/AuthContext';

export default function Movimientos() {
  const { user } = useAuth();
  const [movimientos, setMovimientos] = useState<Movimiento[]>([]);
  const [bandejas, setBandejas] = useState<Bandeja[]>([]);
  const [mesones, setMesones] = useState<Meson[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Form state
  const [idBandeja, setIdBandeja] = useState('');
  const [haciaMeson, setHaciaMeson] = useState('');
  const [fecha, setFecha] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    const [movData, bandData, mesonData] = await Promise.all([
      viveroService.getMovimientos(),
      viveroService.getBandejas(),
      viveroService.getMesones()
    ]);
    setMovimientos(movData);
    setBandejas(bandData);
    setMesones(mesonData);
    setLoading(false);
  };

  const selectedBandeja = bandejas.find(b => b.id === idBandeja);
  const currentMeson = selectedBandeja ? mesones.find(m => m.id === selectedBandeja.idMeson) : null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBandeja || !currentMeson) return;
    
    if (currentMeson.id === haciaMeson) {
      alert("La bandeja ya se encuentra en este mesón.");
      return;
    }

    setIsSubmitting(true);
    try {
      await viveroService.registrarMovimiento({
        idBandeja,
        desdeMeson: currentMeson.id,
        haciaMeson,
        fecha,
        usuario: user?.nombre || 'Usuario Desconocido'
      });
      toast.success('Movimiento registrado correctamente');
      setShowForm(false);
      setIdBandeja('');
      setHaciaMeson('');
      loadData();
    } catch (error: any) {
      toast.error('Error al registrar movimiento');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getMesonName = (id: string) => mesones.find(m => m.id === id)?.nombre || id;

  return (
    <div className="space-y-6">
      <header className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Movimientos de Bandejas</h1>
          <p className="text-slate-500 mt-1">Registro de traslados entre mesones e invernaderos.</p>
        </div>
        <button 
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg font-medium hover:bg-primary/90 transition-colors shadow-sm"
        >
          <Plus className="w-5 h-5" /> Registrar Traslado
        </button>
      </header>

      {/* Modal Form */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-3xl p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto custom-scrollbar">
            <h2 className="text-2xl font-bold text-slate-900 mb-6">Registrar Nuevo Traslado</h2>
          <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">Fecha</label>
                <input 
                  required
                  type="date" 
                  value={fecha}
                  onChange={e => setFecha(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-slate-900 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">Bandeja a Trasladar</label>
                <select 
                  required
                  value={idBandeja}
                  onChange={e => setIdBandeja(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-slate-900 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                >
                  <option value="">Seleccione bandeja...</option>
                  {bandejas.map(b => (
                    <option key={b.id} value={b.id}>{b.codigoBandeja || b.id} (Actualmente en {getMesonName(b.idMeson)})</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-4">
              <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 h-[72px] flex items-center">
                <span className="text-sm font-medium text-slate-500 mr-2">Mesón Origen:</span>
                <span className="text-sm font-bold text-slate-900">{currentMeson ? currentMeson.nombre : '-'}</span>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">Mesón Destino</label>
                <select 
                  required
                  value={haciaMeson}
                  onChange={e => setHaciaMeson(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-slate-900 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                >
                  <option value="">Seleccione destino...</option>
                  {mesones.filter(m => m.id !== currentMeson?.id).map(m => (
                    <option key={m.id} value={m.id}>{m.nombre}</option>
                  ))}
                </select>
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
                {isSubmitting ? 'Guardando...' : 'Registrar Movimiento'}
              </button>
            </div>
          </form>
          </div>
        </div>
      )}

      {loading ? (
        <div className="text-slate-900 animate-pulse">Cargando historial...</div>
      ) : (
        <div className="bg-surface border border-border rounded-2xl overflow-hidden shadow-sm">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50 text-slate-500 uppercase font-medium text-xs border-b border-border">
              <tr>
                <th className="px-6 py-4">ID Traslado</th>
                <th className="px-6 py-4">Fecha</th>
                <th className="px-6 py-4">Bandeja</th>
                <th className="px-6 py-4">Origen</th>
                <th className="px-6 py-4"></th>
                <th className="px-6 py-4">Destino</th>
                <th className="px-6 py-4">Usuario</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {movimientos.map(mov => (
                <tr key={mov.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4 font-mono text-slate-500 text-xs">{mov.id}</td>
                  <td className="px-6 py-4 font-medium text-slate-900">{mov.fecha}</td>
                  <td className="px-6 py-4 font-mono font-bold text-primary">{mov.idBandeja}</td>
                  <td className="px-6 py-4 text-slate-600">{getMesonName(mov.desdeMeson)}</td>
                  <td className="px-6 py-4 text-center text-slate-300"><ArrowRightLeft className="w-4 h-4 inline" /></td>
                  <td className="px-6 py-4 font-medium text-slate-900">{getMesonName(mov.haciaMeson)}</td>
                  <td className="px-6 py-4 text-slate-500 text-xs">{mov.usuario}</td>
                </tr>
              ))}
              {movimientos.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-slate-500">
                    No hay traslados registrados.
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
