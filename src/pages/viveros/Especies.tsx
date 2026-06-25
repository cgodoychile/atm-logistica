import { useState, useEffect } from 'react';
import { Leaf, Plus, CheckCircle, XCircle, Edit, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { viveroService, type Especie } from '../../lib/api/viveroService';
import InfoButton from '../../components/InfoButton';

export default function Especies() {
  const [especies, setEspecies] = useState<Especie[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  // Form state
  const [nombre, setNombre] = useState('');
  const [sigla, setSigla] = useState('');
  const [activa, setActiva] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    const data = await viveroService.getEspecies();
    setEspecies(data || []);
    setLoading(false);
  };

  const openForm = (especie?: Especie) => {
    if (especie) {
      setEditingId(especie.id);
      setNombre(especie.nombre);
      setSigla(especie.sigla || '');
      setActiva(especie.activa !== false);
    } else {
      setEditingId(null);
      setNombre('');
      setSigla('');
      setActiva(true);
    }
    setShowForm(true);
  };

  const generateUniqueSigla = (baseNombre: string, currentId: string | null) => {
    let base = baseNombre.replace(/[^a-zA-Z]/g, '').substring(0, 4).toUpperCase();
    if (base.length === 0) base = 'ESPE';
    let newSigla = base;
    let counter = 1;
    
    while (especies.some(e => e.sigla === newSigla && e.id !== currentId)) {
      newSigla = `${base.substring(0, 3)}${counter}`;
      counter++;
    }
    return newSigla;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    const finalSigla = generateUniqueSigla(nombre, editingId);

    try {
      if (editingId) {
        await viveroService.actualizarEspecie(editingId, { nombre, sigla: finalSigla, activa });
        toast.success('Especie actualizada correctamente');
      } else {
        await viveroService.crearEspecie({ nombre, sigla: finalSigla, activa });
        toast.success('Especie creada correctamente');
      }
      setShowForm(false);
      loadData();
    } catch (error: any) {
      toast.error('Error al guardar especie');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm("¿Está seguro de eliminar esta Especie? Podría afectar los lotes existentes.")) {
      try {
        await viveroService.eliminarEspecie(id);
        loadData();
        toast.success('Eliminada correctamente');
      } catch (error: any) {
        toast.error('Error al eliminar');
      }
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            Catálogo de Especies
            <InfoButton 
              title="Módulo de Especies" 
              description="Este es el catálogo base de botánica de tu sistema.\n\n• Cada especie necesita un nombre y se le asigna automáticamente una Sigla única de 4 letras (ej: EUCA).\n• Esta sigla se usa para generar los códigos de trazabilidad de los Lotes (ej: L1-EUCA-24-S10).\n• Cuidado al borrar especies, podría afectar Lotes históricos." 
            />
          </h1>
          <p className="text-slate-500 mt-1">Gestión de especies (e.g. Eucaliptus) y sus siglas únicas.</p>
        </div>
        <button 
          onClick={() => openForm()}
          className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg font-medium hover:bg-primary/90 transition-colors shadow-sm"
        >
          <Plus className="w-5 h-5" /> Nueva Especie
        </button>
      </header>

      {/* Modal Form */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-3xl p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto custom-scrollbar">
            <h2 className="text-2xl font-bold text-slate-900 mb-6">{editingId ? 'Editar Especie' : 'Registrar Nueva Especie'}</h2>
          <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">Nombre Común</label>
              <input 
                required
                type="text" 
                value={nombre}
                onChange={e => setNombre(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-slate-900 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary uppercase"
                placeholder="Ej. EUCALIPTUS"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">Sigla</label>
              <div className="w-full bg-slate-100 border border-slate-200 rounded-lg px-4 py-3 text-slate-500 uppercase font-mono">
                {editingId ? sigla : (nombre ? generateUniqueSigla(nombre, null) : 'AUTO')}
              </div>
            </div>
            <div className="flex items-center mt-6">
              <label className="flex items-center gap-2 cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={activa}
                  onChange={e => setActiva(e.target.checked)}
                  className="w-5 h-5 text-primary rounded border-slate-300 focus:ring-primary"
                />
                <span className="text-sm font-medium text-slate-600">Especie Activa</span>
              </label>
            </div>
            <div className="md:col-span-3 flex justify-end gap-3 mt-4 pt-4 border-t border-slate-100">
              <button 
                type="button" 
                onClick={() => setShowForm(false)}
                className="px-6 py-2.5 rounded-lg text-slate-600 font-medium hover:bg-slate-100 transition-colors"
              >
                Cancelar
              </button>
              <button 
                type="submit" 
                disabled={isSubmitting}
                className="px-6 py-2.5 bg-primary text-white font-bold rounded-lg hover:bg-primary/90 transition-colors shadow-sm disabled:opacity-50"
              >
                {isSubmitting ? 'Guardando...' : (editingId ? 'Actualizar Especie' : 'Guardar Especie')}
              </button>
            </div>
          </form>
          </div>
        </div>
      )}

      {loading ? (
        <div className="text-slate-900 animate-pulse">Cargando especies...</div>
      ) : (
        <div className="bg-surface border border-border rounded-2xl overflow-hidden shadow-sm">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50 text-slate-500 uppercase font-medium text-xs border-b border-border">
              <tr>
                <th className="px-6 py-4">ID</th>
                <th className="px-6 py-4">Nombre Común</th>
                <th className="px-6 py-4">Sigla</th>
                <th className="px-6 py-4">Estado</th>
                <th className="px-6 py-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {especies.map(esp => (
                <tr key={esp.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4 font-mono text-slate-500 text-xs">{esp.id}</td>
                  <td className="px-6 py-4 font-bold text-slate-900">
                    <div className="flex items-center gap-2">
                      <Leaf className="w-4 h-4 text-primary" />
                      {esp.nombre}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="bg-slate-100 text-slate-600 px-2 py-1 rounded-md text-xs font-mono font-medium border border-slate-200">
                      {esp.sigla || '-'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    {esp.activa !== false ? (
                      <span className="flex items-center gap-1 text-primary text-xs font-bold">
                        <CheckCircle className="w-4 h-4" /> Activa
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-slate-400 text-xs font-bold">
                        <XCircle className="w-4 h-4" /> Inactiva
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex justify-end gap-2">
                      <button onClick={() => openForm(esp)} className="text-slate-400 hover:text-secondary" title="Editar">
                        <Edit className="w-4 h-4" />
                      </button>
                      <button onClick={() => handleDelete(esp.id)} className="text-slate-400 hover:text-red-500" title="Eliminar">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {especies.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-slate-500">
                    No hay especies registradas.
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
