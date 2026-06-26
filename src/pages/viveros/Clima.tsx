import { useState, useEffect } from 'react';
import { Thermometer, ThermometerSun, Droplets, Wind, Plus, X, CloudRain, Sun, Cloud, Snowflake, Edit, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { viveroService, type Clima, type Vivero } from '../../lib/api/viveroService';
import InfoButton from '../../components/InfoButton';

export default function ClimaModule() {
  const [registros, setRegistros] = useState<Clima[]>([]);
  const [viveros, setViveros] = useState<Vivero[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Modal State
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form State
  const [idVivero, setIdVivero] = useState('');
  const [fecha, setFecha] = useState(new Date().toISOString().slice(0, 16)); // YYYY-MM-DDTHH:mm
  const [tempMin, setTempMin] = useState<number | ''>('');
  const [tempMax, setTempMax] = useState<number | ''>('');
  const [humedad, setHumedad] = useState<number | ''>('');
  const [condicion, setCondicion] = useState('Soleado');
  const [riegoMinutos, setRiegoMinutos] = useState<number | ''>(0);
  const [estadoCortinas, setEstadoCortinas] = useState('Abiertas');
  const [observaciones, setObservaciones] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      const [viv, clim] = await Promise.all([
        viveroService.getViveros(),
        viveroService.getClima()
      ]);
      setViveros(viv.filter(v => v.activo));
      // Sort clima descending by fecha
      setRegistros(clim.sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime()));
    } catch (error) {
      toast.error('Error al cargar datos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setIdVivero(viveros.length === 1 ? viveros[0].id : '');
    setFecha(new Date().toISOString().slice(0, 16));
    setTempMin('');
    setTempMax('');
    setHumedad('');
    setCondicion('Soleado');
    setRiegoMinutos(0);
    setEstadoCortinas('Abiertas');
    setObservaciones('');
    setShowForm(false);
  };

  const handleEdit = (clima: Clima) => {
    setEditingId(clima.id);
    setIdVivero(clima.idVivero);
    // Convert fecha string format to local datetime-local format
    try {
      const dateObj = new Date(clima.fecha);
      const offset = dateObj.getTimezoneOffset() * 60000;
      const localISOTime = (new Date(dateObj.getTime() - offset)).toISOString().slice(0, 16);
      setFecha(localISOTime);
    } catch(e) {
      setFecha(clima.fecha);
    }
    
    setTempMin(clima.tempMin);
    setTempMax(clima.tempMax);
    setHumedad(clima.humedad);
    setCondicion(clima.condicion);
    setRiegoMinutos(clima.riegoMinutos || 0);
    setEstadoCortinas(clima.estadoCortinas || 'Abiertas');
    setObservaciones(clima.observaciones || '');
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('¿Eliminar este registro de clima?')) return;
    try {
      await viveroService.eliminarClima(id);
      toast.success('Registro eliminado');
      loadData();
    } catch(e) {
      toast.error('Error al eliminar');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!idVivero || tempMin === '' || tempMax === '' || humedad === '') {
      toast.error('Completa los campos obligatorios');
      return;
    }
    setIsSubmitting(true);
    const dataObj = {
      idVivero,
      fecha: new Date(fecha).toISOString(),
      tempMin: Number(tempMin),
      tempMax: Number(tempMax),
      humedad: Number(humedad),
      condicion,
      riegoMinutos: Number(riegoMinutos),
      estadoCortinas,
      observaciones
    };

    try {
      if (editingId) {
        await viveroService.actualizarClima(editingId, dataObj);
        toast.success('Registro actualizado');
      } else {
        await viveroService.crearClima(dataObj);
        toast.success('Registro creado exitosamente');
      }
      resetForm();
      loadData();
    } catch(err) {
      toast.error('Ocurrió un error al guardar');
    } finally {
      setIsSubmitting(false);
    }
  };

  // KPIs Calculation
  const latest = registros.length > 0 ? registros[0] : null;
  const avgTemp = registros.length > 0 ? (registros.reduce((acc, curr) => acc + (Number(curr.tempMin) + Number(curr.tempMax))/2, 0) / registros.length).toFixed(1) : '-';
  
  const getCondicionIcon = (cond: string) => {
    if (cond.toLowerCase().includes('sol')) return <Sun className="w-5 h-5 text-yellow-500" />;
    if (cond.toLowerCase().includes('nub')) return <Cloud className="w-5 h-5 text-slate-400" />;
    if (cond.toLowerCase().includes('lluv')) return <CloudRain className="w-5 h-5 text-blue-500" />;
    if (cond.toLowerCase().includes('hel')) return <Snowflake className="w-5 h-5 text-cyan-500" />;
    return <ThermometerSun className="w-5 h-5 text-orange-400" />;
  };

  const getCondicionColor = (cond: string) => {
    if (cond.toLowerCase().includes('sol')) return 'bg-yellow-50 text-yellow-700 border-yellow-200';
    if (cond.toLowerCase().includes('nub')) return 'bg-slate-50 text-slate-700 border-slate-200';
    if (cond.toLowerCase().includes('lluv')) return 'bg-blue-50 text-blue-700 border-blue-200';
    if (cond.toLowerCase().includes('hel')) return 'bg-cyan-50 text-cyan-700 border-cyan-200';
    return 'bg-orange-50 text-orange-700 border-orange-200';
  };

  return (
    <div className="space-y-6 pb-20">
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-header-title">
            <span className="icon-badge icon-badge-blue"><Thermometer className="w-5 h-5" /></span>
            Clima y Ambiente
            <InfoButton
              title="Módulo Clima y Ambiente"
              description={"Lleva el registro diario o periódico del ambiente dentro de tus invernaderos.\n\n• Debes seleccionar a qué invernadero corresponde la lectura.\n• Ingresa T° Máxima, Mínima y Humedad Relativa.\n• Los KPIs superiores calculan promedios automáticos basados en tus registros."}
            />
          </h1>
          <p className="page-header-sub">Monitorea y registra las condiciones climáticas de tus invernaderos.</p>
        </div>
        <button onClick={() => { resetForm(); setShowForm(true); }} className="btn-primary">
          <Plus className="w-4 h-4" /> Registrar Medición
        </button>
      </div>

      {/* KPIs Panel */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-orange-100 flex items-center justify-center">
            <Thermometer className="w-6 h-6 text-orange-600" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-400 uppercase tracking-wider">Última T° Máx</p>
            <p className="text-2xl font-black text-slate-800">{latest ? `${latest.tempMax}°C` : '--'}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center">
            <Droplets className="w-6 h-6 text-blue-600" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-400 uppercase tracking-wider">Última Humedad</p>
            <p className="text-2xl font-black text-slate-800">{latest ? `${latest.humedad}%` : '--'}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-cyan-100 flex items-center justify-center">
            <Wind className="w-6 h-6 text-cyan-600" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-400 uppercase tracking-wider">Cortinas Actuales</p>
            <p className="text-2xl font-black text-slate-800">{latest ? latest.estadoCortinas : '--'}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-purple-100 flex items-center justify-center">
            <ThermometerSun className="w-6 h-6 text-purple-600" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-400 uppercase tracking-wider">T° Promedio Histórica</p>
            <p className="text-2xl font-black text-slate-800">{avgTemp}°C</p>
          </div>
        </div>
      </div>

      {/* Modal Form */}
      {showForm && (
        <div className="modal-overlay">
          <div className="modal-content max-w-4xl">
            <div className="modal-header">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <span className="icon-badge icon-badge-blue"><ThermometerSun className="w-4 h-4" /></span>
                {editingId ? 'Editar Registro Climático' : 'Nuevo Registro Climático'}
              </h2>
              <button onClick={resetForm} className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form id="form-clima" onSubmit={handleSave} className="modal-body custom-scrollbar">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">Invernadero</label>
                  <select 
                    required
                    value={idVivero} 
                    onChange={e => setIdVivero(e.target.value)} 
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  >
                    <option value="">Seleccione Invernadero</option>
                    {viveros.map(v => (
                      <option key={v.id} value={v.id}>{v.nombre}</option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">Fecha y Hora</label>
                  <input 
                    type="datetime-local" 
                    required
                    value={fecha} 
                    onChange={e => setFecha(e.target.value)} 
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">Condición Climática</label>
                  <select 
                    value={condicion} 
                    onChange={e => setCondicion(e.target.value)} 
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  >
                    <option value="Soleado">Soleado</option>
                    <option value="Nublado">Nublado</option>
                    <option value="Parcialmente Nublado">Parcialmente Nublado</option>
                    <option value="Lluvia">Lluvia</option>
                    <option value="Helada">Helada</option>
                    <option value="Ola de Calor">Ola de Calor</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">Temp. Mínima (°C)</label>
                  <input 
                    type="number" step="0.1" required
                    value={tempMin} 
                    onChange={e => setTempMin(e.target.value ? Number(e.target.value) : '')} 
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all font-mono"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">Temp. Máxima (°C)</label>
                  <input 
                    type="number" step="0.1" required
                    value={tempMax} 
                    onChange={e => setTempMax(e.target.value ? Number(e.target.value) : '')} 
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all font-mono"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">Humedad Relativa (%)</label>
                  <input 
                    type="number" step="1" min="0" max="100" required
                    value={humedad} 
                    onChange={e => setHumedad(e.target.value ? Number(e.target.value) : '')} 
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all font-mono"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">Tiempo de Riego (Minutos)</label>
                  <input 
                    type="number" step="1" min="0" required
                    value={riegoMinutos} 
                    onChange={e => setRiegoMinutos(e.target.value ? Number(e.target.value) : 0)} 
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">Estado Cortinas/Ventilación</label>
                  <select 
                    value={estadoCortinas} 
                    onChange={e => setEstadoCortinas(e.target.value)} 
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  >
                    <option value="Abiertas">Abiertas Completamente</option>
                    <option value="Cerradas">Cerradas</option>
                    <option value="Abertura Media">Abertura Media</option>
                    <option value="Ventilación Forzada">Ventilación Forzada (Extracción)</option>
                  </select>
                </div>

                <div className="md:col-span-2 lg:col-span-3">
                  <label className="block text-sm font-bold text-slate-700 mb-1">Observaciones</label>
                  <input 
                    type="text" 
                    value={observaciones} 
                    onChange={e => setObservaciones(e.target.value)} 
                    placeholder="Ej. Se aplicó riego preventivo por alerta de helada..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  />
                </div>
              </form>
            <div className="modal-footer">
              <button type="button" onClick={resetForm} className="px-5 py-2.5 text-slate-600 font-semibold hover:bg-slate-100 rounded-lg transition-colors text-sm">Cancelar</button>
              <button type="submit" form="form-clima" disabled={isSubmitting} className="btn-primary disabled:opacity-50">
                {isSubmitting ? 'Guardando...' : (editingId ? 'Actualizar Registro' : 'Guardar Registro')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Historial Table */}
      {loading ? (
        <div className="table-container">
          <div className="p-4 space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="skeleton h-14 w-full" style={{ animationDelay: `${i * 0.08}s` }} />
            ))}
          </div>
        </div>
      ) : (
        <div className="table-container">
          <div className="table-scroll">
            <table className="table-premium">
              <thead>
                <tr>
                  <th>Fecha / Hora</th>
                  <th>Invernadero</th>
                  <th>Condición</th>
                  <th className="text-center">T° Mín / Máx</th>
                  <th className="text-center">Humedad</th>
                  <th className="text-center">Riego / Cortinas</th>
                  <th className="text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {registros.length === 0 ? (
                  <tr>
                    <td colSpan={7}>
                      <div className="empty-state">
                        <div className="empty-state-icon"><Thermometer className="w-6 h-6" /></div>
                        <p className="empty-state-title">Sin registros climáticos</p>
                        <p className="empty-state-desc">Registra la primera medición de temperatura y humedad.</p>
                      </div>
                    </td>
                  </tr>
                ) : registros.map(reg => {
                  const vivero  = viveros.find(v => v.id === reg.idVivero);
                  const fechaObj = new Date(reg.fecha);
                  return (
                    <tr key={reg.id} className="group">
                      <td>
                        <div className="font-bold text-slate-900">{fechaObj.toLocaleDateString()}</div>
                        <div className="text-xs font-mono text-slate-400">{fechaObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                      </td>
                      <td className="font-medium text-slate-700">{vivero ? vivero.nombre : <span className="text-slate-400 italic">Desconocido</span>}</td>
                      <td>
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold border ${getCondicionColor(reg.condicion)}`}>
                          {getCondicionIcon(reg.condicion)}{reg.condicion}
                        </span>
                      </td>
                      <td className="text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <span className="text-blue-600 font-bold">{reg.tempMin}°</span>
                          <span className="text-slate-300">/</span>
                          <span className="text-red-500 font-bold">{reg.tempMax}°</span>
                        </div>
                      </td>
                      <td className="text-center font-bold text-slate-700">{reg.humedad}%</td>
                      <td className="text-center">
                        <div className="text-xs font-bold text-slate-600">{reg.riegoMinutos} min</div>
                        <div className="text-xs text-slate-400">Cortinas {reg.estadoCortinas?.toLowerCase()}</div>
                      </td>
                      <td className="text-right">
                        <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button onClick={() => handleEdit(reg)} className="p-1.5 text-slate-400 hover:text-secondary rounded-lg hover:bg-slate-50 transition-colors">
                            <Edit className="w-4 h-4" />
                          </button>
                          <button onClick={() => handleDelete(reg.id)} className="p-1.5 text-slate-400 hover:text-red-500 rounded-lg hover:bg-red-50 transition-colors">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
