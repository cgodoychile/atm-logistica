import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { viveroService, type Vivero, type Meson, type Bandeja, type Mortalidad, type Manejo } from '../../lib/api/viveroService';
import { ArrowLeft, Boxes, AlertTriangle, Droplets, Leaf, Shield, Plus, MapPin, User, Activity, TrendingDown, FlaskConical, Scissors, X, ChevronRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../contexts/AuthContext';

export default function ViveroDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [loading, setLoading]     = useState(true);
  const [vivero, setVivero]       = useState<Vivero | null>(null);
  const [mesones, setMesones]     = useState<Meson[]>([]);
  const [bandejas, setBandejas]   = useState<Bandeja[]>([]);
  const [mortalidad, setMortalidad] = useState<Mortalidad[]>([]);
  const [manejos, setManejos]     = useState<Manejo[]>([]);
  const [lotes, setLotes]         = useState<any[]>([]);
  const [especies, setEspecies]   = useState<any[]>([]);

  const [showManejoModal, setShowManejoModal] = useState(false);
  const [manejoData, setManejoData] = useState({
    tipoLugar: 'VIVERO', idLugar: id || '', tipoManejo: 'Riego', observaciones: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => { if (id) loadData(); }, [id]);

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
      if (!foundVivero) { toast.error('Invernadero no encontrado'); navigate('/viveros'); return; }
      setVivero(foundVivero);
      setMesones(mesData);
      const mesonesIds       = mesData.map(m => m.id);
      const bandejasVivero   = banData.filter(b => mesonesIds.includes(b.idMeson));
      setBandejas(bandejasVivero);
      const bandejasIds      = bandejasVivero.map(b => b.id);
      setMortalidad(mortData.filter(m => bandejasIds.includes(m.idBandeja)));
      setManejos(manData.filter(m =>
        (m.tipoLugar === 'VIVERO' && m.idLugar === id) ||
        (m.tipoLugar === 'MESON' && mesonesIds.includes(m.idLugar))
      ));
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
        idLugar:      manejoData.tipoLugar === 'VIVERO' ? (id || '') : manejoData.idLugar,
        tipoLugar:    manejoData.tipoLugar as 'VIVERO' | 'MESON',
        fecha:        new Date().toISOString().split('T')[0],
        tipoManejo:   manejoData.tipoManejo,
        usuario:      user.nombre,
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
    return (
      <div className="max-w-6xl mx-auto space-y-6 pb-20">
        <div className="h-32 skeleton rounded-2xl" />
        <div className="grid grid-cols-2 gap-4">
          <div className="h-40 skeleton rounded-2xl" />
          <div className="h-40 skeleton rounded-2xl" />
        </div>
        <div className="h-64 skeleton rounded-2xl" />
      </div>
    );
  }

  /* ── Cálculos ─────────────────────────────────────────── */
  const capacidadTotal       = mesones.reduce((acc, m) => acc + Number(m.capacidadBandejas), 0);
  const bandejasActuales     = bandejas.length;
  const ocupacionPorcentaje  = capacidadTotal > 0 ? ((bandejasActuales / capacidadTotal) * 100).toFixed(1) : '0';
  const totalMuertes         = mortalidad.reduce((acc, curr) => acc + Number(curr.cantidad), 0);
  const totalPlantasActuales = bandejas.reduce((acc, b) => acc + Number(b.plantasActuales), 0);
  const totalSembradas       = totalPlantasActuales + totalMuertes;
  const mortalidadPorcentaje = totalSembradas > 0 ? ((totalMuertes / totalSembradas) * 100).toFixed(1) : '0';
  const ocNum = Number(ocupacionPorcentaje);
  const morNum = Number(mortalidadPorcentaje);

  /* Inventario por especie */
  const inventarioVariedades: Record<string, number> = {};
  const mortalidadVariedades: Record<string, number> = {};
  bandejas.forEach(b => {
    const lote    = lotes.find(l => l.id === b.idLote);
    const especie = lote ? especies.find(e => e.id === lote.idEspecie) : null;
    const nombre  = especie?.nombre || 'Desconocida';
    inventarioVariedades[nombre] = (inventarioVariedades[nombre] || 0) + Number(b.plantasActuales || 0);
  });
  mortalidad.forEach(m => {
    const b = bandejas.find(ban => ban.id === m.idBandeja);
    if (b) {
      const lote    = lotes.find(l => l.id === b.idLote);
      const especie = lote ? especies.find(e => e.id === lote.idEspecie) : null;
      const nombre  = especie?.nombre || 'Desconocida';
      mortalidadVariedades[nombre] = (mortalidadVariedades[nombre] || 0) + Number(m.cantidad || 0);
    }
  });

  /* Íconos y colores por tipo de manejo */
  const getManejoMeta = (tipo: string) => {
    if (tipo.includes('Riego'))       return { icon: <Droplets className="w-4 h-4" />,   bg: 'bg-blue-100',   text: 'text-blue-600',   border: 'border-blue-200'   };
    if (tipo.includes('Fitosanitario')) return { icon: <Shield className="w-4 h-4" />,   bg: 'bg-red-100',    text: 'text-red-600',    border: 'border-red-200'    };
    if (tipo.includes('Fertiliz'))    return { icon: <FlaskConical className="w-4 h-4" />, bg: 'bg-purple-100', text: 'text-purple-600', border: 'border-purple-200' };
    if (tipo.includes('Poda'))        return { icon: <Scissors className="w-4 h-4" />,    bg: 'bg-amber-100',  text: 'text-amber-600',  border: 'border-amber-200'  };
    return { icon: <Leaf className="w-4 h-4" />, bg: 'bg-emerald-100', text: 'text-emerald-600', border: 'border-emerald-200' };
  };

  const especiesArray = Object.entries(inventarioVariedades);
  const totalPlantasEspecies = especiesArray.reduce((s, [, v]) => s + v, 0);

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-20">

      {/* ── Hero Header ─────────────────────────────────────── */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6 shadow-xl">
        {/* Glow decoration */}
        <div className="absolute -top-16 -right-16 w-64 h-64 bg-primary/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-8 -left-8 w-48 h-48 bg-primary/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative flex items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate(-1)}
              className="p-2.5 bg-white/10 hover:bg-white/20 rounded-xl transition-colors border border-white/10 text-white shrink-0"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[10px] font-black uppercase tracking-widest text-primary/80 bg-primary/10 border border-primary/20 px-2 py-0.5 rounded-full">
                  Ficha Analítica
                </span>
                <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full border ${
                  vivero.activo ? 'text-emerald-300 bg-emerald-400/10 border-emerald-400/20' : 'text-red-300 bg-red-400/10 border-red-400/20'
                }`}>
                  {vivero.activo ? '● Activo' : '○ Inactivo'}
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight leading-tight">
                {vivero.nombre}
              </h1>
              <div className="flex flex-wrap items-center gap-4 mt-2">
                {vivero.ubicacion && (
                  <span className="flex items-center gap-1.5 text-sm text-slate-400 font-medium">
                    <MapPin className="w-3.5 h-3.5 text-slate-500" />
                    {vivero.ubicacion}
                  </span>
                )}
                {vivero.responsable && (
                  <span className="flex items-center gap-1.5 text-sm text-slate-400 font-medium">
                    <User className="w-3.5 h-3.5 text-slate-500" />
                    {vivero.responsable}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Mini stats in hero */}
          <div className="hidden sm:flex items-center gap-3 shrink-0">
            <div className="text-center bg-white/5 border border-white/10 rounded-xl px-4 py-3">
              <p className="text-2xl font-black text-white">{mesones.length}</p>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">Módulos</p>
            </div>
            <div className="text-center bg-white/5 border border-white/10 rounded-xl px-4 py-3">
              <p className="text-2xl font-black text-primary">{new Intl.NumberFormat('es-CL').format(totalPlantasActuales)}</p>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">Plantas</p>
            </div>
            <div className="text-center bg-white/5 border border-white/10 rounded-xl px-4 py-3">
              <p className="text-2xl font-black text-white">{manejos.length}</p>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">Manejos</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ── LEFT: KPIs + Variedades + Módulos ──────────────── */}
        <div className="lg:col-span-2 space-y-6">

          {/* KPI Cards */}
          <div className="grid grid-cols-2 gap-4">

            {/* Ocupación */}
            <div className="stat-card group">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Ocupación</p>
                  <h2 className="text-4xl font-black text-slate-900 mt-1 leading-none">
                    {ocupacionPorcentaje}<span className="text-xl text-slate-400 ml-0.5">%</span>
                  </h2>
                </div>
                <div className={`stat-icon ${ocNum > 90 ? 'stat-icon-orange' : 'stat-icon-blue'}`}>
                  <Boxes className="w-5 h-5" />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs text-slate-500 font-semibold mb-1.5">
                  <span>{bandejasActuales} bandejas activas</span>
                  <span>Cap. {capacidadTotal}</span>
                </div>
                <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-1000"
                    style={{
                      width: `${Math.min(100, ocNum)}%`,
                      background: ocNum > 90 ? 'linear-gradient(90deg,#f97316,#ea580c)'
                                : ocNum > 70 ? 'linear-gradient(90deg,#3b82f6,#2563eb)'
                                :              'linear-gradient(90deg,#96be1f,#7da019)'
                    }}
                  />
                </div>
                <p className={`text-xs font-bold mt-2 ${ocNum > 90 ? 'text-orange-500' : ocNum > 70 ? 'text-blue-500' : 'text-emerald-500'}`}>
                  {ocNum > 90 ? '⚠️ Capacidad casi llena' : ocNum > 70 ? 'Alta ocupación' : 'Capacidad disponible'}
                </p>
              </div>
            </div>

            {/* Mortalidad */}
            <div className="stat-card group">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Mortalidad Local</p>
                  <h2 className="text-4xl font-black text-slate-900 mt-1 leading-none">
                    {mortalidadPorcentaje}<span className="text-xl text-slate-400 ml-0.5">%</span>
                  </h2>
                </div>
                <div className={`stat-icon ${morNum > 20 ? 'stat-icon-orange' : 'stat-icon-emerald'}`}>
                  <AlertTriangle className="w-5 h-5" />
                </div>
              </div>
              <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden mb-2">
                <div
                  className="h-full rounded-full transition-all duration-1000"
                  style={{
                    width: `${Math.min(100, morNum)}%`,
                    background: morNum > 20 ? 'linear-gradient(90deg,#ef4444,#dc2626)'
                              : morNum > 10 ? 'linear-gradient(90deg,#f97316,#ea580c)'
                              :              'linear-gradient(90deg,#34d399,#10b981)'
                  }}
                />
              </div>
              <div className="flex items-center gap-2">
                <TrendingDown className="w-3.5 h-3.5 text-red-400 shrink-0" />
                <p className="text-xs font-semibold text-slate-500">
                  <span className="text-red-500 font-black">{new Intl.NumberFormat('es-CL').format(totalMuertes)}</span> plantas perdidas
                </p>
              </div>
            </div>
          </div>

          {/* Variedades */}
          <div className="card">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-3">
                <div className="stat-icon stat-icon-primary">
                  <Leaf className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">Variedades en Producción</h3>
                  <p className="text-xs text-slate-500 mt-0.5">{especiesArray.length} especie{especiesArray.length !== 1 ? 's' : ''} activa{especiesArray.length !== 1 ? 's' : ''}</p>
                </div>
              </div>
              <span className="badge badge-primary">{new Intl.NumberFormat('es-CL').format(totalPlantasEspecies)} plantas</span>
            </div>

            {especiesArray.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon"><Leaf className="w-6 h-6" /></div>
                <p className="empty-state-title">Sin inventario registrado</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {especiesArray.map(([nombre, cantidad]) => {
                  const muertas = mortalidadVariedades[nombre] || 0;
                  const total   = cantidad + muertas;
                  const pct     = total > 0 ? (cantidad / total) * 100 : 0;
                  return (
                    <div key={nombre} className="bg-gradient-to-br from-slate-50 to-white border border-slate-200/80 rounded-xl p-4 hover:shadow-md hover:border-primary/20 transition-all duration-200">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center shrink-0">
                            <Leaf className="w-4 h-4 text-primary" />
                          </div>
                          <p className="font-bold text-slate-800 text-sm leading-tight">{nombre}</p>
                        </div>
                        <span className="text-[10px] font-black text-emerald-600 bg-emerald-50 border border-emerald-100 px-1.5 py-0.5 rounded-full">
                          {pct.toFixed(0)}%
                        </span>
                      </div>
                      <div className="flex items-end justify-between mb-2">
                        <div>
                          <p className="text-2xl font-black text-slate-900 leading-none">{new Intl.NumberFormat('es-CL').format(cantidad)}</p>
                          <p className="text-[10px] text-emerald-600 font-bold mt-0.5">plantas vivas</p>
                        </div>
                        {muertas > 0 && (
                          <div className="text-right">
                            <p className="text-base font-black text-red-500 leading-none">{new Intl.NumberFormat('es-CL').format(muertas)}</p>
                            <p className="text-[10px] text-red-400 font-bold mt-0.5">bajas</p>
                          </div>
                        )}
                      </div>
                      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-primary to-accent rounded-full transition-all duration-700"
                          style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Módulos (Mesones) */}
          <div className="card overflow-hidden !p-0">
            <div className="px-6 py-4 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="stat-icon stat-icon-blue">
                  <Activity className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">Desglose por Módulos</h3>
                  <p className="text-xs text-slate-500 mt-0.5">{mesones.length} módulo{mesones.length !== 1 ? 's' : ''} habilitado{mesones.length !== 1 ? 's' : ''}</p>
                </div>
              </div>
            </div>

            <div className="divide-y divide-slate-50 max-h-[420px] overflow-y-auto custom-scrollbar">
              {mesones.map(meson => {
                const bandejasDelMeson = bandejas.filter(b => b.idMeson === meson.id);
                const bandejasMeson   = bandejasDelMeson.length;
                const ocMeson         = meson.capacidadBandejas > 0 ? ((bandejasMeson / meson.capacidadBandejas) * 100) : 0;
                const ocMesonStr      = ocMeson.toFixed(0);
                const lotesUnicos     = Array.from(new Set(bandejasDelMeson.map(b => b.idLote))).filter(Boolean);
                const lotesInfo       = lotesUnicos.map(idLote => {
                  const lote    = lotes.find(l => l.id === idLote);
                  const especie = lote ? especies.find(e => e.id === lote.idEspecie) : null;
                  return { numeroLote: lote?.numeroLote || idLote, especie: especie?.nombre || 'Desc.' };
                });

                return (
                  <div key={meson.id} className="px-5 py-4 flex flex-col sm:flex-row sm:items-center gap-4 hover:bg-slate-50/50 transition-colors group">
                    {/* Código */}
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-slate-100 to-slate-200 flex flex-col items-center justify-center shrink-0 border border-slate-200 group-hover:border-primary/30 transition-colors">
                        <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none">Mód</span>
                        <span className="text-xs font-black text-slate-700 leading-tight mt-0.5 text-center px-0.5">{meson.codigoUnico}</span>
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 leading-tight truncate">{meson.nombre}</p>
                        {lotesInfo.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5 mt-1.5">
                            {lotesInfo.map((info, idx) => (
                              <div key={idx} className="flex items-center gap-1 bg-emerald-50 border border-emerald-100 rounded-md px-2 py-0.5">
                                <Leaf className="w-3 h-3 text-emerald-500 shrink-0" />
                                <span className="text-[10px] font-bold text-emerald-700">Lote {info.numeroLote}</span>
                                <span className="text-[10px] text-emerald-500 font-medium">· {info.especie}</span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-slate-400 mt-1 italic">Sin lotes asignados</p>
                        )}
                      </div>
                    </div>

                    {/* Ocupación del mesón */}
                    <div className="flex flex-col items-end gap-1.5 shrink-0 min-w-[120px]">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-black text-slate-900">{bandejasMeson}</span>
                        <span className="text-xs text-slate-400 font-medium">/ {meson.capacidadBandejas}</span>
                        <span className={`text-xs font-black ml-1 ${ocMeson > 90 ? 'text-red-500' : ocMeson > 70 ? 'text-amber-500' : 'text-slate-500'}`}>
                          {ocMesonStr}%
                        </span>
                      </div>
                      <div className="w-28 h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${Math.min(100, ocMeson)}%`,
                            background: ocMeson > 90 ? '#ef4444' : ocMeson > 70 ? '#f59e0b' : '#96be1f'
                          }}
                        />
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-primary transition-colors" />
                    </div>
                  </div>
                );
              })}
              {mesones.length === 0 && (
                <div className="empty-state">
                  <div className="empty-state-icon"><Boxes className="w-6 h-6" /></div>
                  <p className="empty-state-title">Sin módulos</p>
                  <p className="empty-state-desc">No hay mesones registrados en este invernadero.</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── RIGHT: Manejos Agronómicos ────────────────────── */}
        <div className="space-y-6">
          <div className="card overflow-hidden !p-0 sticky top-4">
            <div className="px-5 py-4 border-b border-slate-100 bg-gradient-to-r from-primary/5 to-transparent flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 text-base">Manejos Agronómicos</h3>
                <p className="text-xs text-slate-500 mt-0.5">{manejos.length} registro{manejos.length !== 1 ? 's' : ''}</p>
              </div>
              <button
                onClick={() => setShowManejoModal(true)}
                className="btn-primary !py-2 !px-3 text-xs"
              >
                <Plus className="w-4 h-4" />
                Nuevo
              </button>
            </div>

            <div className="p-4 max-h-[600px] overflow-y-auto custom-scrollbar">
              {manejos.length === 0 ? (
                <div className="empty-state !py-10">
                  <div className="empty-state-icon"><Leaf className="w-6 h-6" /></div>
                  <p className="empty-state-title">Sin manejos</p>
                  <p className="empty-state-desc">Registra el primer manejo agronómico de este invernadero.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {manejos.slice().reverse().map(manejo => {
                    const meta = getManejoMeta(manejo.tipoManejo);
                    return (
                      <div key={manejo.id} className={`rounded-xl border p-4 hover:shadow-sm transition-all duration-200 ${meta.border} bg-white`}>
                        <div className="flex items-start gap-3">
                          <div className={`w-8 h-8 rounded-lg ${meta.bg} ${meta.text} flex items-center justify-center shrink-0 mt-0.5`}>
                            {meta.icon}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <p className={`font-bold text-sm ${meta.text}`}>{manejo.tipoManejo}</p>
                              <span className="text-[10px] font-bold text-slate-400 bg-slate-50 border border-slate-100 px-2 py-0.5 rounded-full shrink-0">
                                {new Date(manejo.fecha).toLocaleDateString('es-CL', { day: '2-digit', month: 'short' })}
                              </span>
                            </div>
                            <p className="text-xs text-slate-500 mt-0.5">
                              📍 {manejo.tipoLugar === 'VIVERO'
                                ? 'Invernadero completo'
                                : mesones.find(m => m.id === manejo.idLugar)?.nombre || 'Mesón'}
                            </p>
                            {manejo.observaciones && (
                              <p className="text-xs text-slate-600 mt-2 bg-slate-50 rounded-lg px-3 py-2 leading-relaxed border border-slate-100">
                                {manejo.observaciones}
                              </p>
                            )}
                            <p className="text-[10px] text-slate-400 font-semibold mt-2">
                              👤 {manejo.usuario}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── Modal Manejo ──────────────────────────────────── */}
      {showManejoModal && (
        <div className="modal-overlay">
          <div className="modal-content max-w-md">
            <div className="modal-header">
              <div className="flex items-center gap-3">
                <div className="stat-icon stat-icon-primary w-9 h-9">
                  <Leaf className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Nuevo Manejo Agronómico</h2>
                  <p className="text-xs text-slate-500">{vivero.nombre}</p>
                </div>
              </div>
              <button
                onClick={() => setShowManejoModal(false)}
                className="p-2 hover:bg-slate-100 rounded-xl transition-colors text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCrearManejo}>
              <div className="modal-body space-y-4">
                <div>
                  <label className="form-label">Tipo de Manejo</label>
                  <select
                    value={manejoData.tipoManejo}
                    onChange={e => setManejoData({ ...manejoData, tipoManejo: e.target.value })}
                    className="select-field"
                  >
                    <option value="Riego">💧 Riego</option>
                    <option value="Fertilización">⚗️ Fertilización</option>
                    <option value="Desmalezado">🌿 Desmalezado</option>
                    <option value="Control Fitosanitario">🛡️ Control Fitosanitario</option>
                    <option value="Poda">✂️ Poda</option>
                    <option value="Otro">📋 Otro</option>
                  </select>
                </div>

                <div>
                  <label className="form-label">Alcance</label>
                  <select
                    value={manejoData.tipoLugar}
                    onChange={e => setManejoData({
                      ...manejoData,
                      tipoLugar: e.target.value,
                      idLugar: e.target.value === 'VIVERO' ? (id || '') : (mesones[0]?.id || '')
                    })}
                    className="select-field"
                  >
                    <option value="VIVERO">🏠 Invernadero Completo</option>
                    <option value="MESON">📦 Módulo Específico</option>
                  </select>
                </div>

                {manejoData.tipoLugar === 'MESON' && (
                  <div>
                    <label className="form-label">Seleccionar Módulo</label>
                    <select
                      value={manejoData.idLugar}
                      onChange={e => setManejoData({ ...manejoData, idLugar: e.target.value })}
                      className="select-field"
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
                  <label className="form-label">Observaciones</label>
                  <textarea
                    value={manejoData.observaciones}
                    onChange={e => setManejoData({ ...manejoData, observaciones: e.target.value })}
                    className="input-field resize-none h-24"
                    placeholder="Producto aplicado, dosis, condiciones, etc..."
                    required
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  onClick={() => setShowManejoModal(false)}
                  className="px-4 py-2 text-sm text-slate-600 font-semibold hover:bg-slate-100 rounded-xl transition-colors"
                >
                  Cancelar
                </button>
                <button type="submit" disabled={isSubmitting} className="btn-primary">
                  {isSubmitting ? (
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Guardando...
                    </span>
                  ) : (
                    <><Plus className="w-4 h-4" /> Guardar Manejo</>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
