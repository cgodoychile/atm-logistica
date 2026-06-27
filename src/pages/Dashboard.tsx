import { TrendingUp, CheckCircle2, Trees, Factory, Target, Boxes, X, Ruler } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useEffect, useState } from 'react';
import { viveroService, type Meta } from '../lib/api/viveroService';
import toast from 'react-hot-toast';

export default function Dashboard() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  
  // Metas State
  const [showMetaModal, setShowMetaModal] = useState(false);
  const [metaObjetivo, setMetaObjetivo] = useState(50000);
  const [isSubmittingMeta, setIsSubmittingMeta] = useState(false);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      const data = await viveroService.getDashboardStats();
      setStats(data);
    } catch (e: any) {
      toast.error('Error al cargar dashboard: ' + e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmittingMeta(true);
    try {
      const currentMonth = new Date().toISOString().substring(0, 7);
      await viveroService.crearMeta({
        mes: currentMonth,
        ano: currentMonth.split('-')[0],
        cantidadObjetivo: Number(metaObjetivo),
        observaciones: 'Meta ingresada manualmente'
      });
      toast.success('Meta establecida con éxito');
      setShowMetaModal(false);
      loadDashboard();
    } catch (error: any) {
      toast.error('Error al establecer meta: ' + error.message);
    } finally {
      setIsSubmittingMeta(false);
    }
  };

  if (loading || !stats) {
    return (
      <div className='space-y-6 pb-20 animate-fade-in'>
        <div className='page-header'>
          <div>
            <div className='skeleton h-8 w-64 mb-2' />
            <div className='skeleton h-4 w-48' />
          </div>
          <div className='skeleton h-10 w-40 rounded-xl' />
        </div>
        <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4'>
          {[...Array(5)].map((_, i) => (
            <div key={i} className='skeleton h-36 rounded-2xl' style={{ animationDelay: `${i * 0.08}s` }} />
          ))}
        </div>
        <div className='grid grid-cols-1 lg:grid-cols-3 gap-6'>
          <div className='skeleton h-80 rounded-2xl lg:col-span-2' />
          <div className='skeleton h-80 rounded-2xl' />
        </div>
      </div>
    );
  }

  const currentMonthStr = new Date().toISOString().substring(0, 7);
  const currentMeta = stats.metas.slice().reverse().find((m: Meta) => m.mes === currentMonthStr) || { cantidadObjetivo: 0 };
  const objetivoMensual = currentMeta.cantidadObjetivo;
  const progresoActual = stats.produccion.sembradas;

  const metaData = [
    { name: 'Sem 1', sembradas: Math.floor(progresoActual * 0.2), meta: Math.floor(objetivoMensual * 0.25) },
    { name: 'Sem 2', sembradas: Math.floor(progresoActual * 0.5), meta: Math.floor(objetivoMensual * 0.50) },
    { name: 'Sem 3', sembradas: Math.floor(progresoActual * 0.8), meta: Math.floor(objetivoMensual * 0.75) },
    { name: 'Sem 4', sembradas: progresoActual, meta: objetivoMensual },
  ];

  const metaPorcentaje = objetivoMensual > 0 ? ((progresoActual / objetivoMensual) * 100).toFixed(1) : "0";

  const alertBorderColor = (type: string) => {
    if (type === 'warning') return 'border-l-amber-400 bg-amber-50/50';
    if (type === 'danger') return 'border-l-red-400 bg-red-50/50';
    return 'border-l-blue-400 bg-blue-50/50';
  };

  return (
    <div className="space-y-6 pb-20 animate-fade-in">
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-header-title">
            <span className="icon-badge icon-badge-primary"><Target className="w-5 h-5" /></span>
            Dashboard Invernaderos
          </h1>
          <p className="page-header-sub">Resumen en tiempo real de producción, mortalidad y metas.</p>
        </div>
        <button
          onClick={() => setShowMetaModal(true)}
          className="btn-primary"
        >
          <Target className="w-4 h-4" /> Establecer Meta Mes
        </button>
      </div>

      {/* Modal Meta - Premium */}
      {showMetaModal && (
        <div className="modal-overlay">
          <div className="modal-content max-w-md">
            <div className="modal-header">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Target className="w-5 h-5 text-primary" /> Meta Mensual de Producción
              </h2>
              <button
                onClick={() => setShowMetaModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="modal-body">
              <form id="meta-form" onSubmit={handleCreateMeta} className="space-y-4">
                <div>
                  <label className="form-label">Cantidad a Sembrar (Plantas)</label>
                  <input
                    type="number"
                    value={metaObjetivo}
                    onChange={e => setMetaObjetivo(Number(e.target.value))}
                    className="input-field"
                    required
                    min={1}
                  />
                </div>
              </form>
            </div>
            <div className="modal-footer">
              <button
                type="button"
                onClick={() => setShowMetaModal(false)}
                className="px-5 py-2.5 text-slate-600 font-semibold hover:bg-slate-100 rounded-lg transition-colors text-sm"
              >
                Cancelar
              </button>
              <button
                type="submit"
                form="meta-form"
                disabled={isSubmittingMeta}
                className="btn-primary disabled:opacity-50"
              >
                {isSubmittingMeta ? 'Guardando...' : 'Guardar Meta'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {/* Meta Cumplimiento */}
        <div className="stat-card animate-count-up" style={{ animationDelay: '0s' }}>
          <div className="flex justify-between items-start">
            <div>
              <p className="text-slate-500 font-semibold text-xs uppercase tracking-wider">Meta Sembradas (Mes)</p>
              <h2 className="text-3xl font-black text-slate-900 mt-2 leading-none">{metaPorcentaje}<span className="text-lg font-bold text-slate-400 ml-0.5">%</span></h2>
            </div>
            <div className="stat-icon stat-icon-primary">
              <Target className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="flex justify-between text-xs text-slate-500 font-semibold mb-1.5">
              <span>{new Intl.NumberFormat('es-CL').format(progresoActual)}</span>
              <span>/ {new Intl.NumberFormat('es-CL').format(objetivoMensual)}</span>
            </div>
            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-1000"
                style={{
                  width: `${Math.min(100, Number(metaPorcentaje))}%`,
                  background: Number(metaPorcentaje) >= 100 ? 'linear-gradient(90deg,#96be1f,#7da019)' :
                              Number(metaPorcentaje) >= 60  ? 'linear-gradient(90deg,#f59e0b,#d97706)' :
                                                              'linear-gradient(90deg,#ef4444,#dc2626)'
                }}
              />
            </div>
          </div>
        </div>

        {/* Plantas Vivas */}
        <div className="stat-card animate-count-up" style={{ animationDelay: '0.08s' }}>
          <div className="flex justify-between items-start">
            <div>
              <p className="text-slate-500 font-semibold text-xs uppercase tracking-wider">Plantas Vivas</p>
              <h2 className="text-3xl font-black text-slate-900 mt-2 leading-none">
                {new Intl.NumberFormat('es-CL').format(stats.produccion.vivas)}
              </h2>
            </div>
            <div className="stat-icon stat-icon-emerald">
              <Trees className="w-5 h-5" />
            </div>
          </div>
          <p className="text-sm text-emerald-600 mt-4 flex items-center gap-1.5 font-semibold">
            <TrendingUp className="w-3.5 h-3.5" />
            De {new Intl.NumberFormat('es-CL').format(stats.produccion.sembradas)} sembradas
          </p>
        </div>

        {/* Supervivencia */}
        <div className="stat-card animate-count-up" style={{ animationDelay: '0.16s' }}>
          <div className="flex justify-between items-start">
            <div>
              <p className="text-slate-500 font-semibold text-xs uppercase tracking-wider">Supervivencia Global</p>
              <h2 className="text-3xl font-black text-slate-900 mt-2 leading-none">{stats.produccion.supervivencia}<span className="text-lg font-bold text-slate-400 ml-0.5">%</span></h2>
            </div>
            <div className="stat-icon stat-icon-blue">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <p className="text-sm text-blue-600 mt-4 flex items-center gap-1.5 font-semibold">
            Mortalidad: {new Intl.NumberFormat('es-CL').format(stats.produccion.muertas)}
          </p>
        </div>

        {/* Viveros Activos */}
        <div className="stat-card animate-count-up" style={{ animationDelay: '0.24s' }}>
          <div className="flex justify-between items-start">
            <div>
              <p className="text-slate-500 font-semibold text-xs uppercase tracking-wider">Invernaderos Activos</p>
              <h2 className="text-3xl font-black text-slate-900 mt-2 leading-none">{stats.operacion.viveros}</h2>
            </div>
            <div className="stat-icon stat-icon-orange">
              <Factory className="w-5 h-5" />
            </div>
          </div>
          <p className="text-sm text-orange-600 mt-4 flex items-center gap-1.5 font-semibold">
            {stats.operacion.mesonesOcupados} módulos habilitados
          </p>
        </div>

        {/* Bandejas del Mes */}
        <div className="stat-card animate-count-up" style={{ animationDelay: '0.32s' }}>
          <div className="flex justify-between items-start">
            <div>
              <p className="text-slate-500 font-semibold text-xs uppercase tracking-wider">Bandejas del Mes</p>
              <h2 className="text-3xl font-black text-slate-900 mt-2 leading-none">{stats.produccion.bandejasDelMes}</h2>
            </div>
            <div className="stat-icon stat-icon-purple">
              <Boxes className="w-5 h-5" />
            </div>
          </div>
          <p className="text-sm text-purple-600 mt-4 flex items-center gap-1.5 font-semibold">
            Total histórico: {stats.operacion.bandejasActivas}
          </p>
        </div>
      </div>


      {/* Chart + Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-surface border border-border rounded-2xl p-6 lg:col-span-2 shadow-sm">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-bold text-slate-900">Curva de Avance de Meta</h3>
            <span className="text-xs font-bold bg-slate-100 text-slate-600 px-3 py-1 rounded-full uppercase tracking-wider">Acumulado Mensual</span>
          </div>
          <div className="h-[300px] w-full min-w-0 min-h-0">
            <ResponsiveContainer width="99%" height="100%" minWidth={1} minHeight={1}>
              <AreaChart data={metaData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorActual" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#96be1f" stopOpacity={0.5} />
                    <stop offset="95%" stopColor="#96be1f" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorMeta" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#64748b" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#64748b" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(val) => `${val / 1000}k`} />
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '12px', color: '#0f172a', fontWeight: 'bold', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  itemStyle={{ color: '#0f172a' }}
                  labelStyle={{ color: '#64748b', fontWeight: '700', marginBottom: '4px' }}
                  formatter={(value: any, name: any) => [new Intl.NumberFormat('es-CL').format(Number(value) || 0), String(name || '')]}
                />
                <Area type="monotone" dataKey="meta" stroke="#94a3b8" strokeWidth={2} strokeDasharray="5 5" fillOpacity={1} fill="url(#colorMeta)" name="Meta Proyectada" />
                <Area type="monotone" dataKey="sembradas" stroke="#96be1f" strokeWidth={3} fillOpacity={1} fill="url(#colorActual)" name="Sembradas (Real)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right Sidebar */}
        <div className="space-y-6">
          <div className="bg-surface border border-border rounded-2xl p-6 shadow-sm">
            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">Causas de Mortalidad</h3>
            <div className="space-y-4">
              {(stats.mortalidad?.causasPrincipales || []).slice(0, 4).map((causa: any, i: number) => (
                <div key={i}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="font-bold text-slate-700">{causa.causa}</span>
                    <span className="font-black text-slate-900">{new Intl.NumberFormat('es-CL').format(causa.cantidad)}</span>
                  </div>
                  <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-red-400 rounded-full"
                      style={{ width: `${Math.min(100, (causa.cantidad / stats.produccion.muertas) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
              {(!stats.mortalidad?.causasPrincipales || stats.mortalidad.causasPrincipales.length === 0) && (
                <p className="text-sm text-slate-500 italic">No hay registros de mortalidad aún.</p>
              )}
            </div>
          </div>

          <div className="bg-surface border border-border rounded-2xl p-6 shadow-sm">
            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">Bitácora Reciente</h3>
            <div className="space-y-3">
              {(stats.alertas || []).map((alert: any, i: number) => (
                <div key={i} className={`border-l-4 p-3 rounded-r-xl ${alertBorderColor(alert.type)}`}>
                  <p className="text-sm font-bold text-slate-900">{alert.title}</p>
                  <p className="text-xs text-slate-600 leading-relaxed mt-0.5">{alert.desc}</p>
                  <p className="text-[10px] font-medium text-slate-400 uppercase mt-1">{alert.time}</p>
                </div>
              ))}
              {(!stats.alertas || stats.alertas.length === 0) && (
                <p className="text-sm text-slate-500 italic">Sin actividad reciente.</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── Índice de Esbeltez por Lote ───────────────────────────────── */}
      <div className="card animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="stat-icon stat-icon-primary">
              <Ruler className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Índice de Esbeltez por Lote</h3>
              <p className="text-xs text-slate-500 font-medium mt-0.5">IE = Altura (cm) ÷ Diámetro (mm) — basado en última medición de crecimiento</p>
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-3 text-xs font-bold">
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block"></span>Óptimo &lt; 6</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block"></span>Aceptable 6–8</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-red-400 inline-block"></span>Frágil &gt; 8</span>
          </div>
        </div>

        {(!stats.lotesIE || stats.lotesIE.length === 0) ? (
          <div className="empty-state">
            <div className="empty-state-icon"><Ruler className="w-6 h-6" /></div>
            <p className="empty-state-title">Sin datos de crecimiento</p>
            <p className="empty-state-desc">Registra mediciones de altura y diámetro en el módulo de Crecimiento para ver este indicador.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {stats.lotesIE.map((item: any) => {
              const isOptimo    = item.estado === 'optimo';
              const isAceptable = item.estado === 'aceptable';
              const pct = Math.min(100, (item.ie / 12) * 100);
              const barColor = isOptimo ? '#34d399' : isAceptable ? '#fbbf24' : '#f87171';
              return (
                <div
                  key={item.idLote}
                  className="bg-white border border-slate-200/80 rounded-xl p-4 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 group"
                >
                  {/* Lote + Estado */}
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <p className="font-black text-slate-900 text-sm leading-tight">{item.lote}</p>
                      <p className="text-xs text-slate-500 font-medium mt-0.5 truncate max-w-[120px]">{item.especie}</p>
                    </div>
                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-wide ${
                      isOptimo    ? 'bg-emerald-100 text-emerald-700 border border-emerald-200' :
                      isAceptable ? 'bg-amber-100 text-amber-700 border border-amber-200' :
                                    'bg-red-100 text-red-700 border border-red-200'
                    }`}>
                      {isOptimo ? 'Óptimo' : isAceptable ? 'Aceptable' : 'Frágil'}
                    </span>
                  </div>

                  {/* Valor IE grande */}
                  <div className="flex items-end gap-1 mb-3">
                    <span className={`text-3xl font-black leading-none ${
                      isOptimo ? 'text-emerald-600' : isAceptable ? 'text-amber-600' : 'text-red-600'
                    }`}>{item.ie}</span>
                    <span className="text-xs text-slate-400 font-semibold mb-0.5">IE</span>
                  </div>

                  {/* Barra de progreso */}
                  <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden mb-2">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{ width: `${pct}%`, background: barColor }}
                    />
                  </div>

                  {/* Mediciones */}
                  <p className="text-[11px] text-slate-400 font-semibold">
                    {item.mediciones} bandeja{item.mediciones !== 1 ? 's' : ''} medida{item.mediciones !== 1 ? 's' : ''}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
