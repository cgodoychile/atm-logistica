export default function Inventario() {
  return (
    <div className="space-y-6">
      <header className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-white">Inventario y Logística</h1>
        <p className="text-slate-400 mt-1">Control de SKUs compuestos, despachos y recepción mediante lectura QR.</p>
      </header>
      <div className="bg-surface border border-border p-12 rounded-2xl flex flex-col items-center justify-center text-center">
        <h2 className="text-xl font-bold text-white mb-2">Módulo en Construcción</h2>
        <p className="text-slate-400">Próximamente: Integración de cámara para escanear QR a pie de camión.</p>
      </div>
    </div>
  );
}
