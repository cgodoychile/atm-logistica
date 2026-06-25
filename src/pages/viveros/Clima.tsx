import { useState, useEffect } from 'react';
import { Thermometer, ThermometerSun, Droplets, Wind, Plus, CloudRain, Sun, Cloud, Snowflake, Edit, Trash2 } from 'lucide-react';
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
    <div className="space-y-6">
      <header className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            Clima y Ambiente
            <InfoButton 
              title="Módulo Clima y Ambiente" 
              description="Lleva el registro diario o periódico del ambiente dentro de tus invernaderos.\n\n• Debes seleccionar a qué invernadero corresponde la lectura.\n• Ingresa T° Máxima, Mínima y Humedad Relativa.\n• Los KPIs superiores calculan promedios automáticos basados en tus registros." 
            />
          </h1>
          <p className="text-slate-500 mt-1 font-medium">Monitorea y registra las condiciones climáticas de tus invernaderos.</p>
        </div>
        <button 
          onClick={() => { resetForm(); setShowForm(true); }}
          className="flex items-center gap-2 bg-primary text-white px-5 py-2.5 rounded-xl font-bold hover:bg-primary/90 transition-all shadow-md hover:shadow-lg active:scale-95"
        >
          <Plus className="w-5 h-5" /> Registrar Medición
        </button>
      </header>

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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl w-full max-w-4xl p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto custom-scrollbar">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                <ThermometerSun className="w-6 h-6 text-orange-500" /> 
                {editingId ? 'Editar Registro Climático' : 'Nuevo Registro Climático'}
              </h2>
              <button onClick={resetForm} className="text-slate-400 hover:text-slate-600 font-medium text-sm">Cerrar</button>
            </div>
            
            <form onSubmit={handleSave} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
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
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button 
                  type="button" 
                  onClick={resetForm} 
                  className="px-6 py-2.5 rounded-lg font-bold text-slate-600 hover:bg-slate-100 transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  type="submit" 
                  disabled={isSubmitting}
                  className="px-6 py-2.5 bg-primary text-white rounded-lg font-bold hover:bg-primary/90 transition-colors shadow-sm disabled:opacity-50"
                >
                  {isSubmitting ? 'Guardando...' : (editingId ? 'Actualizar Registro' : 'Guardar Registro')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Historial Table */}
      {loading ? (
        <div className="text-center py-12 text-slate-500 font-medium animate-pulse">Cargando registros climáticos...</div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-xs border-b border-slate-200">
                <tr>
                  <th className="px-6 py-4">Fecha / Hora</th>
                  <th className="px-6 py-4">Invernadero</th>
                  <th className="px-6 py-4">Condición</th>
                  <th className="px-6 py-4 text-center">T° Mín / Máx</th>
                  <th className="px-6 py-4 text-center">Humedad</th>
                  <th className="px-6 py-4 text-center">Riego / Cortinas</th>
                  <th className="px-6 py-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {registros.map(reg => {
                  const vivero = viveros.find(v => v.id === reg.idVivero);
                  const fechaObj = new Date(reg.fecha);
                  return (
                    <tr key={reg.id} className="hover:bg-slate-50 transition-colors group">
                      <td className="px-6 py-4">
                        <div className="font-bold text-slate-900">{fechaObj.toLocaleDateString()}</div>
                        <div className="text-xs font-mono text-slate-400">{fechaObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                      </td>
                      <td className="px-6 py-4 font-medium text-slate-700">
                        {vivero ? vivero.nombre : <span className="text-slate-400 italic">Desconocido</span>}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold border ${getCondicionColor(reg.condicion)}`}>
                          {getCondicionIcon(reg.condicion)}
                          {reg.condicion}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <span className="text-blue-600 font-bold">{reg.tempMin}°</span>
                          <span className="text-slate-300">/</span>
                          <span className="text-red-500 font-bold">{reg.tempMax}°</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-center font-bold text-slate-700">
                        {reg.humedad}%
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-xs">
                          <span className="font-bold text-slate-600">{reg.riegoMinutos} min</span> riego
                        </div>
                        <div className="text-xs text-slate-400">
                          Cortinas {reg.estadoCortinas.toLowerCase()}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button onClick={() => handleEdit(reg)} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
                            <Edit className="w-4 h-4" />
                          </button>
                          <button onClick={() => handleDelete(reg.id)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {registros.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-slate-500">
                      No hay registros de clima almacenados.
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
