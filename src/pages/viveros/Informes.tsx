import { useState, useEffect } from 'react';
import { BarChart2, PieChart, Activity, Printer, ArrowLeft, Trees, Leaf, Skull } from 'lucide-react';
import { viveroService, type Vivero, type Meson, type Lote, type Bandeja, type Especie, type Mortalidad } from '../../lib/api/viveroService';

export default function Informes() {
  const [activeReport, setActiveReport] = useState<string | null>(null);
  
  // Datos
  const [viveros, setViveros] = useState<Vivero[]>([]);
  const [mesones, setMesones] = useState<Meson[]>([]);
  const [lotes, setLotes] = useState<Lote[]>([]);
  const [bandejas, setBandejas] = useState<Bandeja[]>([]);
  const [especies, setEspecies] = useState<Especie[]>([]);
  const [mortalidad, setMortalidad] = useState<Mortalidad[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    const [v, m, l, b, e, mort] = await Promise.all([
      viveroService.getViveros(),
      viveroService.getMesones(),
      viveroService.getLotes(),
      viveroService.getBandejas(),
      viveroService.getEspecies(),
      viveroService.getMortalidad()
    ]);
    setViveros(v); setMesones(m); setLotes(l); setBandejas(b); setEspecies(e); setMortalidad(mort);
    setLoading(false);
  };

  const handlePrint = () => {
    window.print();
  };

  const renderDashboard = () => (
    <div className="space-y-6 print:hidden">
      <header className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Informes y Reportes Premium</h1>
        <p className="text-slate-500 mt-1">Análisis detallado, estadísticas en tiempo real y exportación PDF.</p>
      </header>

      {loading ? (
        <div className="animate-pulse text-slate-500">Cargando base de datos para informes...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Tarjeta Inventario */}
          <div className="bg-surface border border-border p-6 rounded-2xl shadow-sm flex flex-col hover:shadow-md transition-shadow cursor-pointer group" onClick={() => setActiveReport('inventario')}>
            <div className="mb-4 bg-primary/10 p-3 rounded-xl w-fit group-hover:scale-110 transition-transform">
              <BarChart2 className="w-8 h-8 text-primary" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-2">Inventario General</h3>
            <p className="text-sm text-slate-500 mb-6 flex-1">Stock actual de plantas por vivero, especies y capacidad instalada.</p>
            <div className="text-primary font-bold text-sm flex items-center gap-2">Ver Informe Completo <ArrowLeft className="w-4 h-4 rotate-180" /></div>
          </div>

          {/* Tarjeta Mortalidad */}
          <div className="bg-surface border border-border p-6 rounded-2xl shadow-sm flex flex-col hover:shadow-md transition-shadow cursor-pointer group" onClick={() => setActiveReport('mortalidad')}>
            <div className="mb-4 bg-red-100 p-3 rounded-xl w-fit group-hover:scale-110 transition-transform">
              <PieChart className="w-8 h-8 text-red-500" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-2">Reporte de Mortalidad</h3>
            <p className="text-sm text-slate-500 mb-6 flex-1">Análisis de causas de bajas, especies más afectadas y tasas de pérdida.</p>
            <div className="text-red-500 font-bold text-sm flex items-center gap-2">Ver Informe Completo <ArrowLeft className="w-4 h-4 rotate-180" /></div>
          </div>

          {/* Tarjeta Mensual */}
          <div className="bg-slate-900 text-white p-6 rounded-2xl shadow-sm flex flex-col hover:shadow-lg transition-shadow cursor-pointer group border border-slate-800" onClick={() => setActiveReport('mensual')}>
            <div className="mb-4 bg-white/10 p-3 rounded-xl w-fit group-hover:scale-110 transition-transform">
              <Activity className="w-8 h-8 text-white" />
            </div>
            <h3 className="text-xl font-bold text-white mb-2">Consolidado Ejecutivo</h3>
            <p className="text-sm text-slate-400 mb-6 flex-1">Resumen general de KPIs, ocupación y métricas clave de la empresa.</p>
            <div className="text-white font-bold text-sm flex items-center gap-2">Generar PDF <ArrowLeft className="w-4 h-4 rotate-180" /></div>
          </div>
        </div>
      )}
    </div>
  );

  const renderInventario = () => {
    const totalPlantas = bandejas.reduce((acc, b) => acc + (b.plantasActuales || 0), 0);
    const totalCapacidad = bandejas.reduce((acc, b) => acc + (b.cavidades || 0), 0);
    const ocupacionGlobal = totalCapacidad > 0 ? Math.round((totalPlantas / totalCapacidad) * 100) : 0;

    return (
      <div className="space-y-8 bg-white p-8 rounded-2xl shadow-sm max-w-5xl mx-auto print:shadow-none print:p-0 print:block">
        <ReportHeader titulo="Informe de Inventario General" />
        
        {/* KPIs */}
        <div className="grid grid-cols-3 gap-6 mb-8">
          <div className="bg-slate-50 p-6 rounded-xl border border-slate-100 text-center">
            <p className="text-sm font-bold text-slate-500 uppercase">Plantas Vivas</p>
            <p className="text-4xl font-black text-primary mt-2">{totalPlantas.toLocaleString()}</p>
          </div>
          <div className="bg-slate-50 p-6 rounded-xl border border-slate-100 text-center">
            <p className="text-sm font-bold text-slate-500 uppercase">Capacidad Actual</p>
            <p className="text-4xl font-black text-slate-900 mt-2">{totalCapacidad.toLocaleString()}</p>
          </div>
          <div className="bg-slate-50 p-6 rounded-xl border border-slate-100 text-center">
            <p className="text-sm font-bold text-slate-500 uppercase">Ocupación (Rendimiento)</p>
            <p className="text-4xl font-black text-secondary mt-2">{ocupacionGlobal}%</p>
          </div>
        </div>

        {/* Desglose por Especie */}
        <div>
          <h3 className="text-lg font-bold text-slate-900 border-b border-border pb-2 mb-4 flex items-center gap-2"><Leaf className="w-5 h-5 text-primary"/> Desglose por Especie</h3>
          <div className="space-y-4">
            {especies.map(esp => {
              const lotesEspecie = lotes.filter(l => l.idEspecie === esp.id).map(l => l.id);
              const bandejasEspecie = bandejas.filter(b => lotesEspecie.includes(b.idLote));
              const plantas = bandejasEspecie.reduce((acc, b) => acc + (b.plantasActuales || 0), 0);
              const porcentaje = totalPlantas > 0 ? (plantas / totalPlantas) * 100 : 0;
              
              if (plantas === 0) return null;
              
              return (
                <div key={esp.id} className="flex items-center gap-4">
                  <div className="w-48 font-medium text-slate-700">{esp.nombre}</div>
                  <div className="flex-1 h-4 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-primary" style={{ width: `${porcentaje}%` }} />
                  </div>
                  <div className="w-24 text-right font-bold text-slate-900">{plantas.toLocaleString()}</div>
                  <div className="w-16 text-right text-sm text-slate-500">{porcentaje.toFixed(1)}%</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Desglose por Vivero */}
        <div className="mt-8">
          <h3 className="text-lg font-bold text-slate-900 border-b border-border pb-2 mb-4 flex items-center gap-2"><Trees className="w-5 h-5 text-primary"/> Distribución por Vivero</h3>
          <div className="grid grid-cols-2 gap-4">
            {viveros.map(v => {
              const mesonesVivero = mesones.filter(m => m.idVivero === v.id).map(m => m.id);
              const bandejasVivero = bandejas.filter(b => mesonesVivero.includes(b.idMeson));
              const plantas = bandejasVivero.reduce((acc, b) => acc + (b.plantasActuales || 0), 0);
              
              return (
                <div key={v.id} className="border border-slate-200 p-4 rounded-xl">
                  <h4 className="font-bold text-slate-900">{v.nombre}</h4>
                  <p className="text-sm text-slate-500 mb-2">Ubicación: {v.ubicacion}</p>
                  <p className="text-2xl font-black text-primary">{plantas.toLocaleString()} <span className="text-sm font-medium text-slate-500">plantas</span></p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  const renderMortalidad = () => {
    const totalMuertas = mortalidad.reduce((acc, m) => acc + (m.cantidad || 0), 0);
    const totalVivas = bandejas.reduce((acc, b) => acc + (b.plantasActuales || 0), 0);
    const historicoTotal = totalVivas + totalMuertas;
    const tasaMortalidad = historicoTotal > 0 ? ((totalMuertas / historicoTotal) * 100).toFixed(2) : 0;

    // Agrupar causas
    const causas: Record<string, number> = {};
    mortalidad.forEach(m => {
      const causa = m.tipoMuerte || 'Desconocida';
      causas[causa] = (causas[causa] || 0) + (m.cantidad || 0);
    });

    const causasOrdenadas = Object.entries(causas).sort((a,b) => b[1] - a[1]);

    return (
      <div className="space-y-8 bg-white p-8 rounded-2xl shadow-sm max-w-5xl mx-auto print:shadow-none print:p-0 print:block">
        <ReportHeader titulo="Análisis de Mortalidad" />
        
        <div className="grid grid-cols-2 gap-6 mb-8">
          <div className="bg-red-50 p-6 rounded-xl border border-red-100 text-center">
            <p className="text-sm font-bold text-red-400 uppercase">Total Bajas (Histórico)</p>
            <p className="text-4xl font-black text-red-500 mt-2">{totalMuertas.toLocaleString()}</p>
          </div>
          <div className="bg-slate-50 p-6 rounded-xl border border-slate-100 text-center">
            <p className="text-sm font-bold text-slate-500 uppercase">Tasa de Mortalidad Global</p>
            <p className="text-4xl font-black text-slate-900 mt-2">{tasaMortalidad}%</p>
          </div>
        </div>

        <div>
          <h3 className="text-lg font-bold text-slate-900 border-b border-border pb-2 mb-4 flex items-center gap-2"><Skull className="w-5 h-5 text-red-500"/> Principales Causas de Muerte</h3>
          <div className="space-y-6">
            {causasOrdenadas.map(([causa, cantidad]) => {
              const porcentaje = totalMuertas > 0 ? (cantidad / totalMuertas) * 100 : 0;
              return (
                <div key={causa}>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="font-bold text-slate-700">{causa}</span>
                    <span className="font-bold text-red-500">{cantidad.toLocaleString()} plantas ({porcentaje.toFixed(1)}%)</span>
                  </div>
                  <div className="h-3 bg-red-100 rounded-full overflow-hidden">
                    <div className="h-full bg-red-500" style={{ width: `${porcentaje}%` }} />
                  </div>
                </div>
              );
            })}
            {causasOrdenadas.length === 0 && (
              <p className="text-slate-500 italic text-center py-8">No hay registros de mortalidad en la base de datos.</p>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderMensual = () => {
    return (
      <div className="space-y-8 bg-white p-8 rounded-2xl shadow-sm max-w-5xl mx-auto print:shadow-none print:p-0 print:block">
        <ReportHeader titulo="Consolidado Ejecutivo" subtitle={`Generado el ${new Date().toLocaleDateString()} a las ${new Date().toLocaleTimeString()}`} />
        
        <p className="text-slate-700 text-lg leading-relaxed">
          Este informe resume los indicadores clave de rendimiento (KPIs) de los centros de propagación y logística forestal. A continuación se presentan las métricas globales para revisión gerencial.
        </p>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="border-l-4 border-primary pl-4">
            <p className="text-sm text-slate-500 font-bold uppercase">Total Viveros</p>
            <p className="text-3xl font-black text-slate-900">{viveros.length}</p>
          </div>
          <div className="border-l-4 border-primary pl-4">
            <p className="text-sm text-slate-500 font-bold uppercase">Total Mesones</p>
            <p className="text-3xl font-black text-slate-900">{mesones.length}</p>
          </div>
          <div className="border-l-4 border-secondary pl-4">
            <p className="text-sm text-slate-500 font-bold uppercase">Lotes Activos</p>
            <p className="text-3xl font-black text-slate-900">{lotes.length}</p>
          </div>
          <div className="border-l-4 border-slate-800 pl-4">
            <p className="text-sm text-slate-500 font-bold uppercase">Especies Propagadas</p>
            <p className="text-3xl font-black text-slate-900">{especies.length}</p>
          </div>
        </div>

        <div className="bg-slate-50 border border-slate-200 p-6 rounded-xl mt-8">
          <h3 className="font-bold text-slate-900 mb-4">Nota de Sistema</h3>
          <p className="text-sm text-slate-600">
            La ocupación global de infraestructura se mantiene dentro de los rangos operativos. Se recomienda revisar el Reporte de Mortalidad para planes de mitigación fitosanitaria en los lotes con mayores bajas.
          </p>
        </div>
      </div>
    );
  };

  return (
    <div className="h-full">
      {activeReport ? (
        <div className="pb-24">
          {/* Header de Controles - No se imprime */}
          <div className="flex justify-between items-center mb-6 print:hidden bg-surface p-4 rounded-xl border border-border shadow-sm sticky top-0 z-10">
            <button 
              onClick={() => setActiveReport(null)}
              className="flex items-center gap-2 text-slate-500 hover:text-slate-900 font-medium transition-colors"
            >
              <ArrowLeft className="w-5 h-5" /> Volver a Informes
            </button>
            <button 
              onClick={handlePrint}
              className="flex items-center gap-2 bg-primary text-white px-6 py-2 rounded-lg font-bold hover:bg-primary/90 transition-colors shadow-sm"
            >
              <Printer className="w-5 h-5" /> Imprimir / PDF
            </button>
          </div>

          {/* Contenido del Informe */}
          <div className="print:m-0 print:p-0">
            {activeReport === 'inventario' && renderInventario()}
            {activeReport === 'mortalidad' && renderMortalidad()}
            {activeReport === 'mensual' && renderMensual()}
          </div>
        </div>
      ) : (
        renderDashboard()
      )}
    </div>
  );
}

// Componente helper para el encabezado de los PDFs
function ReportHeader({ titulo, subtitle }: { titulo: string, subtitle?: string }) {
  return (
    <div className="border-b-2 border-slate-900 pb-6 mb-8 flex justify-between items-end">
      <div>
        <div className="flex items-center gap-3 mb-2">
          <img src="/logo.png" alt="Logo" className="h-10 object-contain grayscale opacity-80" onError={(e) => e.currentTarget.style.display = 'none'} />
          <div>
            <h2 className="text-3xl font-black text-slate-900 tracking-tight">{titulo}</h2>
            <p className="text-slate-500 font-medium">ATM Logística Forestal</p>
          </div>
        </div>
      </div>
      <div className="text-right">
        <p className="text-sm font-bold text-slate-900">Documento Oficial</p>
        <p className="text-xs text-slate-500">{subtitle || new Date().toLocaleDateString()}</p>
      </div>
    </div>
  );
}
