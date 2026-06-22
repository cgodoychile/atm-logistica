import { Package, TrendingUp, AlertTriangle, CheckCircle2, Trees, Droplets, Factory } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useEffect, useState } from 'react';
import { viveroService } from '../lib/api/viveroService';

const crecimientoData = [
  { name: 'Sem 1', altura: 5, meta: 6 },
  { name: 'Sem 2', altura: 8, meta: 9 },
  { name: 'Sem 3', altura: 12, meta: 12 },
  { name: 'Sem 4', altura: 18, meta: 16 },
  { name: 'Sem 5', altura: 25, meta: 22 },
  { name: 'Sem 6', altura: 32, meta: 28 },
  { name: 'Sem 7', altura: 42, meta: 35 },
];

export default function Dashboard() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    viveroService.getDashboardStats().then(data => {
      setStats(data);
      setLoading(false);
    });
  }, []);

  if (loading) {
    return <div className="text-slate-900 animate-pulse">Cargando métricas del vivero...</div>;
  }

  return (
    <div className="space-y-6">
      <header className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Dashboard Viveros</h1>
        <p className="text-slate-500 mt-1">Resumen en tiempo real de producción, mortalidad y operación.</p>
      </header>

      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface border border-border p-5 rounded-2xl flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-slate-500 font-medium text-sm">Plantas Vivas</p>
              <h2 className="text-3xl font-black text-slate-900 mt-1">
                {new Intl.NumberFormat('es-CL').format(stats.produccion.vivas)}
              </h2>
            </div>
            <div className="p-3 bg-primary/20 text-primary rounded-xl">
              <Trees className="w-5 h-5" />
            </div>
          </div>
          <p className="text-sm text-accent mt-4 flex items-center gap-1 font-medium">
            <TrendingUp className="w-4 h-4" /> De {new Intl.NumberFormat('es-CL').format(stats.produccion.sembradas)} sembradas
          </p>
        </div>

        <div className="bg-surface border border-border p-5 rounded-2xl flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-slate-500 font-medium text-sm">Supervivencia</p>
              <h2 className="text-3xl font-black text-slate-900 mt-1">{stats.produccion.supervivencia}%</h2>
            </div>
            <div className="p-3 bg-accent/20 text-accent rounded-xl">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <p className="text-sm text-accent mt-4 flex items-center gap-1 font-medium">
            Dentro del rango óptimo
          </p>
        </div>

        <div className="bg-surface border border-border p-5 rounded-2xl flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-slate-500 font-medium text-sm">Mortalidad</p>
              <h2 className="text-3xl font-black text-slate-900 mt-1">
                {new Intl.NumberFormat('es-CL').format(stats.produccion.muertas)}
              </h2>
            </div>
            <div className="p-3 bg-red-500/20 text-red-400 rounded-xl">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <p className="text-sm text-slate-500 mt-4 flex items-center gap-1 font-medium">
            Principalmente por {stats.mortalidad.causasPrincipales[0].causa}
          </p>
        </div>

        <div className="bg-surface border border-border p-5 rounded-2xl flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-slate-500 font-medium text-sm">Viveros Activos</p>
              <h2 className="text-3xl font-black text-slate-900 mt-1">{stats.operacion.viveros}</h2>
            </div>
            <div className="p-3 bg-secondary/20 text-secondary rounded-xl">
              <Factory className="w-5 h-5" />
            </div>
          </div>
          <p className="text-sm text-slate-500 mt-4 flex items-center gap-1 font-medium">
            {stats.operacion.mesonesOcupados} mesones ocupados
          </p>
        </div>
      </div>

      {/* Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-surface border border-border rounded-2xl p-6 lg:col-span-2">
          <h3 className="text-lg font-bold text-slate-900 mb-4">Curva de Crecimiento Promedio (cm)</h3>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={crecimientoData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorAltura" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#96be1f" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#96be1f" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorMeta" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef8515" stopOpacity={0.5}/>
                    <stop offset="95%" stopColor="#ef8515" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="name" stroke="#64748b" />
                <YAxis stroke="#64748b" />
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '10px', color: '#0f172a' }}
                  itemStyle={{ color: '#0f172a' }}
                />
                <Area type="monotone" dataKey="meta" stroke="#ef8515" fillOpacity={1} fill="url(#colorMeta)" name="Meta" />
                <Area type="monotone" dataKey="altura" stroke="#96be1f" fillOpacity={1} fill="url(#colorAltura)" name="Altura Actual" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-surface border border-border rounded-2xl p-6">
          <h3 className="text-lg font-bold text-slate-900 mb-4">Alertas Recientes</h3>
          <div className="space-y-4">
            {[
              { title: "Brote de Hongo", time: "Hace 2h", type: "danger", desc: "Mesón B, Talca Norte" },
              { title: "Capacidad Mesón Crítica", time: "Hace 4h", type: "warning", desc: "Mesón A-03 al 98%" },
              { title: "Nuevo Lote Sembrado", time: "Hace 1d", type: "info", desc: "Lote LOT000002" },
            ].map((alert, i) => (
              <div key={i} className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-border">
                <div className={`w-2 h-2 mt-1.5 rounded-full ${alert.type === 'warning' ? 'bg-secondary' : alert.type === 'danger' ? 'bg-red-500' : 'bg-blue-500'}`} />
                <div className="flex-1">
                  <p className="text-sm font-medium text-slate-900">{alert.title}</p>
                  <p className="text-xs text-slate-500 mb-1">{alert.desc}</p>
                  <p className="text-[10px] text-slate-500">{alert.time}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
