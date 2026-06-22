import { useState } from 'react';
import { FileText, Download, BarChart2, PieChart, Activity } from 'lucide-react';

export default function Informes() {
  const [generando, setGenerando] = useState(false);

  const informesDisponibles = [
    {
      id: 'inv',
      titulo: 'Inventario General',
      descripcion: 'Stock actual de plantas por vivero, mesón y lote.',
      icono: <BarChart2 className="w-8 h-8 text-primary" />,
    },
    {
      id: 'mort',
      titulo: 'Reporte de Mortalidad',
      descripcion: 'Análisis de causas de bajas y porcentajes de pérdida.',
      icono: <PieChart className="w-8 h-8 text-red-500" />,
    },
    {
      id: 'crec',
      titulo: 'Evolución de Crecimiento',
      descripcion: 'Métricas biométricas históricas (altura y diámetro).',
      icono: <Activity className="w-8 h-8 text-secondary" />,
    }
  ];

  const handleDescargar = (id: string) => {
    setGenerando(true);
    setTimeout(() => {
      setGenerando(false);
      alert(`Generando informe ${id.toUpperCase()}...\n\nEn un entorno real, esto descargaría un archivo Excel o PDF.`);
    }, 1500);
  };

  return (
    <div className="space-y-6">
      <header className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Informes y Reportes</h1>
        <p className="text-slate-500 mt-1">Exportación de datos consolidados para análisis externo.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {informesDisponibles.map(informe => (
          <div key={informe.id} className="bg-surface border border-border p-6 rounded-2xl shadow-sm flex flex-col hover:shadow-md transition-shadow">
            <div className="mb-4">
              {informe.icono}
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-2">{informe.titulo}</h3>
            <p className="text-sm text-slate-500 mb-6 flex-1">
              {informe.descripcion}
            </p>
            <button
              onClick={() => handleDescargar(informe.id)}
              disabled={generando}
              className="w-full flex items-center justify-center gap-2 bg-slate-100 text-slate-700 px-4 py-2 rounded-lg font-medium hover:bg-slate-200 transition-colors disabled:opacity-50"
            >
              {generando ? (
                <span className="animate-pulse">Procesando...</span>
              ) : (
                <>
                  <Download className="w-4 h-4" /> Exportar (Excel)
                </>
              )}
            </button>
          </div>
        ))}
      </div>

      {/* Indicador Estadístico Mock */}
      <div className="mt-12 bg-slate-900 rounded-2xl p-8 text-white flex flex-col md:flex-row items-center justify-between shadow-lg">
        <div className="flex items-center gap-4 mb-6 md:mb-0">
          <div className="bg-primary/20 p-4 rounded-xl">
            <FileText className="w-8 h-8 text-primary" />
          </div>
          <div>
            <h3 className="text-xl font-bold">Consolidado Mensual</h3>
            <p className="text-slate-400 text-sm">Resumen automático a gerencia</p>
          </div>
        </div>
        <button 
          onClick={() => handleDescargar('mensual')}
          className="bg-primary text-white px-6 py-3 rounded-xl font-bold hover:bg-primary/90 transition-colors shadow-sm flex items-center gap-2"
        >
          <Download className="w-5 h-5" /> Descargar PDF
        </button>
      </div>

    </div>
  );
}
