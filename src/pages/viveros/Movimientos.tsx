import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowRightLeft, Plus, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { viveroService, getTrazabilidad, type Movimiento, type Bandeja, type Meson, type Lote, type Especie } from '../../lib/api/viveroService';
import { useAuth } from '../../contexts/AuthContext';

export default function Movimientos() {
  const { user } = useAuth();
  const [movimientos, setMovimientos] = useState<Movimiento[]>([]);
  const [bandejas, setBandejas]       = useState<Bandeja[]>([]);
  const [mesones, setMesones]         = useState<Meson[]>([]);
  const [lotes, setLotes]             = useState<Lote[]>([]);
  const [especies, setEspecies]       = useState<Especie[]>([]);
  const [loading, setLoading]         = useState(true);
  const [showForm, setShowForm]       = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form state
  const [idBandeja, setIdBandeja] = useState('');
  const [haciaMeson, setHaciaMeson] = useState('');
  const [fecha, setFecha] = useState(new Date().toISOString().split('T')[0]);
  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [movData, bandData, mesonData, lotesData, espData] = await Promise.all([
        viveroService.getMovimientos(),
        viveroService.getBandejas(),
        viveroService.getMesones(),
        viveroService.getLotes(),
        viveroService.getEspecies()
      ]);
      setMovimientos(movData);
      setBandejas(bandData);
      setMesones(mesonData);
      setLotes(lotesData);
      setEspecies(espData);
    } catch (e: any) {
      toast.error('Error al cargar movimientos: ' + e.message);
    } finally {
      setLoading(false);
      
      const bandejaIdParam = searchParams.get('bandejaId');
      const actionParam = searchParams.get('action');
      if (bandejaIdParam && actionParam === 'new') {
        const matchParam = bandejaIdParam.toUpperCase();
        const band = bandData.find((b: Bandeja) => {
          const l = lotesData.find(lx => lx.id === b.idLote);
          const e = l ? espData.find(ex => ex.id === l.idEspecie) : undefined;
          const traz = getTrazabilidad(b, l, e).toUpperCase();
          return b.id.toUpperCase() === matchParam || 
                 (b.codigoBandeja && b.codigoBandeja.toUpperCase() === matchParam) || 
                 traz === matchParam;
        });
        if (band) {
          setIdBandeja(band.id);
          setShowForm(true);
        } else {
          toast.error('La bandeja escaneada no existe.');
        }
        // Clear params so it doesn't reopen on refresh
        setSearchParams({});
      }
    }
  };

  const selectedBandeja = bandejas.find(b => b.id === idBandeja);
  const currentMeson    = selectedBandeja ? mesones.find(m => m.id === selectedBandeja.idMeson) : null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBandeja || !currentMeson) return;
    if (currentMeson.id === haciaMeson) {
      toast.error('La bandeja ya se encuentra en este mesón.');
      return;
    }
    setIsSubmitting(true);
    try {
      await viveroService.registrarMovimiento({
        idBandeja,
        desdeMeson: currentMeson.id,
        haciaMeson,
        fecha,
        usuario: user?.nombre || 'Sistema'
      });
      toast.success('Traslado registrado correctamente');
      setShowForm(false);
      setIdBandeja('');
      setHaciaMeson('');
      loadData();
    } catch (error: any) {
      toast.error('Error al registrar movimiento: ' + error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getMesonName = (id: string) => mesones.find(m => m.id === id)?.nombre || id;

  return (
    <div className="space-y-6 pb-20">
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-header-title">
            <span className="icon-badge icon-badge-blue"><ArrowRightLeft className="w-5 h-5" /></span>
            Movimientos de Bandejas
          </h1>
          <p className="page-header-sub">Registro de traslados entre mesones e invernaderos.</p>
        </div>
        {user?.puedeEditar && (
          <button onClick={() => setShowForm(true)} className="btn-primary">
            <Plus className="w-4 h-4" /> Registrar Traslado
          </button>
        )}
      </div>

      {/* Modal Form */}
      {showForm && (
        <div className="modal-overlay">
          <div className="modal-content max-w-2xl">
            <div className="modal-header">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <span className="icon-badge icon-badge-blue"><ArrowRightLeft className="w-4 h-4" /></span>
                Registrar Nuevo Traslado
              </h2>
              <button onClick={() => setShowForm(false)} className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form id="form-movimiento" onSubmit={handleSave} className="modal-body custom-scrollbar">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="form-label">Fecha del Traslado</label>
                  <input required type="date" value={fecha} onChange={e => setFecha(e.target.value)} className="input-field" />
                </div>

                <div>
                  <label className="form-label">Bandeja a Trasladar</label>
                  <select required value={idBandeja} onChange={e => { setIdBandeja(e.target.value); setHaciaMeson(''); }} className="select-field">
                    <option value="">Seleccione bandeja...</option>
                    {bandejas.map(b => (
                      <option key={b.id} value={b.id}>
                        {b.codigoBandeja || b.id} — En: {getMesonName(b.idMeson)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="form-label">Mesón Origen (Actual)</label>
                  <div className="input-field bg-slate-100 text-slate-600 cursor-default select-none">
                    {currentMeson ? currentMeson.nombre : <span className="text-slate-400 italic">Seleccione una bandeja primero</span>}
                  </div>
                </div>

                <div>
                  <label className="form-label">Mesón Destino</label>
                  <select
                    required
                    value={haciaMeson}
                    onChange={e => setHaciaMeson(e.target.value)}
                    disabled={!idBandeja}
                    className="select-field disabled:opacity-50"
                  >
                    <option value="">Seleccione destino...</option>
                    {mesones.filter(m => m.id !== currentMeson?.id).map(m => (
                      <option key={m.id} value={m.id}>{m.nombre}</option>
                    ))}
                  </select>
                </div>
              </div>
            </form>
            <div className="modal-footer">
              <button type="button" onClick={() => setShowForm(false)} className="px-5 py-2.5 text-slate-600 font-semibold hover:bg-slate-100 rounded-lg transition-colors text-sm">
                Cancelar
              </button>
              <button type="submit" form="form-movimiento" disabled={isSubmitting} className="btn-primary disabled:opacity-50">
                {isSubmitting ? 'Guardando...' : 'Registrar Traslado'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Table */}
      {loading ? (
        <div className="table-container">
          <div className="p-4 space-y-3">
            {[...Array(5)].map((_, i) => (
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
                  <th>ID Traslado</th>
                  <th>Fecha</th>
                  <th>Bandeja</th>
                  <th>Origen</th>
                  <th className="text-center">→</th>
                  <th>Destino</th>
                  <th>Operador</th>
                </tr>
              </thead>
              <tbody>
                {movimientos.length === 0 ? (
                  <tr>
                    <td colSpan={7}>
                      <div className="empty-state">
                        <div className="empty-state-icon"><ArrowRightLeft className="w-6 h-6" /></div>
                        <p className="empty-state-title">Sin traslados registrados</p>
                        <p className="empty-state-desc">Registra el primer movimiento de bandejas entre mesones.</p>
                      </div>
                    </td>
                  </tr>
                ) : movimientos.map(mov => (
                  <tr key={mov.id}>
                    <td className="font-mono text-slate-400 text-[11px]">{mov.id}</td>
                    <td className="font-semibold text-slate-900">{mov.fecha}</td>
                    <td>
                      <span className="badge badge-primary font-mono">{mov.idBandeja}</span>
                    </td>
                    <td className="text-slate-600">{getMesonName(mov.desdeMeson)}</td>
                    <td className="text-center">
                      <ArrowRightLeft className="w-4 h-4 inline text-slate-300" />
                    </td>
                    <td className="font-semibold text-slate-900">{getMesonName(mov.haciaMeson)}</td>
                    <td className="text-slate-500 text-sm">{mov.usuario}</td>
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
