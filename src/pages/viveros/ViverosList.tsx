import { useState, useEffect } from 'react';
import { Plus, MapPin, User, CheckCircle, XCircle, Edit, Trash2, ArrowRight, Leaf, Trees, X, ChevronDown, ChevronUp, BarChart3 } from 'lucide-react';
import { viveroService, type Vivero } from '../../lib/api/viveroService';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import toast from 'react-hot-toast';
import InfoButton from '../../components/InfoButton';

export default function ViverosList() {
  const [viveros, setViveros]       = useState<Vivero[]>([]);
  const [bandejas, setBandejas]     = useState<any[]>([]);
  const [lotes, setLotes]           = useState<any[]>([]);
  const [especies, setEspecies]     = useState<any[]>([]);
  const [mortalidad, setMortalidad] = useState<any[]>([]);
  const [loading, setLoading]       = useState(true);
  const [showForm, setShowForm]     = useState(false);
  const [editingId, setEditingId]   = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showInventario, setShowInventario] = useState(false); // ← colapsado por defecto
  const navigate = useNavigate();
  const { user } = useAuth();

  const [nombre, setNombre]         = useState('');
  const [ubicacion, setUbicacion]   = useState('');
  const [responsable, setResponsable] = useState('');

  useEffect(() => { loadViveros(); }, []);

  const loadViveros = async () => {
    setLoading(true);
    try {
      const [vivData, banData, lotData, espData, mortData] = await Promise.all([
        viveroService.getViveros(),
        viveroService.getBandejas(),
        viveroService.getLotes(),
        viveroService.getEspecies(),
        viveroService.getMortalidad()
      ]);
      setViveros(vivData);
      setBandejas(banData);
      setLotes(lotData);
      setEspecies(espData);
      setMortalidad(mortData);
    } catch (e: any) {
      toast.error('Error al cargar invernaderos: ' + (e.message || 'Error desconocido'));
    } finally {
      setLoading(false);
    }
  };

  const openForm = (vivero?: Vivero) => {
    if (vivero) {
      setEditingId(vivero.id);
      setNombre(vivero.nombre);
      setUbicacion(vivero.ubicacion);
      setResponsable(vivero.responsable);
    } else {
      setEditingId(null);
      setNombre(''); setUbicacion(''); setResponsable('');
    }
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      if (editingId) {
        await viveroService.actualizarVivero(editingId, { nombre, ubicacion, responsable });
        toast.success('Invernadero actualizado');
      } else {
        await viveroService.crearVivero({ nombre, ubicacion, responsable, activo: true });
        toast.success('Invernadero creado');
      }
      setShowForm(false);
      loadViveros();
    } catch (error: any) {
      toast.error(error.message || 'Error al guardar');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('¿Eliminar este invernadero? Esta acción no se puede deshacer.')) {
      try {
        await viveroService.eliminarVivero(id);
        toast.success('Invernadero eliminado');
        loadViveros();
      } catch {
        toast.error('Error al eliminar');
      }
    }
  };

  /* ── Calcular inventario global ── */
  const inv: Record<string, number>  = {};
  const mort: Record<string, number> = {};
  bandejas.forEach(b => {
    const lote = lotes.find(l => l.id === b.idLote);
    const esp  = lote ? especies.find(e => e.id === lote.idEspecie) : null;
    const name = esp?.nombre || 'Desconocida';
    inv[name] = (inv[name] || 0) + Number(b.plantasActuales || 0);
  });
  mortalidad.forEach(m => {
    const b   = bandejas.find(ban => ban.id === m.idBandeja);
    if (b) {
      const lote = lotes.find(l => l.id === b.idLote);
      const esp  = lote ? especies.find(e => e.id === lote.idEspecie) : null;
      const name = esp?.nombre || 'Desconocida';
      mort[name] = (mort[name] || 0) + Number(m.cantidad || 0);
    }
  });
  const allSpecies    = Array.from(new Set([...Object.keys(inv), ...Object.keys(mort)]));
  const totalVivas    = Object.values(inv).reduce((s, v) => s + v, 0);
  const totalMuertas  = Object.values(mort).reduce((s, v) => s + v, 0);
  const supervGlobal  = (totalVivas + totalMuertas) > 0
    ? ((totalVivas / (totalVivas + totalMuertas)) * 100).toFixed(1)
    : '0';

  return (
    <div className="space-y-6 pb-20">

      {/* ── Page Header + Botón Nuevo en línea ──────────── */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="page-header-title">
            <span className="icon-badge icon-badge-primary">
              <Trees className="w-5 h-5" />
            </span>
            Invernaderos
            <InfoButton
              title="Módulo Invernaderos"
              description="Administra las instalaciones principales de tu vivero.\n\n• Crea y edita invernaderos.\n• Accede a la ficha analítica de cada uno.\n• Consulta el inventario global por especie."
            />
          </h1>
          <p className="page-header-sub">Gestión de instalaciones, capacidad e inventario por especie.</p>
        </div>

        {/* Botón Nuevo — en el header, no flotante sobre título */}
        {user?.puedeEditar && (
          <button
            onClick={() => openForm()}
            className="btn-primary shrink-0"
          >
            <Plus className="w-4 h-4" />
            Nuevo Invernadero
          </button>
        )}
      </div>

      {/* ── Resumen rápido global (3 cifras) ─────────── */}
      {!loading && (
        <div className="grid grid-cols-3 gap-4">
          <div className="stat-card !py-3 !px-4">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Invernaderos</p>
            <p className="text-3xl font-black text-slate-900 mt-1">{viveros.length}</p>
            <p className="text-xs text-slate-400 mt-1">{viveros.filter(v => v.activo).length} activos</p>
          </div>
          <div className="stat-card !py-3 !px-4">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Plantas Vivas</p>
            <p className="text-3xl font-black text-emerald-600 mt-1">{new Intl.NumberFormat('es-CL').format(totalVivas)}</p>
            <p className="text-xs text-slate-400 mt-1">{allSpecies.length} especie{allSpecies.length !== 1 ? 's' : ''}</p>
          </div>
          <div className="stat-card !py-3 !px-4">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Supervivencia</p>
            <p className={`text-3xl font-black mt-1 ${Number(supervGlobal) >= 80 ? 'text-primary' : Number(supervGlobal) >= 60 ? 'text-amber-500' : 'text-red-500'}`}>
              {supervGlobal}%
            </p>
            <p className="text-xs text-red-400 mt-1">{new Intl.NumberFormat('es-CL').format(totalMuertas)} bajas</p>
          </div>
        </div>
      )}

      {/* ── Inventario Global — Colapsable ───────────── */}
      {!loading && (
        <div className="card !p-0 overflow-hidden">
          {/* Header colapsable */}
          <button
            onClick={() => setShowInventario(v => !v)}
            className="w-full flex items-center justify-between px-5 py-4 hover:bg-slate-50/50 transition-colors group"
          >
            <div className="flex items-center gap-3">
              <div className="stat-icon stat-icon-primary w-9 h-9">
                <BarChart3 className="w-4 h-4" />
              </div>
              <div className="text-left">
                <p className="font-bold text-slate-900 text-sm">Inventario Global por Especie</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {showInventario ? 'Haz clic para ocultar' : `${allSpecies.length} especie${allSpecies.length !== 1 ? 's' : ''} — clic para expandir`}
                </p>
              </div>
            </div>
            <div className={`p-2 rounded-xl transition-all duration-200 ${showInventario ? 'bg-primary/10 text-primary' : 'bg-slate-100 text-slate-400 group-hover:bg-slate-200'}`}>
              {showInventario ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </div>
          </button>

          {/* Contenido desplegable con animación */}
          <div className={`overflow-hidden transition-all duration-300 ease-in-out ${showInventario ? 'max-h-[600px] opacity-100' : 'max-h-0 opacity-0'}`}>
            <div className="border-t border-slate-100 p-5">
              {allSpecies.length === 0 ? (
                <div className="empty-state !py-8">
                  <div className="empty-state-icon"><Leaf className="w-6 h-6" /></div>
                  <p className="empty-state-title">Sin inventario registrado</p>
                  <p className="empty-state-desc">Registra bandejas con lotes y especies para ver el inventario aquí.</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                  {allSpecies.map(nombreEsp => {
                    const vivas   = inv[nombreEsp]  || 0;
                    const muertas = mort[nombreEsp] || 0;
                    const total   = vivas + muertas;
                    const pct     = total > 0 ? (vivas / total) * 100 : 0;
                    return (
                      <div key={nombreEsp} className="bg-gradient-to-br from-slate-50 to-white border border-slate-200 rounded-xl p-3.5 hover:border-primary/30 hover:shadow-sm transition-all duration-200">
                        <div className="flex items-center gap-1.5 mb-2">
                          <Leaf className="w-3 h-3 text-primary shrink-0" />
                          <p className="text-xs font-bold text-slate-700 leading-tight truncate">{nombreEsp}</p>
                        </div>
                        <p className="text-xl font-black text-slate-900 leading-none">{new Intl.NumberFormat('es-CL').format(vivas)}</p>
                        <p className="text-[10px] text-emerald-600 font-bold mt-0.5 mb-2">plantas vivas</p>
                        <div className="h-1 bg-slate-100 rounded-full overflow-hidden mb-2">
                          <div className="h-full bg-gradient-to-r from-primary to-accent rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                        {muertas > 0 && (
                          <p className="text-[10px] text-red-400 font-bold">
                            ↓ {new Intl.NumberFormat('es-CL').format(muertas)} bajas
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Grid de Invernaderos ─────────────────────── */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="skeleton h-64 rounded-2xl" style={{ animationDelay: `${i * 0.1}s` }} />
          ))}
        </div>
      ) : viveros.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon"><Trees className="w-6 h-6" /></div>
            <p className="empty-state-title">Sin invernaderos registrados</p>
            <p className="empty-state-desc">Crea el primer invernadero con el botón "Nuevo Invernadero".</p>
          </div>
        </div>
      ) : (
        <>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-slate-500 uppercase tracking-wider">
              {viveros.length} Invernadero{viveros.length !== 1 ? 's' : ''}
            </h2>
            <div className="flex-1 h-px bg-slate-200" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {viveros.map((vivero, index) => {
              return (
                <div
                  key={vivero.id}
                  className="card !p-0 overflow-hidden hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group animate-fade-in-up"
                  style={{ animationDelay: `${index * 0.07}s` }}
                >
                  {/* Franja superior de color */}
                  <div className={`h-1.5 w-full ${vivero.activo
                    ? 'bg-gradient-to-r from-primary via-emerald-400 to-accent'
                    : 'bg-gradient-to-r from-slate-300 to-slate-400'
                  }`} />

                  <div className="p-5">
                    {/* Cabecera: nombre + acciones */}
                    <div className="flex items-start justify-between gap-2 mb-4">
                      <div className="flex items-start gap-3 min-w-0">
                        {/* Ícono vivero */}
                        <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                          vivero.activo ? 'bg-primary/10' : 'bg-slate-100'
                        }`}>
                          <Trees className={`w-5 h-5 ${vivero.activo ? 'text-primary' : 'text-slate-400'}`} />
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-bold text-slate-900 text-base leading-tight truncate">{vivero.nombre}</h3>
                          <span className={`inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full mt-1 ${
                            vivero.activo
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-red-50 text-red-600 border border-red-200'
                          }`}>
                            {vivero.activo ? <CheckCircle className="w-2.5 h-2.5" /> : <XCircle className="w-2.5 h-2.5" />}
                            {vivero.activo ? 'Activo' : 'Inactivo'}
                          </span>
                        </div>
                      </div>

                      {/* Acciones */}
                      <div className="flex items-center gap-1.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                        {user?.puedeEditar && (
                          <button
                            onClick={() => openForm(vivero)}
                            className="icon-badge icon-badge-primary w-8 h-8"
                            title="Editar"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {user?.puedeEliminar && (
                          <button
                            onClick={() => handleDelete(vivero.id)}
                            className="icon-badge icon-badge-red w-8 h-8"
                            title="Eliminar"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Info */}
                    <div className="space-y-2 mb-5">
                      <div className="flex items-center gap-2.5 text-sm text-slate-600">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="font-medium truncate">{vivero.ubicacion || '—'}</span>
                      </div>
                      <div className="flex items-center gap-2.5 text-sm text-slate-600">
                        <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="font-medium truncate">{vivero.responsable || '—'}</span>
                      </div>
                    </div>

                    {/* Divider */}
                    <div className="h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent mb-4" />

                    {/* Botones acción */}
                    <div className="space-y-2">
                      <button
                        onClick={() => navigate(`/viveros/${vivero.id}`)}
                        className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-bold transition-all duration-200 bg-primary/10 text-primary hover:bg-primary hover:text-white hover:shadow-md hover:shadow-primary/20 group/btn"
                      >
                        <BarChart3 className="w-4 h-4" />
                        Ficha Analítica
                        <ArrowRight className="w-3.5 h-3.5 ml-auto group-hover/btn:translate-x-1 transition-transform" />
                      </button>
                      <button
                        onClick={() => navigate(`/mesones?vivero=${vivero.id}`)}
                        className="w-full flex items-center justify-center gap-2 py-2 px-4 rounded-xl text-sm font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors"
                      >
                        Gestionar Módulos
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* ── Modal Crear / Editar ──────────────────────── */}
      {showForm && (
        <div className="modal-overlay">
          <div className="modal-content max-w-lg">
            <div className="modal-header">
              <div className="flex items-center gap-3">
                <div className="stat-icon stat-icon-primary w-9 h-9">
                  <Trees className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {editingId ? 'Editar Invernadero' : 'Nuevo Invernadero'}
                  </h2>
                  <p className="text-xs text-slate-500">Completa los datos del invernadero</p>
                </div>
              </div>
              <button
                onClick={() => setShowForm(false)}
                className="p-2 hover:bg-slate-100 rounded-xl transition-colors text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form id="vivero-form" onSubmit={handleSave}>
              <div className="modal-body space-y-4">
                <div>
                  <label className="form-label">Nombre del Invernadero</label>
                  <input
                    required
                    type="text"
                    value={nombre}
                    onChange={e => setNombre(e.target.value)}
                    className="input-field"
                    placeholder="Ej. Invernadero Norte"
                  />
                </div>
                <div>
                  <label className="form-label">Ubicación</label>
                  <input
                    required
                    type="text"
                    value={ubicacion}
                    onChange={e => setUbicacion(e.target.value)}
                    className="input-field"
                    placeholder="Ciudad / Sector / Coordenadas"
                  />
                </div>
                <div>
                  <label className="form-label">Responsable</label>
                  <input
                    required
                    type="text"
                    value={responsable}
                    onChange={e => setResponsable(e.target.value)}
                    className="input-field"
                    placeholder="Nombre del encargado"
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-4 py-2 text-sm text-slate-600 font-semibold hover:bg-slate-100 rounded-xl transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  form="vivero-form"
                  disabled={isSubmitting}
                  className="btn-primary"
                >
                  {isSubmitting ? (
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Guardando...
                    </span>
                  ) : (
                    <><Plus className="w-4 h-4" />{editingId ? 'Actualizar' : 'Guardar Invernadero'}</>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
