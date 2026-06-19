export default function Obras() {
  return (
    <div className="space-y-6">
      <header className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-white">Gestión de Obras</h1>
        <p className="text-slate-400 mt-1">Control de proyectos de reforestación, asignación de hectáreas y cuadrillas.</p>
      </header>
      <div className="bg-surface border border-border p-12 rounded-2xl flex flex-col items-center justify-center text-center">
        <h2 className="text-xl font-bold text-white mb-2">Módulo en Construcción</h2>
        <p className="text-slate-400">Próximamente: Geolocalización GPS, Bodega Virtual de Obra y control de faenas.</p>
      </div>
    </div>
  );
}
