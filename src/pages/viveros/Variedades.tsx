import { useState, useEffect } from 'react';
import { Leaf, Plus, CheckCircle, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { viveroService, type Variedad } from '../../lib/api/viveroService';

export default function Variedades() {
  const [variedades, setVariedades] = useState<Variedad[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Form state
  const [nombre, setNombre] = useState('');
  const [especie, setEspecie] = useState('Nativo');
  const [activa, setActiva] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    const data = await viveroService.getVariedades();
    setVariedades(data);
    setLoading(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await viveroService.crearVariedad({ nombre, especie, activa });
      toast.success('Variedad guardada correctamente');
      setShowForm(false);
      setNombre('');
      setEspecie('Nativo');
      setActiva(true);
      loadData();
    } catch (error: any) {
      toast.error('Error al guardar variedad');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Catálogo de Variedades</h1>
          <p className="text-slate-500 mt-1">Gestión de especies y genéticas en el vivero.</p>
        </div>
        <button 
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg font-medium hover:bg-primary/90 transition-colors shadow-sm"
        >
          <Plus className="w-5 h-5" /> Nueva Variedad
        </button>
      </header>

      {showForm && (
        <div className="bg-surface border border-border p-6 rounded-2xl mb-6 shadow-sm">
          <h2 className="text-xl font-bold text-slate-900 mb-4">Registrar Nueva Variedad</h2>
          <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">Nombre Común</label>
              <input 
                required
                type="text" 
                value={nombre}
                onChange={e => setNombre(e.target.value)}
                className="w-full bg-slate-50 border border-border rounded-lg px-4 py-2 text-slate-900 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                placeholder="Ej. Quillay, Peumo..."
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">Tipo de Especie</label>
              <select 
                value={especie}
                onChange={e => setEspecie(e.target.value)}
                className="w-full bg-slate-50 border border-border rounded-lg px-4 py-2 text-slate-900 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              >
                <option value="Nativo">Nativo</option>
                <option value="Exótico">Exótico</option>
                <option value="Frutal">Frutal</option>
                <option value="Ornamental">Ornamental</option>
              </select>
            </div>
            <div className="flex items-center mt-6">
              <label className="flex items-center gap-2 cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={activa}
                  onChange={e => setActiva(e.target.checked)}
                  className="w-5 h-5 text-primary rounded border-slate-300 focus:ring-primary"
                />
                <span className="text-sm font-medium text-slate-600">Variedad Activa</span>
              </label>
            </div>
            <div className="md:col-span-3 flex justify-end gap-2 mt-2">
              <button 
                type="button" 
                onClick={() => setShowForm(false)}
                className="px-4 py-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
              >
                Cancelar
              </button>
              <button 
                type="submit" 
                disabled={isSubmitting}
                className="disabled:opacity-50 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors shadow-sm"
              >
                {isSubmitting ? 'Guardando...' : 'Guardar Variedad'}
              </button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div className="text-slate-900 animate-pulse">Cargando variedades...</div>
      ) : (
        <div className="bg-surface border border-border rounded-2xl overflow-hidden shadow-sm">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50 text-slate-500 uppercase font-medium text-xs border-b border-border">
              <tr>
                <th className="px-6 py-4">ID</th>
                <th className="px-6 py-4">Nombre Común</th>
                <th className="px-6 py-4">Especie</th>
                <th className="px-6 py-4">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {variedades.map(variedad => (
                <tr key={variedad.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4 font-mono text-slate-500 text-xs">{variedad.id}</td>
                  <td className="px-6 py-4 font-bold text-slate-900">
                    <div className="flex items-center gap-2">
                      <Leaf className={`w-4 h-4 ${variedad.especie === 'Nativo' ? 'text-primary' : 'text-secondary'}`} />
                      {variedad.nombre}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="bg-slate-100 text-slate-600 px-2 py-1 rounded-md text-xs font-medium border border-slate-200">
                      {variedad.especie}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    {variedad.activa ? (
                      <span className="flex items-center gap-1 text-primary text-xs font-bold">
                        <CheckCircle className="w-4 h-4" /> Activa
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-slate-400 text-xs font-bold">
                        <XCircle className="w-4 h-4" /> Inactiva
                      </span>
                    )}
                  </td>
                </tr>
              ))}
              {variedades.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-6 py-8 text-center text-slate-500">
                    No hay variedades registradas.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
