import { useState, useEffect } from 'react';
import { Leaf, Plus, X, Edit, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { viveroService, type Especie } from '../../lib/api/viveroService';
import InfoButton from '../../components/InfoButton';

export default function Especies() {
  const [especies, setEspecies]       = useState<Especie[]>([]);
  const [loading, setLoading]         = useState(true);
  const [showForm, setShowForm]       = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingId, setEditingId]     = useState<string | null>(null);

  const [nombre, setNombre] = useState('');
  const [sigla, setSigla]   = useState('');
  const [activa, setActiva] = useState(true);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await viveroService.getEspecies();
      setEspecies(data || []);
    } catch (e: any) {
      toast.error('Error al cargar especies: ' + e.message);
    } finally {
      setLoading(false);
    }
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
    let counter  = 1;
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
      toast.error('Error al guardar especie: ' + error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('¿Está seguro de eliminar esta Especie? Podría afectar los lotes existentes.')) return;
    try {
      await viveroService.eliminarEspecie(id);
      loadData();
      toast.success('Eliminada correctamente');
    } catch (error: any) {
      toast.error('Error al eliminar: ' + error.message);
    }
  };

  return (
    <div className="space-y-6 pb-20">
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-header-title">
            <span className="icon-badge icon-badge-primary"><Leaf className="w-5 h-5" /></span>
            Catálogo de Especies
            <InfoButton
              title="Módulo de Especies"
              description={"Este es el catálogo base de botánica de tu sistema.\n\n• Cada especie necesita un nombre y se le asigna automáticamente una Sigla única de 4 letras (ej: EUCA).\n• Esta sigla se usa para generar los códigos de trazabilidad de los Lotes (ej: L1-EUCA-24-S10).\n• Cuidado al borrar especies, podría afectar Lotes históricos."}
            />
          </h1>
          <p className="page-header-sub">Gestión de especies y sus siglas únicas de trazabilidad.</p>
        </div>
        <button onClick={() => openForm()} className="btn-primary">
          <Plus className="w-4 h-4" /> Nueva Especie
        </button>
      </div>

      {/* Modal */}
      {showForm && (
        <div className="modal-overlay">
          <div className="modal-content max-w-lg">
            <div className="modal-header">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <span className="icon-badge icon-badge-primary"><Leaf className="w-4 h-4" /></span>
                {editingId ? 'Editar Especie' : 'Nueva Especie'}
              </h2>
              <button onClick={() => setShowForm(false)} className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form id="form-especie" onSubmit={handleSave} className="modal-body custom-scrollbar">
              <div className="space-y-4">
                <div>
                  <label className="form-label">Nombre Común</label>
                  <input
                    required type="text" value={nombre}
                    onChange={e => setNombre(e.target.value)}
                    className="input-field uppercase font-semibold tracking-wide"
                    placeholder="Ej. EUCALIPTUS"
                  />
                </div>
                <div>
                  <label className="form-label">Sigla (auto-generada)</label>
                  <div className="input-field bg-slate-50 text-slate-500 font-mono font-bold tracking-widest text-lg cursor-default">
                    {editingId ? sigla : (nombre ? generateUniqueSigla(nombre, null) : '—')}
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">La sigla se genera automáticamente a partir del nombre.</p>
                </div>
                <label className="flex items-center gap-3 p-3 bg-slate-50 border border-slate-200 rounded-xl cursor-pointer hover:bg-slate-100 transition-colors">
                  <input
                    type="checkbox" checked={activa}
                    onChange={e => setActiva(e.target.checked)}
                    className="w-4 h-4 text-primary rounded border-slate-300 focus:ring-primary"
                  />
                  <span className="text-sm font-semibold text-slate-700">Especie Activa</span>
                  <span className="text-xs text-slate-400 ml-auto">Solo las activas aparecen en nuevos lotes</span>
                </label>
              </div>
            </form>
            <div className="modal-footer">
              <button type="button" onClick={() => setShowForm(false)} className="px-5 py-2.5 text-slate-600 font-semibold hover:bg-slate-100 rounded-lg transition-colors text-sm">Cancelar</button>
              <button type="submit" form="form-especie" disabled={isSubmitting} className="btn-primary disabled:opacity-50">
                {isSubmitting ? 'Guardando...' : (editingId ? 'Actualizar Especie' : 'Guardar Especie')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Table */}
      {loading ? (
        <div className="table-container">
          <div className="p-4 space-y-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="skeleton h-12 w-full" style={{ animationDelay: `${i * 0.08}s` }} />
            ))}
          </div>
        </div>
      ) : (
        <div className="table-container">
          <div className="table-scroll">
            <table className="table-premium">
              <thead>
                <tr>
                  <th>Nombre Común</th>
                  <th>Sigla</th>
                  <th>Estado</th>
                  <th className="text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {especies.length === 0 ? (
                  <tr>
                    <td colSpan={4}>
                      <div className="empty-state">
                        <div className="empty-state-icon"><Leaf className="w-6 h-6" /></div>
                        <p className="empty-state-title">Sin especies registradas</p>
                        <p className="empty-state-desc">Crea la primera especie para poder registrar lotes de siembra.</p>
                      </div>
                    </td>
                  </tr>
                ) : especies.map(esp => (
                  <tr key={esp.id}>
                    <td>
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                          <Leaf className="w-3.5 h-3.5 text-primary" />
                        </div>
                        <span className="font-bold text-slate-900">{esp.nombre}</span>
                      </div>
                    </td>
                    <td>
                      <span className="badge badge-slate font-mono text-base tracking-widest px-3 py-1">
                        {esp.sigla || '—'}
                      </span>
                    </td>
                    <td>
                      {esp.activa !== false
                        ? <span className="badge badge-green">Activa</span>
                        : <span className="badge badge-red">Inactiva</span>
                      }
                    </td>
                    <td className="text-right">
                      <div className="flex justify-end gap-1">
                        <button onClick={() => openForm(esp)} className="p-1.5 text-slate-400 hover:text-secondary rounded-lg hover:bg-slate-50 transition-colors" title="Editar">
                          <Edit className="w-4 h-4" />
                        </button>
                        <button onClick={() => handleDelete(esp.id)} className="p-1.5 text-slate-400 hover:text-red-500 rounded-lg hover:bg-red-50 transition-colors" title="Eliminar">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
