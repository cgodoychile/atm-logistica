import { useState, useEffect } from 'react';
import { AlertTriangle, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { viveroService, type Mortalidad, type Bandeja, type Meson, type Vivero, type Lote, type Especie } from '../../lib/api/viveroService';
import InfoButton from '../../components/InfoButton';

export default function Mortalidad() {
  const [mortalidadList, setMortalidadList] = useState<Mortalidad[]>([]);
  const [bandejas, setBandejas] = useState<Bandeja[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const [mesones, setMesones] = useState<Meson[]>([]);
  const [viveros, setViveros] = useState<Vivero[]>([]);
  const [lotes, setLotes] = useState<Lote[]>([]);
  const [especies, setEspecies] = useState<Especie[]>([]);
  
  // Form state
  const [idViveroFiltro, setIdViveroFiltro] = useState('');
  const [idMesonFiltro, setIdMesonFiltro] = useState('');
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
    const [morData, bandejasData, mData, vData, lData, eData] = await Promise.all([
      viveroService.getMortalidad(),
      viveroService.getBandejas(),
      viveroService.getMesones(),
      viveroService.getViveros(),
      viveroService.getLotes(),
      viveroService.getEspecies()
    ]);
    setMortalidadList(morData);
    setBandejas(bandejasData);
    setMesones(mData);
    setViveros(vData);
    setLotes(lData);
    setEspecies(eData);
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
      setIdViveroFiltro('');
      setIdMesonFiltro('');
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

  const mesonesFiltrados = idViveroFiltro 
    ? mesones.filter(m => m.idVivero === idViveroFiltro) 
    : mesones;
    
  const bandejasFiltradas = idMesonFiltro
    ? bandejas.filter(b => b.idMeson === idMesonFiltro)
    : bandejas;

  const selectedBandeja = bandejas.find(b => b.id === idBandeja);
  let infoContext = null;
  if (selectedBandeja) {
    const lote = lotes.find(l => l.id === selectedBandeja.idLote);
    const meson = mesones.find(m => m.id === selectedBandeja.idMeson);
    const vivero = meson ? viveros.find(v => v.id === meson.idVivero) : null;
    const especie = lote ? especies.find(e => e.id === lote.idEspecie) : null;
    
    infoContext = {
      vivero: vivero ? vivero.nombre : 'Desconocido',
      meson: meson ? meson.nombre : 'Desconocido',
      lote: lote ? lote.numeroLote : 'Desconocido',
      fechaSiembra: lote ? new Date(lote.fechaSiembra).toLocaleDateString() : 'Desconocida',
      especie: especie ? especie.nombre : 'Desconocida'
    };
  }

  return (
    <div className="space-y-6">
      <header className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            Control de Mortalidad
            <InfoButton 
              title="Módulo de Mortalidad" 
              description="Aquí se registran todas las bajas o pérdidas de plantas.\n\n• Debes buscar la bandeja afectada usando los filtros de Invernadero y Mesón.\n• Selecciona la causa de muerte para mantener el diagnóstico estadístico.\n• Al guardar, se restará automáticamente esa cantidad del stock de Plantas Vivas de esa bandeja." 
            />
          </h1>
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
              <label className="block text-sm font-medium text-slate-600 mb-1">Filtrar por Invernadero</label>
              <select 
                value={idViveroFiltro}
                onChange={e => {
                  setIdViveroFiltro(e.target.value);
                  setIdMesonFiltro('');
                  setIdBandeja('');
                }}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-4 py-2 text-slate-900 focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500"
              >
                <option value="">Todos los Invernaderos...</option>
                {viveros.map(v => (
                  <option key={v.id} value={v.id}>{v.nombre}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">Filtrar por Mesón</label>
              <select 
                value={idMesonFiltro}
                onChange={e => {
                  setIdMesonFiltro(e.target.value);
                  setIdBandeja('');
                }}
                disabled={!idViveroFiltro}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-4 py-2 text-slate-900 focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500 disabled:opacity-50"
              >
                <option value="">Todos los Mesones...</option>
                {mesonesFiltrados.map(m => (
                  <option key={m.id} value={m.id}>{m.nombre}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">Bandeja Afectada</label>
              <select 
                required
                value={idBandeja}
                onChange={e => setIdBandeja(e.target.value)}
                disabled={!idMesonFiltro}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-4 py-2 text-slate-900 focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500 disabled:opacity-50"
              >
                <option value="">Seleccione bandeja...</option>
                {bandejasFiltradas.map(b => {
                  const l = lotes.find(l => l.id === b.idLote);
                  const esp = l ? especies.find(e => e.id === l.idEspecie) : null;
                  const label = `${b.codigoBandeja || b.id} - ${esp ? esp.sigla : ''} (Lote ${l ? l.numeroLote : ''}) - Vivas: ${b.plantasActuales}`;
                  return <option key={b.id} value={b.id}>{label}</option>
                })}
              </select>
            </div>

            {infoContext && (
              <div className="md:col-span-2 lg:col-span-3 bg-slate-50 p-4 rounded-xl border border-slate-200 shadow-inner grid grid-cols-2 md:grid-cols-5 gap-4">
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Invernadero</p>
                  <p className="text-sm font-medium text-slate-800">{infoContext.vivero}</p>
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Mesón</p>
                  <p className="text-sm font-medium text-slate-800">{infoContext.meson}</p>
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Especie</p>
                  <p className="text-sm font-medium text-slate-800">{infoContext.especie}</p>
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Lote</p>
                  <p className="text-sm font-medium text-slate-800">{infoContext.lote}</p>
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">F. Siembra</p>
                  <p className="text-sm font-medium text-slate-800">{infoContext.fechaSiembra}</p>
                </div>
              </div>
            )}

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
                <th className="px-6 py-4">Ubicación / Origen</th>
                <th className="px-6 py-4">Bandeja</th>
                <th className="px-6 py-4 text-right">Cantidad</th>
                <th className="px-6 py-4">Causa</th>
                <th className="px-6 py-4">Observaciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {mortalidadList.map(mor => {
                const bandeja = bandejas.find(b => b.id === (mor as any).idBandeja);
                const meson = mesones.find(m => m.id === bandeja?.idMeson);
                const vivero = viveros.find(v => v.id === meson?.idVivero);
                const lote = lotes.find(l => l.id === bandeja?.idLote);
                const especie = especies.find(e => e.id === lote?.idEspecie);

                return (
                <tr key={mor.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4 font-mono text-slate-500 text-xs">{mor.id}</td>
                  <td className="px-6 py-4 font-medium text-slate-900">{mor.fecha}</td>
                  <td className="px-6 py-4">
                    {vivero ? (
                      <div className="flex flex-col gap-1">
                        <span className="text-xs font-bold text-slate-800 flex items-center gap-1">
                          {vivero.nombre} <span className="text-slate-400 font-normal">› {meson?.nombre}</span>
                        </span>
                        <span className="text-[10px] font-bold text-primary uppercase bg-primary/10 px-2 py-0.5 rounded-full inline-block w-max">
                          Lote: {lote?.numeroLote} {especie ? `(${especie.sigla})` : ''}
                        </span>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400 italic">Registro huérfano</span>
                    )}
                  </td>
                  <td className="px-6 py-4 font-mono font-bold text-slate-600 text-xs">{(mor as any).idBandeja || (mor as any).idLote}</td>
                  <td className="px-6 py-4 text-right font-black text-red-500">{mor.cantidad} bajas</td>
                  <td className="px-6 py-4">
                    <span className="bg-red-50 text-red-600 px-2 py-1 rounded-md text-xs font-bold border border-red-100">
                      {mor.tipoMuerte}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-slate-500 text-xs max-w-xs truncate" title={mor.observacion || ''}>{mor.observacion || '-'}</td>
                </tr>
              )})}
              {mortalidadList.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-slate-500">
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
