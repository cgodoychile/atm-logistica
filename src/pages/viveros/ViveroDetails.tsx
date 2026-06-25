import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { viveroService, type Vivero, type Meson, type Bandeja, type Mortalidad, type Manejo } from '../../lib/api/viveroService';
import { ArrowLeft, Boxes, AlertTriangle, Droplets, Leaf, Shield, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../contexts/AuthContext';

export default function ViveroDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [vivero, setVivero] = useState<Vivero | null>(null);
  const [mesones, setMesones] = useState<Meson[]>([]);
  const [bandejas, setBandejas] = useState<Bandeja[]>([]);
  const [mortalidad, setMortalidad] = useState<Mortalidad[]>([]);
  const [manejos, setManejos] = useState<Manejo[]>([]);
  const [lotes, setLotes] = useState<any[]>([]);
  const [especies, setEspecies] = useState<any[]>([]);

  // Modal Manejos
  const [showManejoModal, setShowManejoModal] = useState(false);
  const [manejoData, setManejoData] = useState({ tipoLugar: 'VIVERO', idLugar: id || '', tipoManejo: 'Riego', observaciones: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (id) loadData();
  }, [id]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [vivData, mesData, banData, mortData, manData, lotesData, especiesData] = await Promise.all([
        viveroService.getViveros(),
        viveroService.getMesones(id),
        viveroService.getBandejas(),
        viveroService.getMortalidad(),
        viveroService.getManejos(),
        viveroService.getLotes(),
        viveroService.getEspecies()
      ]);

      const foundVivero = vivData.find(v => v.id === id);
      if (!foundVivero) {
        toast.error('Invernadero no encontrado');
        navigate('/viveros');
        return;
      }
      setVivero(foundVivero);
      setMesones(mesData);

      const mesonesIds = mesData.map(m => m.id);
      const bandejasVivero = banData.filter(b => mesonesIds.includes(b.idMeson));
      setBandejas(bandejasVivero);

      const bandejasIds = bandejasVivero.map(b => b.id);
      setMortalidad(mortData.filter(m => bandejasIds.includes(m.idBandeja)));

      // Manejos del vivero y sus mesones
      const manejosRelacionados = manData.filter(m => 
        (m.tipoLugar === 'VIVERO' && m.idLugar === id) || 
        (m.tipoLugar === 'MESON' && mesonesIds.includes(m.idLugar))
      );
      setManejos(manejosRelacionados);
      setLotes(lotesData);
      setEspecies(especiesData);

    } catch (e: any) {
      toast.error('Error al cargar datos: ' + e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCrearManejo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setIsSubmitting(true);
    try {
      await viveroService.crearManejo({
        idLugar: manejoData.tipoLugar === 'VIVERO' ? (id || '') : manejoData.idLugar,
        tipoLugar: manejoData.tipoLugar as 'VIVERO' | 'MESON',
        fecha: new Date().toISOString().split('T')[0],
        tipoManejo: manejoData.tipoManejo,
        usuario: user.nombre,
        observaciones: manejoData.observaciones
      });
      toast.success('Manejo registrado exitosamente');
      setShowManejoModal(false);
      setManejoData({ tipoLugar: 'VIVERO', idLugar: id || '', tipoManejo: 'Riego', observaciones: '' });
      loadData();
    } catch (error: any) {
      toast.error('Error: ' + error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading || !vivero) {
    return <div className="text-slate-900 animate-pulse font-medium">Cargando detalles del invernadero...</div>;
  }

  // Cálculos de Ocupación
  const capacidadTotal = mesones.reduce((acc, m) => acc + Number(m.capacidadBandejas), 0);
  const bandejasActuales = bandejas.length;
  const ocupacionPorcentaje = capacidadTotal > 0 ? ((bandejasActuales / capacidadTotal) * 100).toFixed(1) : "0";

  // Cálculos de Mortalidad
  const totalMuertes = mortalidad.reduce((acc, curr) => acc + Number(curr.cantidad), 0);
  const totalPlantasActuales = bandejas.reduce((acc, b) => acc + Number(b.plantasActuales), 0);
  const totalSembradas = totalPlantasActuales + totalMuertes; // Aproximación
  const mortalidadPorcentaje = totalSembradas > 0 ? ((totalMuertes / totalSembradas) * 100).toFixed(1) : "0";

  // Inventario y Mortalidad por Variedad/Especie
  const inventarioVariedades: Record<string, number> = {};
  const mortalidadVariedades: Record<string, number> = {};
  
  bandejas.forEach(b => {
    const lote = lotes.find(l => l.id === b.idLote);
    const especie = lote ? especies.find(e => e.id === lote.idEspecie) : null;
    const nombreEspecie = especie ? especie.nombre : 'Desconocida';
    inventarioVariedades[nombreEspecie] = (inventarioVariedades[nombreEspecie] || 0) + Number(b.plantasActuales || 0);
  });

  mortalidad.forEach(m => {
    const b = bandejas.find(ban => ban.id === m.idBandeja);
    if (b) {
      const lote = lotes.find(l => l.id === b.idLote);
      const especie = lote ? especies.find(e => e.id === lote.idEspecie) : null;
      const nombreEspecie = especie ? especie.nombre : 'Desconocida';
      mortalidadVariedades[nombreEspecie] = (mortalidadVariedades[nombreEspecie] || 0) + Number(m.cantidad || 0);
    }
  });

  // Iconos por manejo
  const getManejoIcon = (tipo: string) => {
    if (tipo.includes('Riego')) return <Droplets className="w-5 h-5 text-blue-500" />;
    if (tipo.includes('Fitosanitario')) return <Shield className="w-5 h-5 text-red-500" />;
    return <Leaf className="w-5 h-5 text-emerald-500" />;
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-20">
      <div className="flex items-center gap-4 mb-6">
        <button onClick={() => navigate(-1)} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
          <ArrowLeft className="w-6 h-6 text-slate-600" />
        </button>
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">{vivero.nombre}</h1>
          <p className="text-sm text-slate-500 font-medium">Análisis y Gestión Agronómica</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: KPIs & Mesones */}
        <div className="lg:col-span-2 space-y-6">
          {/* Main KPIs */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-surface border border-border p-6 rounded-2xl shadow-sm">
              <div className="flex justify-between items-start mb-4">
                <p className="text-sm font-bold text-slate-500 uppercase tracking-wider">Ocupación</p>
                <div className="p-2 bg-blue-50 text-blue-600 rounded-lg"><Boxes className="w-5 h-5" /></div>
              </div>
              <h2 className="text-4xl font-black text-slate-900">{ocupacionPorcentaje}%</h2>
              <div className="mt-4">
                <div className="flex justify-between text-xs text-slate-500 font-medium mb-1">
                  <span>{bandejasActuales} bandejas</span>
                  <span>Capacidad: {capacidadTotal}</span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-blue-500 rounded-full" 
                    style={{ width: `${Math.min(100, Number(ocupacionPorcentaje))}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="bg-surface border border-border p-6 rounded-2xl shadow-sm">
              <div className="flex justify-between items-start mb-4">
                <p className="text-sm font-bold text-slate-500 uppercase tracking-wider">Mortalidad Local</p>
                <div className="p-2 bg-red-50 text-red-500 rounded-lg"><AlertTriangle className="w-5 h-5" /></div>
              </div>
              <h2 className="text-4xl font-black text-slate-900">{mortalidadPorcentaje}%</h2>
              <p className="text-sm text-slate-500 mt-2 font-medium">
                {new Intl.NumberFormat('es-CL').format(totalMuertes)} plantas muertas en total
              </p>
            </div>
          </div>

          {/* Inventario por Especies */}
          <div className="bg-surface border border-border rounded-2xl shadow-sm overflow-hidden">
            <div className="p-6 border-b border-border bg-slate-50">
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Leaf className="w-5 h-5 text-emerald-500" /> Variedades en Bandejas
              </h3>
            </div>
            <div className="p-6 grid grid-cols-2 md:grid-cols-4 gap-4">
              {Object.entries(inventarioVariedades).map(([nombre, cantidad]) => (
                <div key={nombre} className="bg-white border border-slate-100 p-4 rounded-xl shadow-sm">
                  <p className="text-xs font-bold text-slate-500 mb-1">{nombre}</p>
                  <p className="text-2xl font-black text-slate-900 leading-none">{new Intl.NumberFormat('es-CL').format(cantidad)}</p>
                  <p className="text-[10px] text-emerald-600 font-bold mb-2">plantas vivas</p>
                  <div className="pt-2 border-t border-slate-100">
                    <p className="text-sm font-bold text-red-500 leading-none">{new Intl.NumberFormat('es-CL').format(mortalidadVariedades[nombre] || 0)}</p>
                    <p className="text-[10px] text-red-400 font-bold">bajas (mortalidad)</p>
                  </div>
                </div>
              ))}
              {Object.keys(inventarioVariedades).length === 0 && (
                <div className="col-span-full py-4 text-center text-slate-500 italic">No hay inventario registrado.</div>
              )}
            </div>
          </div>

          {/* Mesones List */}
          <div className="bg-surface border border-border rounded-2xl shadow-sm overflow-hidden">
            <div className="p-6 border-b border-border">
              <h3 className="text-lg font-bold text-slate-900">Desglose por Módulos (Mesones)</h3>
            </div>
            <div className="divide-y divide-border max-h-[400px] overflow-y-auto custom-scrollbar">
              {mesones.map(meson => {
                const bandejasDelMeson = bandejas.filter(b => b.idMeson === meson.id);
                const bandejasMeson = bandejasDelMeson.length;
                const ocMeson = meson.capacidadBandejas > 0 ? ((bandejasMeson / meson.capacidadBandejas) * 100).toFixed(0) : "0";
                
                // Extraer Lotes y Especies únicos en este mesón
                const lotesUnicos = Array.from(new Set(bandejasDelMeson.map(b => b.idLote))).filter(Boolean);
                const lotesInfo = lotesUnicos.map(idLote => {
                  const lote = lotes.find(l => l.id === idLote);
                  const especie = lote ? especies.find(e => e.id === lote.idEspecie) : null;
                  return {
                    numeroLote: lote?.numeroLote || idLote,
                    especie: especie?.nombre || 'Desc.'
                  };
                });
                
                return (
                  <div key={meson.id} className="p-5 flex flex-col md:flex-row md:items-center justify-between hover:bg-slate-50 transition-colors gap-4 border-b border-border/50 last:border-0">
                    <div className="flex items-start gap-4">
                      <div className="bg-white border border-slate-200 min-w-[3.5rem] px-2 h-14 rounded-xl flex flex-col items-center justify-center shrink-0 shadow-sm">
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">Mód</span>
                        <span className="text-sm font-black text-slate-700 leading-none whitespace-nowrap">{meson.codigoUnico}</span>
                      </div>
                      <div>
                        <p className="font-bold text-slate-900 text-lg leading-tight">{meson.nombre}</p>
                        
                        {lotesInfo.length > 0 ? (
                          <div className="flex flex-wrap gap-2 mt-2">
                            {lotesInfo.map((info, idx) => (
                              <div key={idx} className="flex items-center bg-emerald-50 border border-emerald-100 rounded-md overflow-hidden shadow-sm">
                                <div className="bg-emerald-100/50 px-2 py-1 flex items-center justify-center">
                                  <Leaf className="w-3.5 h-3.5 text-emerald-600" />
                                </div>
                                <span className="text-xs font-bold text-emerald-800 px-2">Lote {info.numeroLote}</span>
                                <div className="w-px h-4 bg-emerald-200/50"></div>
                                <span className="text-xs font-medium text-emerald-600 px-2">{info.especie}</span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-slate-400 mt-1 font-medium italic">Sin lotes asignados</p>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex flex-col items-end gap-1.5 shrink-0 bg-slate-50/50 p-3 rounded-xl border border-slate-100">
                      <div className="text-xs font-bold text-slate-500">
                        <span className="text-slate-900 text-sm">{bandejasMeson}</span> / {meson.capacidadBandejas} <span className="font-medium text-slate-400">bandejas</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="w-24 h-2 bg-slate-200 rounded-full overflow-hidden shadow-inner">
                          <div 
                            className={`h-full rounded-full transition-all duration-500 ${Number(ocMeson) > 90 ? 'bg-red-500' : 'bg-primary'}`} 
                            style={{ width: `${Math.min(100, Number(ocMeson))}%` }}
                          />
                        </div>
                        <span className="text-sm font-black text-slate-700 w-9 text-right">{ocMeson}%</span>
                      </div>
                    </div>
                  </div>
                );
              })}
              {mesones.length === 0 && (
                <div className="p-8 text-center text-slate-500 italic">No hay mesones registrados en este invernadero.</div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Manejos Agronómicos */}
        <div className="space-y-6">
          <div className="bg-surface border border-border rounded-2xl shadow-sm overflow-hidden">
            <div className="p-6 border-b border-border flex justify-between items-center bg-slate-50">
              <h3 className="text-lg font-bold text-slate-900">Manejos Agronómicos</h3>
              <button 
                onClick={() => setShowManejoModal(true)}
                className="p-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6">
              <div className="space-y-4">
                {manejos.slice().reverse().map(manejo => (
                  <div key={manejo.id} className="flex gap-4 relative">
                    <div className="absolute top-8 left-5 w-0.5 h-full bg-slate-100 -z-10" />
                    <div className="bg-white p-2 rounded-full border-2 border-slate-100 z-10 h-max">
                      {getManejoIcon(manejo.tipoManejo)}
                    </div>
                    <div className="flex-1 bg-slate-50 border border-border rounded-xl p-4">
                      <div className="flex justify-between items-start mb-1">
                        <p className="font-bold text-slate-900">{manejo.tipoManejo}</p>
                        <span className="text-[10px] font-bold text-slate-500 bg-white px-2 py-1 rounded-full border border-slate-200">
                          {new Date(manejo.fecha).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mb-2">
                        Aplicado a: <strong className="text-slate-700">
                          {manejo.tipoLugar === 'VIVERO' ? 'Invernadero Completo' : mesones.find(m => m.id === manejo.idLugar)?.nombre || 'Mesón'}
                        </strong>
                      </p>
                      {manejo.observaciones && (
                        <p className="text-sm text-slate-700 bg-white p-2 rounded-lg border border-slate-100">{manejo.observaciones}</p>
                      )}
                      <p className="text-[10px] text-slate-400 mt-2 font-medium">Resp: {manejo.usuario}</p>
                    </div>
                  </div>
                ))}
                {manejos.length === 0 && (
                  <div className="text-center py-8">
                    <Leaf className="w-12 h-12 text-slate-200 mx-auto mb-3" />
                    <p className="text-slate-500 font-medium">No hay manejos registrados.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modal Manejo */}
      {showManejoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl border border-border">
            <h2 className="text-xl font-bold text-slate-900 mb-4">Registrar Nuevo Manejo</h2>
            <form onSubmit={handleCrearManejo} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Tipo de Manejo</label>
                <select 
                  value={manejoData.tipoManejo}
                  onChange={e => setManejoData({...manejoData, tipoManejo: e.target.value})}
                  className="w-full bg-slate-50 border border-border text-slate-900 rounded-xl px-4 py-3 font-medium focus:ring-2 focus:ring-primary/50 outline-none"
                >
                  <option value="Riego">Riego</option>
                  <option value="Fertilización">Fertilización</option>
                  <option value="Desmalezado">Desmalezado</option>
                  <option value="Control Fitosanitario">Control Fitosanitario</option>
                  <option value="Poda">Poda</option>
                  <option value="Otro">Otro</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Alcance (Aplicar a)</label>
                <select 
                  value={manejoData.tipoLugar}
                  onChange={e => setManejoData({
                    ...manejoData, 
                    tipoLugar: e.target.value,
                    idLugar: e.target.value === 'VIVERO' ? (id || '') : (mesones[0]?.id || '')
                  })}
                  className="w-full bg-slate-50 border border-border text-slate-900 rounded-xl px-4 py-3 font-medium focus:ring-2 focus:ring-primary/50 outline-none"
                >
                  <option value="VIVERO">Invernadero Completo</option>
                  <option value="MESON">Mesón Específico</option>
                </select>
              </div>

              {manejoData.tipoLugar === 'MESON' && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Seleccionar Mesón</label>
                  <select 
                    value={manejoData.idLugar}
                    onChange={e => setManejoData({...manejoData, idLugar: e.target.value})}
                    className="w-full bg-slate-50 border border-border text-slate-900 rounded-xl px-4 py-3 font-medium focus:ring-2 focus:ring-primary/50 outline-none"
                    required
                  >
                    <option value="">Seleccione...</option>
                    {mesones.map(m => (
                      <option key={m.id} value={m.id}>{m.nombre} ({m.codigoUnico})</option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Observaciones</label>
                <textarea 
                  value={manejoData.observaciones}
                  onChange={e => setManejoData({...manejoData, observaciones: e.target.value})}
                  className="w-full bg-slate-50 border border-border text-slate-900 rounded-xl px-4 py-3 font-medium focus:ring-2 focus:ring-primary/50 outline-none resize-none h-24"
                  placeholder="Detalles del producto aplicado, dosis, etc..."
                  required
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-border">
                <button 
                  type="button" 
                  onClick={() => setShowManejoModal(false)}
                  className="px-4 py-2 text-slate-600 font-medium hover:bg-slate-100 rounded-lg"
                >
                  Cancelar
                </button>
                <button 
                  type="submit" 
                  disabled={isSubmitting}
                  className="px-6 py-2 bg-primary text-white font-bold rounded-lg hover:bg-primary/90 disabled:opacity-50"
                >
                  {isSubmitting ? 'Guardando...' : 'Guardar Manejo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
