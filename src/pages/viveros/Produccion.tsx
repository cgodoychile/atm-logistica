import { useState, useEffect } from 'react';
import { Ruler, Plus, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { viveroService, type Crecimiento, type Bandeja } from '../../lib/api/viveroService';

export default function Produccion() {
  const [crecimientos, setCrecimientos] = useState<Crecimiento[]>([]);
  const [bandejas, setBandejas]         = useState<Bandeja[]>([]);
  const [loading, setLoading]           = useState(true);
  const [showForm, setShowForm]         = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [idBandeja, setIdBandeja]             = useState('');
  const [alturaPromedio, setAlturaPromedio]   = useState<number>(0);
  const [diametro, setDiametro]               = useState<number>(0);
  const [observacion, setObservacion]         = useState('');
  const [fecha, setFecha]                     = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [crecData, bandejasData] = await Promise.all([
        viveroService.getCrecimientos(),
        viveroService.getBandejas()
      ]);
      setCrecimientos(crecData);
      setBandejas(bandejasData);
    } catch (e: any) {
      toast.error('Error al cargar registros: ' + e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!idBandeja) return;
    setIsSubmitting(true);
    try {
      await viveroService.registrarCrecimiento({
        idBandeja, fecha,
        alturaPromedio: Number(alturaPromedio),
        diametro: Number(diametro),
        observacion
      });
      toast.success('Medición registrada correctamente');
      setShowForm(false);
      setIdBandeja(''); setAlturaPromedio(0); setDiametro(0); setObservacion('');
      loadData();
    } catch (error: any) {
      toast.error('Error al registrar medición: ' + error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 pb-20">
      <div className="page-header">
        <div>
          <h1 className="page-header-title">
            <span className="icon-badge icon-badge-primary"><Ruler className="w-5 h-5" /></span>
            Control de Crecimiento
          </h1>
          <p className="page-header-sub">Registro de variables biométricas por lote y bandeja.</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary">
          <Plus className="w-4 h-4" /> Registrar Medición
        </button>
      </div>

      {/* Modal */}
      {showForm && (
        <div className="modal-overlay">
          <div className="modal-content max-w-2xl">
            <div className="modal-header">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <span className="icon-badge icon-badge-primary"><Ruler className="w-4 h-4" /></span>
                Registrar Medición de Crecimiento
              </h2>
              <button onClick={() => setShowForm(false)} className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form id="form-produccion" onSubmit={handleSave} className="modal-body custom-scrollbar">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="form-label">Fecha de Medición</label>
                  <input required type="date" value={fecha} onChange={e => setFecha(e.target.value)} className="input-field" />
                </div>
                <div>
                  <label className="form-label">Bandeja</label>
                  <select required value={idBandeja} onChange={e => setIdBandeja(e.target.value)} className="select-field">
                    <option value="">Seleccione bandeja...</option>
                    {bandejas.map(b => (
                      <option key={b.id} value={b.id}>{b.codigoBandeja || b.id} — Vivas: {b.plantasActuales}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="form-label">Altura Promedio (cm)</label>
                  <input required type="number" step="0.1" min="0" value={alturaPromedio || ''} onChange={e => setAlturaPromedio(Number(e.target.value))} className="input-field" placeholder="Ej. 15.5" />
                </div>
                <div>
                  <label className="form-label">Diámetro Cuello (mm)</label>
                  <input required type="number" step="0.1" min="0" value={diametro || ''} onChange={e => setDiametro(Number(e.target.value))} className="input-field" placeholder="Ej. 2.1" />
                </div>
                <div className="md:col-span-2">
                  <label className="form-label">Observaciones</label>
                  <input type="text" value={observacion} onChange={e => setObservacion(e.target.value)} className="input-field" placeholder="Estado del follaje, aplicaciones, etc." />
                </div>
              </div>
            </form>
            <div className="modal-footer">
              <button type="button" onClick={() => setShowForm(false)} className="px-5 py-2.5 text-slate-600 font-semibold hover:bg-slate-100 rounded-lg transition-colors text-sm">Cancelar</button>
              <button type="submit" form="form-produccion" disabled={isSubmitting} className="btn-primary disabled:opacity-50">
                {isSubmitting ? 'Guardando...' : 'Registrar Medición'}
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
                  <th>ID Muestra</th>
                  <th>Fecha</th>
                  <th>Bandeja</th>
                  <th className="text-right">Altura Prom.</th>
                  <th className="text-right">Diámetro</th>
                  <th>Observaciones</th>
                </tr>
              </thead>
              <tbody>
                {crecimientos.length === 0 ? (
                  <tr>
                    <td colSpan={6}>
                      <div className="empty-state">
                        <div className="empty-state-icon"><Ruler className="w-6 h-6" /></div>
                        <p className="empty-state-title">Sin mediciones registradas</p>
                        <p className="empty-state-desc">Registra la primera muestra biométrica con el botón +.</p>
                      </div>
                    </td>
                  </tr>
                ) : crecimientos.map(crec => (
                  <tr key={crec.id}>
                    <td className="font-mono text-slate-400 text-[11px]">{crec.id}</td>
                    <td className="font-semibold text-slate-900">{crec.fecha}</td>
                    <td><span className="badge badge-primary font-mono">{(crec as any).idBandeja || (crec as any).idLote}</span></td>
                    <td className="text-right">
                      <span className="font-bold text-slate-900">{crec.alturaPromedio}</span>
                      <span className="text-slate-400 text-xs ml-1">cm</span>
                    </td>
                    <td className="text-right">
                      <span className="font-bold text-slate-900">{crec.diametro}</span>
                      <span className="text-slate-400 text-xs ml-1">mm</span>
                    </td>
                    <td className="text-slate-500 text-sm max-w-xs truncate">{crec.observacion || <span className="italic text-slate-300">—</span>}</td>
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
