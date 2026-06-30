import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertTriangle, Plus, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { viveroService, getTrazabilidad, type Mortalidad, type Bandeja, type Meson, type Vivero, type Lote, type Especie } from '../../lib/api/viveroService';
import InfoButton from '../../components/InfoButton';

export default function MortalidadPage() {
  const [mortalidadList, setMortalidadList] = useState<Mortalidad[]>([]);
  const [bandejas, setBandejas] = useState<Bandeja[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [mesones, setMesones] = useState<Meson[]>([]);
  const [viveros, setViveros] = useState<Vivero[]>([]);
  const [lotes, setLotes] = useState<Lote[]>([]);
  const [especies, setEspecies] = useState<Especie[]>([]);

  // Form state
  const [idViveroFiltro, setIdViveroFiltro] = useState('');
  const [idMesonFiltro, setIdMesonFiltro] = useState('');
  const [idBandeja, setIdBandeja] = useState('');
  const [cantidad, setCantidad] = useState<number>(0);
  const [tipoMuerte, setTipoMuerte] = useState('Hongo');
  const [observacion, setObservacion] = useState('');
  const [fecha, setFecha] = useState(new Date().toISOString().split('T')[0]);
  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [morData, bandejasData, mData, vData, lData, eData] = await Promise.all([
        viveroService.getMortalidad(),
        viveroService.getBandejas(),
        viveroService.getMesones(),
        viveroService.getViveros(),
        viveroService.getLotes(),
        viveroService.getEspecies()
      ]);
      setMortalidadList(morData);
      setBandejas(bandejasData);
      setMesones(mData);
      setViveros(vData);
      setLotes(lData);
      setEspecies(eData);
      
      // Auto-open form from query params
      const bandejaIdParam = searchParams.get('bandejaId');
      const actionParam = searchParams.get('action');
      if (bandejaIdParam && actionParam === 'new') {
        // Find meson and vivero to auto-select them in the form dropdowns
        const matchParam = bandejaIdParam.toUpperCase();
        const band = bandejasData.find((b: Bandeja) => {
          const l = lData.find(lx => lx.id === b.idLote);
          const e = l ? eData.find(ex => ex.id === l.idEspecie) : undefined;
          const traz = getTrazabilidad(b, l, e).toUpperCase();
          return b.id.toUpperCase() === matchParam || 
                 (b.codigoBandeja && b.codigoBandeja.toUpperCase() === matchParam) || 
                 traz === matchParam;
        });
        if (band) {
          setIdBandeja(band.id);
          setIdMesonFiltro(band.idMeson);
          const mes = mData.find((m: Meson) => m.id === band.idMeson);
          if (mes) setIdViveroFiltro(mes.idVivero);
          setShowForm(true);
        } else {
          toast.error('La bandeja escaneada no existe.');
        }
        
        setSearchParams({});
      }
    } catch (error: any) {
      toast.error('Error al cargar registros de mortalidad');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!idBandeja) return;
    setIsSubmitting(true);
    try {
      await viveroService.registrarMortalidad({
        idBandeja,
        fecha,
        cantidad: Number(cantidad),
        tipoMuerte,
        observacion
      });
      toast.success('Baja registrada correctamente');
      setShowForm(false);
      setIdViveroFiltro('');
      setIdMesonFiltro('');
      setIdBandeja('');
      setCantidad(0);
      setObservacion('');
      loadData();
    } catch (error: any) {
      toast.error('Error al registrar baja');
    } finally {
      setIsSubmitting(false);
    }
  };

  const mesonesFiltrados = idViveroFiltro
    ? mesones.filter(m => m.idVivero === idViveroFiltro)
    : mesones;

  const bandejasFiltradas = idMesonFiltro
    ? bandejas.filter(b => b.idMeson === idMesonFiltro)
    : bandejas;

  const selectedBandeja = bandejas.find(b => b.id === idBandeja);
  let infoContext = null;
  if (selectedBandeja) {
    const lote = lotes.find(l => l.id === selectedBandeja.idLote);
    const meson = mesones.find(m => m.id === selectedBandeja.idMeson);
    const vivero = meson ? viveros.find(v => v.id === meson.idVivero) : null;
    const especie = lote ? especies.find(e => e.id === lote.idEspecie) : null;

    infoContext = {
      vivero: vivero ? vivero.nombre : 'Desconocido',
      meson: meson ? meson.nombre : 'Desconocido',
      lote: lote ? lote.numeroLote : 'Desconocido',
      fechaSiembra: lote ? new Date(lote.fechaSiembra).toLocaleDateString() : 'Desconocida',
      especie: especie ? especie.nombre : 'Desconocida'
    };
  }

  return (
    <div className="space-y-6 pb-20">
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-header-title">
            <span className="icon-badge icon-badge-red"><AlertTriangle className="w-5 h-5" /></span>
            Control de Mortalidad
            <InfoButton
              title="Módulo de Mortalidad"
              description="Aquí se registran todas las bajas o pérdidas de plantas.\n\n• Debes buscar la bandeja afectada usando los filtros de Invernadero y Mesón.\n• Selecciona la causa de muerte para mantener el diagnóstico estadístico.\n• Al guardar, se restará automáticamente esa cantidad del stock de Plantas Vivas de esa bandeja."
            />
          </h1>
          <p className="page-header-sub">Registro de bajas y diagnóstico de causas.</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-danger">
          <Plus className="w-4 h-4" /> Registrar Baja
        </button>
      </div>

      {/* Modal Premium */}
      {showForm && (
        <div className="modal-overlay">
          <div className="modal-content max-w-3xl">
            <div className="modal-header">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-red-500" /> Registrar Nueva Baja
              </h2>
              <button
                onClick={() => setShowForm(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="modal-body custom-scrollbar">
              <form id="form-mortalidad" onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">

                <div>
                  <label className="form-label">Fecha de Detección</label>
                  <input
                    required
                    type="date"
                    value={fecha}
                    onChange={e => setFecha(e.target.value)}
                    className="input-field"
                  />
                </div>

                <div>
                  <label className="form-label">Filtrar por Invernadero</label>
                  <select
                    value={idViveroFiltro}
                    onChange={e => {
                      setIdViveroFiltro(e.target.value);
                      setIdMesonFiltro('');
                      setIdBandeja('');
                    }}
                    className="select-field"
                  >
                    <option value="">Todos los Invernaderos...</option>
                    {viveros.map(v => (
                      <option key={v.id} value={v.id}>{v.nombre}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="form-label">Filtrar por Mesón</label>
                  <select
                    value={idMesonFiltro}
                    onChange={e => {
                      setIdMesonFiltro(e.target.value);
                      setIdBandeja('');
                    }}
                    disabled={!idViveroFiltro}
                    className="select-field disabled:opacity-50"
                  >
                    <option value="">Todos los Mesones...</option>
                    {mesonesFiltrados.map(m => (
                      <option key={m.id} value={m.id}>{m.nombre}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="form-label">Bandeja Afectada</label>
                  <select
                    required
                    value={idBandeja}
                    onChange={e => setIdBandeja(e.target.value)}
                    disabled={!idMesonFiltro}
                    className="select-field disabled:opacity-50"
                  >
                    <option value="">Seleccione bandeja...</option>
                    {bandejasFiltradas.map(b => {
                      const l = lotes.find(l => l.id === b.idLote);
                      const esp = l ? especies.find(e => e.id === l.idEspecie) : null;
                      const label = `${b.codigoBandeja || b.id} - ${esp ? esp.sigla : ''} (Lote ${l ? l.numeroLote : ''}) - Vivas: ${b.plantasActuales}`;
                      return <option key={b.id} value={b.id}>{label}</option>;
                    })}
                  </select>
                </div>

                {infoContext && (
                  <div className="md:col-span-2 lg:col-span-3 bg-slate-50 p-4 rounded-xl border border-slate-200 shadow-inner grid grid-cols-2 md:grid-cols-5 gap-4">
                    <div>
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Invernadero</p>
                      <p className="text-sm font-medium text-slate-800">{infoContext.vivero}</p>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Mesón</p>
                      <p className="text-sm font-medium text-slate-800">{infoContext.meson}</p>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Especie</p>
                      <p className="text-sm font-medium text-slate-800">{infoContext.especie}</p>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Lote</p>
                      <p className="text-sm font-medium text-slate-800">{infoContext.lote}</p>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">F. Siembra</p>
                      <p className="text-sm font-medium text-slate-800">{infoContext.fechaSiembra}</p>
                    </div>
                  </div>
                )}

                <div>
                  <label className="form-label">Cantidad de Plantas</label>
                  <input
                    required
                    type="number"
                    min="1"
                    value={cantidad || ''}
                    onChange={e => setCantidad(Number(e.target.value))}
                    className="input-field"
                    placeholder="Ej. 15"
                  />
                </div>

                <div>
                  <label className="form-label">Causa de Muerte</label>
                  <select
                    required
                    value={tipoMuerte}
                    onChange={e => setTipoMuerte(e.target.value)}
                    className="select-field"
                  >
                    <option value="Hongo">Hongo / Enfermedad</option>
                    <option value="Sequía">Falta de Riego (Sequía)</option>
                    <option value="Ahogamiento">Exceso de Riego (Ahogamiento)</option>
                    <option value="Daño Mecánico">Daño Mecánico / Animales</option>
                    <option value="Helada">Helada / Temperatura</option>
                    <option value="Desconocida">Desconocida</option>
                  </select>
                </div>

                <div className="md:col-span-2 lg:col-span-2">
                  <label className="form-label">Observaciones</label>
                  <input
                    type="text"
                    value={observacion}
                    onChange={e => setObservacion(e.target.value)}
                    className="input-field"
                    placeholder="Detalles adicionales (opcional)"
                  />
                </div>

              </form>
            </div>
            <div className="modal-footer">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-5 py-2.5 text-slate-600 font-semibold hover:bg-slate-100 rounded-lg transition-colors text-sm"
              >
                Cancelar
              </button>
              <button
                type="submit"
                form="form-mortalidad"
                disabled={isSubmitting}
                className="btn-danger disabled:opacity-50"
              >
                {isSubmitting ? 'Guardando...' : 'Registrar Baja'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Table / Skeleton / Empty */}
      {loading ? (
        <div className="table-container">
          <div className="p-4 space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="skeleton h-12 w-full" style={{ animationDelay: `${i * 0.08}s` }} />
            ))}
          </div>
        </div>
      ) : mortalidadList.length === 0 ? (
        <div className="table-container">
          <div className="empty-state">
            <div className="empty-state-icon"><AlertTriangle className="w-6 h-6" /></div>
            <p className="empty-state-title">Sin registros de mortalidad</p>
            <p className="empty-state-desc">No hay bajas registradas aún. Usa el botón "Registrar Baja" para agregar.</p>
          </div>
        </div>
      ) : (
        <div className="table-container">
          <div className="table-scroll">
            <table className="table-premium">
              <thead>
                <tr>
                  <th>ID Registro</th>
                  <th>Fecha</th>
                  <th>Ubicación / Origen</th>
                  <th>Bandeja</th>
                  <th className="text-right">Cantidad</th>
                  <th>Causa</th>
                  <th>Observaciones</th>
                </tr>
              </thead>
              <tbody>
                {mortalidadList.map(mor => {
                  const bandeja = bandejas.find(b => b.id === (mor as any).idBandeja);
                  const meson = mesones.find(m => m.id === bandeja?.idMeson);
                  const vivero = viveros.find(v => v.id === meson?.idVivero);
                  const lote = lotes.find(l => l.id === bandeja?.idLote);
                  const especie = especies.find(e => e.id === lote?.idEspecie);

                  return (
                    <tr key={mor.id}>
                      <td>
                        <span className="text-[10px] font-mono text-slate-400 max-w-[80px] truncate block" title={mor.id}>
                          {mor.id}
                        </span>
                      </td>
                      <td className="font-medium text-slate-900">{mor.fecha}</td>
                      <td>
                        {vivero ? (
                          <div className="flex flex-col gap-1">
                            <span className="text-xs font-bold text-slate-800 flex items-center gap-1">
                              {vivero.nombre} <span className="text-slate-400 font-normal">› {meson?.nombre}</span>
                            </span>
                            <span className="badge badge-primary">
                              Lote: {lote?.numeroLote} {especie ? `(${especie.sigla})` : ''}
                            </span>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400 italic">Registro huérfano</span>
                        )}
                      </td>
                      <td className="font-mono font-bold text-slate-600 text-xs">{(mor as any).idBandeja || (mor as any).idLote}</td>
                      <td className="text-right font-black text-red-500">{mor.cantidad} bajas</td>
                      <td>
                        <span className="badge badge-red">{mor.tipoMuerte}</span>
                      </td>
                      <td className="text-slate-500 text-xs max-w-xs truncate" title={mor.observacion || ''}>{mor.observacion || '-'}</td>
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
