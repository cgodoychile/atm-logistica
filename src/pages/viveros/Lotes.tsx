import { useState, useEffect } from 'react';
import { Plus, Boxes, Leaf, Calendar, Edit, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { viveroService, type Lote, type Variedad } from '../../lib/api/viveroService';

export default function Lotes() {
  const [lotes, setLotes] = useState<Lote[]>([]);
  const [variedades, setVariedades] = useState<Variedad[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  // Form state
  const [fechaSiembra, setFechaSiembra] = useState(new Date().toISOString().split('T')[0]);
  const [idVariedad, setIdVariedad] = useState('');
  const [cantidadInicial, setCantidadInicial] = useState<number>(0);
  const [observaciones, setObservaciones] = useState('');
  
  // New Variedad inline
  const [isNewVariedad, setIsNewVariedad] = useState(false);
  const [nuevaVariedadNombre, setNuevaVariedadNombre] = useState('');
  const [nuevaVariedadEspecie, setNuevaVariedadEspecie] = useState('Nativo');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    const [lotesData, varData] = await Promise.all([
      viveroService.getLotes(),
      viveroService.getVariedades()
    ]);
    setLotes(lotesData);
    setVariedades(varData);
    setLoading(false);
  };

  const openForm = (lote?: Lote) => {
    if (lote) {
      setEditingId(lote.id);
      setFechaSiembra(lote.fechaSiembra);
      setIdVariedad(lote.idVariedad);
      setCantidadInicial(lote.cantidadInicial);
      setObservaciones(lote.observaciones || '');
    } else {
      setEditingId(null);
      setFechaSiembra(new Date().toISOString().split('T')[0]);
      setIdVariedad('');
      setCantidadInicial(0);
      setObservaciones('');
    }
    setIsNewVariedad(false);
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    let finalVariedadId = idVariedad;
    setIsSubmitting(true);

    try {
      if (isNewVariedad && nuevaVariedadNombre) {
        const nueva = await viveroService.crearVariedad({
          nombre: nuevaVariedadNombre,
          especie: nuevaVariedadEspecie,
          activa: true
        });
        finalVariedadId = nueva.id;
        setVariedades([...variedades, nueva]);
      }

      if (!finalVariedadId) {
        toast.error('Debe seleccionar o crear una variedad');
        setIsSubmitting(false);
        return;
      }

      if (editingId) {
        await viveroService.actualizarLote(editingId, { 
          fechaSiembra, 
          idVariedad: finalVariedadId, 
          cantidadInicial: Number(cantidadInicial), 
          observaciones 
        });
        toast.success('Lote actualizado correctamente');
      } else {
        await viveroService.crearLote({ 
          fechaSiembra, 
          idVariedad: finalVariedadId, 
          cantidadInicial: Number(cantidadInicial), 
          observaciones 
        });
        toast.success('Lote creado correctamente');
      }

      setShowForm(false);
      setIsNewVariedad(false);
      setNuevaVariedadNombre('');
      loadData();
    } catch (error: any) {
      toast.error(error.message || 'Error al guardar el lote');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm("¿Está seguro de eliminar este Lote?")) {
            try {
await viveroService.eliminarLote(id);
      loadData();
        toast.success('Eliminado correctamente');
      } catch (error: any) {
        toast.error('Error al eliminar');
      }
    }
  };

  const getVariedadName = (id: string) => variedades.find(v => v.id === id)?.nombre || 'Desconocida';

  return (
    <div className="space-y-6">
      <header className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Gestión de Lotes</h1>
          <p className="text-slate-500 mt-1">Control de siembra y correlativos automáticos.</p>
        </div>
        <button 
          onClick={() => openForm()}
          className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg font-medium hover:bg-primary/90 transition-colors shadow-sm"
        >
          <Plus className="w-5 h-5" /> Nuevo Lote
        </button>
      </header>

      {showForm && (
        <div className="bg-surface border border-border p-6 rounded-2xl mb-6 shadow-sm">
          <h2 className="text-xl font-bold text-slate-900 mb-4">
            {editingId ? 'Editar Lote' : 'Ingresar Nuevo Lote'}
          </h2>
          <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">Fecha de Siembra</label>
                <input 
                  required
                  type="date" 
                  value={fechaSiembra}
                  onChange={e => setFechaSiembra(e.target.value)}
                  className="w-full bg-slate-50 border border-border rounded-lg px-4 py-2 text-slate-900 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-sm font-medium text-slate-600">Variedad</label>
                  {!editingId && (
                    <button 
                      type="button"
                      onClick={() => setIsNewVariedad(!isNewVariedad)}
                      className="text-xs text-primary hover:text-secondary font-medium"
                    >
                      {isNewVariedad ? 'Seleccionar existente' : '+ Crear nueva'}
                    </button>
                  )}
                </div>
                
                {isNewVariedad ? (
                  <div className="flex gap-2">
                    <input 
                      required
                      type="text" 
                      value={nuevaVariedadNombre}
                      onChange={e => setNuevaVariedadNombre(e.target.value)}
                      placeholder="Nombre (ej. Quillay)"
                      className="flex-1 bg-slate-50 border border-primary/50 rounded-lg px-4 py-2 text-slate-900 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                    <select 
                      value={nuevaVariedadEspecie}
                      onChange={e => setNuevaVariedadEspecie(e.target.value)}
                      className="bg-slate-50 border border-primary/50 rounded-lg px-4 py-2 text-slate-900 focus:outline-none focus:ring-1 focus:ring-primary"
                    >
                      <option value="Nativo">Nativo</option>
                      <option value="Exótico">Exótico</option>
                    </select>
                  </div>
                ) : (
                  <select 
                    required
                    value={idVariedad}
                    onChange={e => setIdVariedad(e.target.value)}
                    className="w-full bg-slate-50 border border-border rounded-lg px-4 py-2 text-slate-900 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                  >
                    <option value="">Seleccione variedad...</option>
                    {variedades.map(v => (
                      <option key={v.id} value={v.id}>{v.nombre} ({v.especie})</option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">Cantidad Inicial (Semillas/Plantas)</label>
                <input 
                  required
                  type="number" 
                  min="1"
                  value={cantidadInicial || ''}
                  onChange={e => setCantidadInicial(Number(e.target.value))}
                  className="w-full bg-slate-50 border border-border rounded-lg px-4 py-2 text-slate-900 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                  placeholder="Ej. 5000"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">Observaciones</label>
                <input 
                  type="text" 
                  value={observaciones}
                  onChange={e => setObservaciones(e.target.value)}
                  className="w-full bg-slate-50 border border-border rounded-lg px-4 py-2 text-slate-900 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                  placeholder="Opcional"
                />
              </div>
            </div>

            <div className="md:col-span-2 flex justify-end gap-2 mt-4 pt-4 border-t border-border">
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
                {isSubmitting ? 'Guardando...' : (editingId ? 'Actualizar' : 'Registrar Lote')}
              </button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div className="text-slate-900 animate-pulse">Cargando lotes...</div>
      ) : (
        <div className="bg-surface border border-border rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50 text-slate-500 uppercase font-medium text-xs border-b border-border">
                <tr>
                  <th className="px-6 py-4">ID Lote</th>
                  <th className="px-6 py-4">Variedad</th>
                  <th className="px-6 py-4">Fecha Siembra</th>
                  <th className="px-6 py-4 text-right">Cant. Inicial</th>
                  <th className="px-6 py-4">Observaciones</th>
                  <th className="px-6 py-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {lotes.map(lote => (
                  <tr key={lote.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 font-mono text-slate-900 font-medium">
                      <div className="flex items-center gap-2">
                        <Boxes className="w-4 h-4 text-primary" />
                        {lote.id}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-900">
                      <div className="flex items-center gap-2">
                        <Leaf className="w-4 h-4 text-secondary" />
                        {getVariedadName(lote.idVariedad)}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-slate-400" />
                        {lote.fechaSiembra}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right font-medium text-slate-900">
                      {new Intl.NumberFormat('es-CL').format(lote.cantidadInicial)}
                    </td>
                    <td className="px-6 py-4 text-slate-500 truncate max-w-[200px]">
                      {lote.observaciones || '-'}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        <button onClick={() => openForm(lote)} className="text-slate-400 hover:text-secondary" title="Editar">
                          <Edit className="w-4 h-4" />
                        </button>
                        <button onClick={() => handleDelete(lote.id)} className="text-slate-400 hover:text-red-500" title="Eliminar">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {lotes.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-6 py-8 text-center text-slate-500">
                      No hay lotes registrados.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
