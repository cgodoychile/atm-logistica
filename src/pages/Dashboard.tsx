import { Package, TrendingUp, AlertTriangle, CheckCircle2 } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const data = [
  { name: 'Lun', plantadas: 1200, planificadas: 1000 },
  { name: 'Mar', plantadas: 2100, planificadas: 2000 },
  { name: 'Mié', plantadas: 3400, planificadas: 3000 },
  { name: 'Jue', plantadas: 4100, planificadas: 4000 },
  { name: 'Vie', plantadas: 5500, planificadas: 5000 },
  { name: 'Sáb', plantadas: 6100, planificadas: 6000 },
  { name: 'Dom', plantadas: 7200, planificadas: 7000 },
];

export default function Dashboard() {
  return (
    <div className="space-y-6">
      <header className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-white">Panel Principal</h1>
        <p className="text-slate-400 mt-1">Resumen en tiempo real de operaciones forestales y logística.</p>
      </header>

      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface border border-border p-5 rounded-2xl flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-slate-400 font-medium text-sm">Disponibilidad Vivero</p>
              <h2 className="text-3xl font-black text-white mt-1">142.5k</h2>
            </div>
            <div className="p-3 bg-primary/20 text-primary rounded-xl">
              <Package className="w-5 h-5" />
            </div>
          </div>
          <p className="text-sm text-accent mt-4 flex items-center gap-1 font-medium">
            <TrendingUp className="w-4 h-4" /> +12% vs mes anterior
          </p>
        </div>

        <div className="bg-surface border border-border p-5 rounded-2xl flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-slate-400 font-medium text-sm">Avance Terreno</p>
              <h2 className="text-3xl font-black text-white mt-1">72.3%</h2>
            </div>
            <div className="p-3 bg-accent/20 text-accent rounded-xl">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <p className="text-sm text-accent mt-4 flex items-center gap-1 font-medium">
            En cronograma
          </p>
        </div>

        <div className="bg-surface border border-border p-5 rounded-2xl flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-slate-400 font-medium text-sm">Índice de Merma</p>
              <h2 className="text-3xl font-black text-white mt-1">4.2%</h2>
            </div>
            <div className="p-3 bg-red-500/20 text-red-400 rounded-xl">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <p className="text-sm text-slate-400 mt-4 flex items-center gap-1 font-medium">
            Ligeramente superior a la meta
          </p>
        </div>

        <div className="bg-surface border border-border p-5 rounded-2xl flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-slate-400 font-medium text-sm">Despachos en Tránsito</p>
              <h2 className="text-3xl font-black text-white mt-1">8</h2>
            </div>
            <div className="p-3 bg-secondary/20 text-secondary rounded-xl">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <p className="text-sm text-slate-400 mt-4 flex items-center gap-1 font-medium">
            Hacia 3 faenas distintas
          </p>
        </div>
      </div>

      {/* Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-surface border border-border rounded-2xl p-6 lg:col-span-2">
          <h3 className="text-lg font-bold text-white mb-4">Curva S de Plantación</h3>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorPlantadas" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2ecc71" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#2ecc71" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorPlan" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#d4af37" stopOpacity={0.5}/>
                    <stop offset="95%" stopColor="#d4af37" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="name" stroke="#64748b" />
                <YAxis stroke="#64748b" />
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', borderRadius: '10px', color: '#fff' }}
                  itemStyle={{ color: '#fff' }}
                />
                <Area type="monotone" dataKey="planificadas" stroke="#d4af37" fillOpacity={1} fill="url(#colorPlan)" />
                <Area type="monotone" dataKey="plantadas" stroke="#2ecc71" fillOpacity={1} fill="url(#colorPlantadas)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-surface border border-border rounded-2xl p-6">
          <h3 className="text-lg font-bold text-white mb-4">Alertas Recientes</h3>
          <div className="space-y-4">
            {[
              { title: "Stock Crítico: Mallas", time: "Hace 2h", type: "warning" },
              { title: "Lote 40B Rechazado", time: "Hace 4h", type: "danger" },
              { title: "Nueva Obra Iniciada", time: "Hace 1d", type: "info" },
            ].map((alert, i) => (
              <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-slate-800/50 border border-border">
                <div className={`w-2 h-2 rounded-full ${alert.type === 'warning' ? 'bg-secondary' : alert.type === 'danger' ? 'bg-red-500' : 'bg-blue-500'}`} />
                <div className="flex-1">
                  <p className="text-sm font-medium text-white">{alert.title}</p>
                  <p className="text-xs text-slate-400">{alert.time}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
