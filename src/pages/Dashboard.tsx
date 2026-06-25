import { TrendingUp, CheckCircle2, Trees, Factory, Target, Boxes } from "lucide-react";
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
      const currentMonth = new Date().toISOString().substring(0, 7); // YYYY-MM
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
    return <div className="text-slate-900 animate-pulse font-medium">Cargando métricas del invernadero...</div>;
  }

  // Generar datos para el gráfico de metas vs actual (Progreso mensual simulado para visual)
  // En un entorno real, calcularíamos la siembra acumulada del mes
  const currentMonthStr = new Date().toISOString().substring(0, 7);
  const currentMeta = stats.metas.slice().reverse().find((m: Meta) => m.mes === currentMonthStr) || { cantidadObjetivo: 0 };
  const objetivoMensual = currentMeta.cantidadObjetivo;
  const progresoActual = stats.produccion.sembradas;

  // Chart data (simulando 4 semanas)
  const metaData = [
    { name: 'Sem 1', sembradas: Math.floor(progresoActual * 0.2), meta: Math.floor(objetivoMensual * 0.25) },
    { name: 'Sem 2', sembradas: Math.floor(progresoActual * 0.5), meta: Math.floor(objetivoMensual * 0.50) },
    { name: 'Sem 3', sembradas: Math.floor(progresoActual * 0.8), meta: Math.floor(objetivoMensual * 0.75) },
    { name: 'Sem 4', sembradas: progresoActual, meta: objetivoMensual },
  ];

  const metaPorcentaje = objetivoMensual > 0 ? ((progresoActual / objetivoMensual) * 100).toFixed(1) : "0";

  return (
    <div className="space-y-6 pb-20">
      <header className="flex justify-between items-end mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Dashboard Invernaderos</h1>
          <p className="text-slate-500 mt-1">Resumen en tiempo real de producción, mortalidad y metas.</p>
        </div>
        <button 
          onClick={() => setShowMetaModal(true)}
          className="flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-xl text-sm font-bold hover:bg-slate-800 transition-colors"
        >
          <Target className="w-4 h-4" /> Establecer Meta Mes
        </button>
      </header>

      {/* Modal Meta */}
      {showMetaModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl border border-slate-200">
            <h2 className="text-xl font-bold text-slate-900 mb-4">Meta Mensual de Producción</h2>
            <form onSubmit={handleCreateMeta} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Cantidad a Sembrar (Plantas)</label>
                <input 
                  type="number" 
                  value={metaObjetivo}
                  onChange={e => setMetaObjetivo(Number(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl px-4 py-3 font-medium outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                  required 
                />
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button 
                  type="button" 
                  onClick={() => setShowMetaModal(false)}
                  className="px-4 py-2 text-slate-600 font-medium hover:bg-slate-100 rounded-lg"
                >
                  Cancelar
                </button>
                <button 
                  type="submit" 
                  disabled={isSubmittingMeta}
                  className="px-6 py-2 bg-primary text-white font-bold rounded-lg hover:bg-primary/90 disabled:opacity-50"
                >
                  {isSubmittingMeta ? 'Guardando...' : 'Guardar Meta'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {/* Meta Cumplimiento */}
        <div className="bg-surface border border-border p-5 rounded-2xl flex flex-col justify-between shadow-[0_4px_20px_rgba(150,190,31,0.05)]">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-slate-500 font-medium text-sm">Meta Sembradas (Mes)</p>
              <h2 className="text-3xl font-black text-slate-900 mt-1">
                {metaPorcentaje}%
              </h2>
            </div>
            <div className="p-3 bg-primary/20 text-primary rounded-xl">
              <Target className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="flex justify-between text-xs text-slate-500 font-medium mb-1">
              <span>Actual: {new Intl.NumberFormat('es-CL').format(progresoActual)}</span>
              <span>Meta: {new Intl.NumberFormat('es-CL').format(objetivoMensual)}</span>
            </div>
            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
              <div 
                className="h-full bg-primary rounded-full transition-all duration-1000" 
                style={{ width: `${Math.min(100, Number(metaPorcentaje))}%` }}
              />
            </div>
          </div>
        </div>

        {/* Plantas Vivas */}
        <div className="bg-surface border border-border p-5 rounded-2xl flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-slate-500 font-medium text-sm">Plantas Vivas</p>
              <h2 className="text-3xl font-black text-slate-900 mt-1">
                {new Intl.NumberFormat('es-CL').format(stats.produccion.vivas)}
              </h2>
            </div>
            <div className="p-3 bg-emerald-500/10 text-emerald-600 rounded-xl">
              <Trees className="w-5 h-5" />
            </div>
          </div>
          <p className="text-sm text-emerald-600 mt-4 flex items-center gap-1 font-medium">
            <TrendingUp className="w-4 h-4" /> De {new Intl.NumberFormat('es-CL').format(stats.produccion.sembradas)} sembradas
          </p>
        </div>

        {/* Supervivencia */}
        <div className="bg-surface border border-border p-5 rounded-2xl flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-slate-500 font-medium text-sm">Supervivencia Global</p>
              <h2 className="text-3xl font-black text-slate-900 mt-1">{stats.produccion.supervivencia}%</h2>
            </div>
            <div className="p-3 bg-blue-500/10 text-blue-600 rounded-xl">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <p className="text-sm text-blue-600 mt-4 flex items-center gap-1 font-medium">
            Mortalidad total: {new Intl.NumberFormat('es-CL').format(stats.produccion.muertas)}
          </p>
        </div>

        {/* Viveros Activos */}
        <div className="bg-surface border border-border p-5 rounded-2xl flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-slate-500 font-medium text-sm">Invernaderos Activos</p>
              <h2 className="text-3xl font-black text-slate-900 mt-1">{stats.operacion.viveros}</h2>
            </div>
            <div className="p-3 bg-orange-500/10 text-orange-600 rounded-xl">
              <Factory className="w-5 h-5" />
            </div>
          </div>
          <p className="text-sm text-orange-600 mt-4 flex items-center gap-1 font-medium">
            {stats.operacion.mesonesOcupados} módulos habilitados
          </p>
        </div>

        {/* Bandejas Creadas (Mes) */}
        <div className="bg-surface border border-border p-5 rounded-2xl flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-slate-500 font-medium text-sm">Bandejas del Mes</p>
              <h2 className="text-3xl font-black text-slate-900 mt-1">{stats.produccion.bandejasDelMes}</h2>
            </div>
            <div className="p-3 bg-purple-500/10 text-purple-600 rounded-xl">
              <Boxes className="w-5 h-5" />
            </div>
          </div>
          <p className="text-sm text-purple-600 mt-4 flex items-center gap-1 font-medium">
            Total histórico: {stats.operacion.bandejasActivas}
          </p>
        </div>
      </div>

      {/* Chart */}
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
                    <stop offset="5%" stopColor="#96be1f" stopOpacity={0.5}/>
                    <stop offset="95%" stopColor="#96be1f" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorMeta" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#64748b" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#64748b" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(val) => `${val / 1000}k`} />
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '12px', color: '#0f172a', fontWeight: 'bold', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  itemStyle={{ color: '#0f172a' }}
                />
                <Area type="monotone" dataKey="meta" stroke="#94a3b8" strokeWidth={2} strokeDasharray="5 5" fillOpacity={1} fill="url(#colorMeta)" name="Meta Proyectada" />
                <Area type="monotone" dataKey="sembradas" stroke="#96be1f" strokeWidth={3} fillOpacity={1} fill="url(#colorActual)" name="Sembradas (Real)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right Sidebar - Alertas y Mortalidad */}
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
            <div className="space-y-4">
              {(stats.alertas || []).map((alert: any, i: number) => (
                <div key={i} className="flex items-start gap-3 relative">
                  <div className="absolute top-2 left-1.5 w-0.5 h-full bg-slate-100 -z-10" />
                  <div className={`w-3 h-3 mt-1 rounded-full ring-4 ring-white ${alert.type === 'warning' ? 'bg-orange-400' : alert.type === 'danger' ? 'bg-red-500' : 'bg-blue-500'}`} />
                  <div className="flex-1 bg-slate-50 border border-slate-100 p-3 rounded-xl">
                    <p className="text-sm font-bold text-slate-900">{alert.title}</p>
                    <p className="text-xs text-slate-600 mb-1 leading-relaxed">{alert.desc}</p>
                    <p className="text-[10px] font-medium text-slate-400 uppercase">{alert.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
