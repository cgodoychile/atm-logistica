import { useState, useEffect } from 'react';
import { Tags, Printer, Code, Settings, Layers, SquareStack } from 'lucide-react';
import QRCode from 'react-qr-code';
import { viveroService, type Bandeja, type Lote, type Especie, type Meson, type Vivero } from '../../lib/api/viveroService';

export default function Etiquetas() {
  const [bandejas, setBandejas] = useState<Bandeja[]>([]);
  const [lotes, setLotes] = useState<Lote[]>([]);
  const [especies, setEspecies] = useState<Especie[]>([]);
  const [mesones, setMesones] = useState<Meson[]>([]);
  const [viveros, setViveros] = useState<Vivero[]>([]);
  
  // Settings
  const [tipoEtiqueta, setTipoEtiqueta] = useState<'BANDEJA' | 'MESON'>('BANDEJA');
  const [anchoMm, setAnchoMm] = useState(50);
  const [altoMm, setAltoMm] = useState(25);

  // Selection
  const [idBandeja, setIdBandeja] = useState('');
  const [idMeson, setIdMeson] = useState('');
  const [zplCode, setZplCode] = useState('');
  const [showZpl, setShowZpl] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const [bandData, lotesData, espData, mesonesData, viverosData] = await Promise.all([
      viveroService.getBandejas(),
      viveroService.getLotes(),
      viveroService.getEspecies(),
      viveroService.getMesones(),
      viveroService.getViveros()
    ]);
    setBandejas(bandData);
    setLotes(lotesData);
    setEspecies(espData);
    setMesones(mesonesData);
    setViveros(viverosData);
  };

  const getTrazabilidad = (bandeja: Bandeja, lote: Lote, especie: Especie) => {
    const sigla = especie.sigla || '???';
    const shortYear = (lote.ano?.toString() || '').substring(2, 4);
    return `${lote.numeroLote || 'L?'}-${sigla}-${shortYear}-S${lote.semana || '?'}-${bandeja.codigoBandeja || 'S/C'}`;
  };

  const getBaseUrl = () => {
    const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    return isLocalhost 
      ? 'https://cgodoychile.github.io/atm-logistica' 
      : `${window.location.origin}${window.location.pathname.split('/etiquetas')[0]}`;
  };

  const generateZPL = () => {
    // 203 DPI = 8 dots per mm
    const pw = anchoMm * 8;
    const ll = altoMm * 8;
    const baseUrl = getBaseUrl();

    if (tipoEtiqueta === 'BANDEJA') {
      const b = bandejas.find(x => x.id === idBandeja);
      const l = b ? lotes.find(x => x.id === b.idLote) : null;
      const e = l ? especies.find(x => x.id === l.idEspecie) : null;
      if (!b || !l || !e) return;

      const trazabilidad = getTrazabilidad(b, l, e);
      const qrUrl = `${baseUrl}/#/trazabilidad?id=${encodeURIComponent(trazabilidad)}`;
      
      const code = `
^XA
^PW${pw}
^LL${ll}
^FO15,15^A0N,20,20^FDATM Logistica^FS
^FO15,40^A0N,25,25^FD${trazabilidad}^FS
^FO15,70^A0N,20,20^FDEsp: ${e.nombre}^FS
^FO15,95^A0N,20,20^FDCav: ${b.cavidades}  Vivas: ${b.plantasActuales}^FS
^FO15,120^A0N,20,20^FDEtapa: ${b.etapa || 'En proceso'}^FS
^FO${pw - 120},20^BQN,2,3^FDQA,${qrUrl}^FS
^XZ
      `.trim();
      setZplCode(code);
    } else {
      const m = mesones.find(x => x.id === idMeson);
      const v = m ? viveros.find(x => x.id === m.idVivero) : null;
      if (!m || !v) return;

      const qrUrl = `${baseUrl}/#/trazabilidad?mesonId=${encodeURIComponent(m.id)}`;

      const code = `
^XA
^PW${pw}
^LL${ll}
^FO15,15^A0N,20,20^FDATM Logistica^FS
^FO15,40^A0N,30,30^FD${m.nombre}^FS
^FO15,80^A0N,20,20^FDCodigo: ${m.codigoUnico}^FS
^FO15,105^A0N,20,20^FDVivero: ${v.nombre}^FS
^FO15,130^A0N,20,20^FDCap: ${m.capacidadBandejas} bandejas^FS
^FO${pw - 120},20^BQN,2,3^FDQA,${qrUrl}^FS
^XZ
      `.trim();
      setZplCode(code);
    }
  };

  const handlePrintZebra = () => {
    if (!zplCode) {
      alert("Genere la etiqueta primero.");
      return;
    }
    alert(`Enviando código ZPL a impresora Zebra predeterminada...\n\n${zplCode}`);
  };

  const handlePrintLocal = () => {
    if (!zplCode) {
      alert("Genere la etiqueta primero.");
      return;
    }
    window.print();
  };

  // Preview Data Setup
  const selectedBandeja = tipoEtiqueta === 'BANDEJA' ? bandejas.find(b => b.id === idBandeja) : null;
  const selectedLote = selectedBandeja ? lotes.find(l => l.id === selectedBandeja.idLote) : null;
  const selectedEspecie = selectedLote ? especies.find(v => v.id === selectedLote.idEspecie) : null;
  
  const selectedMeson = tipoEtiqueta === 'MESON' ? mesones.find(m => m.id === idMeson) : null;
  const selectedVivero = selectedMeson ? viveros.find(v => v.id === selectedMeson.idVivero) : null;

  return (
    <div className="space-y-6 print:space-y-0 print:m-0 print:p-0">
      <style type="text/css" media="print">
        {`
          @page { size: ${anchoMm}mm ${altoMm}mm; margin: 0; }
          body { -webkit-print-color-adjust: exact; print-color-adjust: exact; background: white; }
        `}
      </style>

      <header className="mb-8 print:hidden">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Impresión de Etiquetas</h1>
        <p className="text-slate-500 mt-1">Generación dinámica de códigos ZPL para etiquetas con QR.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 print:hidden">
        
        {/* Columna Izquierda: Configuración y Selección */}
        <div className="lg:col-span-5 space-y-6">
          
          <div className="bg-surface border border-border p-6 rounded-2xl shadow-sm space-y-5">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Settings className="w-5 h-5 text-primary" /> Configuración de Etiqueta
            </h2>
            <div className="flex bg-slate-100 p-1 rounded-lg">
              <button
                className={`flex-1 py-2 text-sm font-bold rounded-md transition-colors flex items-center justify-center gap-2 ${tipoEtiqueta === 'BANDEJA' ? 'bg-white shadow-sm text-primary' : 'text-slate-500 hover:text-slate-700'}`}
                onClick={() => { setTipoEtiqueta('BANDEJA'); setZplCode(''); }}
              >
                <Layers className="w-4 h-4" /> Bandejas
              </button>
              <button
                className={`flex-1 py-2 text-sm font-bold rounded-md transition-colors flex items-center justify-center gap-2 ${tipoEtiqueta === 'MESON' ? 'bg-white shadow-sm text-primary' : 'text-slate-500 hover:text-slate-700'}`}
                onClick={() => { setTipoEtiqueta('MESON'); setZplCode(''); }}
              >
                <SquareStack className="w-4 h-4" /> Mesones
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">Ancho (mm)</label>
                <input 
                  type="number" value={anchoMm} onChange={e => { setAnchoMm(Number(e.target.value)); setZplCode(''); }}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-4 py-2 text-slate-900 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">Alto (mm)</label>
                <input 
                  type="number" value={altoMm} onChange={e => { setAltoMm(Number(e.target.value)); setZplCode(''); }}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-4 py-2 text-slate-900 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </div>
            </div>
          </div>

          <div className="bg-surface border border-border p-6 rounded-2xl shadow-sm space-y-6">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Tags className="w-5 h-5 text-primary" /> Seleccionar Origen
            </h2>

            {tipoEtiqueta === 'BANDEJA' ? (
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">Bandeja a Etiquetar</label>
                <select 
                  value={idBandeja}
                  onChange={e => { setIdBandeja(e.target.value); setZplCode(''); }}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-4 py-2 text-slate-900 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                >
                  <option value="">Seleccione bandeja...</option>
                  {bandejas
                    .filter(b => lotes.find(l => l.id === b.idLote) && especies.find(e => e.id === lotes.find(l => l.id === b.idLote)?.idEspecie))
                    .map(b => {
                      const lote = lotes.find(l => l.id === b.idLote)!;
                      const especie = especies.find(e => e.id === lote.idEspecie)!;
                      return <option key={b.id} value={b.id}>{getTrazabilidad(b, lote, especie)}</option>;
                    })}
                </select>
              </div>
            ) : (
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">Mesón a Etiquetar</label>
                <select 
                  value={idMeson}
                  onChange={e => { setIdMeson(e.target.value); setZplCode(''); }}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-4 py-2 text-slate-900 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                >
                  <option value="">Seleccione mesón...</option>
                  {viveros.map(v => (
                    <optgroup key={v.id} label={v.nombre}>
                      {mesones.filter(m => m.idVivero === v.id).map(m => (
                        <option key={m.id} value={m.id}>{m.codigoUnico} - {m.nombre}</option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
            )}

            <button 
              onClick={generateZPL}
              disabled={tipoEtiqueta === 'BANDEJA' ? !idBandeja : !idMeson}
              className="w-full flex items-center justify-center gap-2 bg-slate-900 text-white px-4 py-3 rounded-lg font-medium hover:bg-slate-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Code className="w-5 h-5" /> Generar Código ZPL
            </button>
          </div>

        </div>

        {/* Columna Derecha: Previsualización */}
        <div className="lg:col-span-7 bg-surface border border-border p-6 rounded-2xl shadow-sm space-y-6 flex flex-col">
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            Previsualización de Etiqueta ({anchoMm}x{altoMm}mm)
          </h2>

          <div className="flex-1 flex flex-col items-center justify-center bg-slate-100 rounded-xl border border-dashed border-slate-300 p-8 min-h-[350px]">
            {(!selectedBandeja && tipoEtiqueta === 'BANDEJA') || (!selectedMeson && tipoEtiqueta === 'MESON') ? (
              <p className="text-slate-400 text-center font-medium">Seleccione el origen y genere el código para visualizar.</p>
            ) : (
              <div 
                className="bg-white border-2 border-slate-800 shadow-xl flex justify-between relative overflow-hidden"
                style={{ 
                  aspectRatio: `${anchoMm}/${altoMm}`,
                  width: '100%',
                  maxWidth: '400px'
                }}
              >
                <div className="absolute inset-0 p-[5%] flex justify-between">
                  {tipoEtiqueta === 'BANDEJA' && selectedBandeja && selectedLote && selectedEspecie && (
                    <div className="flex flex-col justify-between h-full w-[70%]">
                      <h3 className="font-bold text-[clamp(8px,2.5cqw,14px)] text-slate-900">ATM Logistica</h3>
                      <p className="font-black text-[clamp(12px,4cqw,20px)] text-slate-900 leading-tight">
                        {getTrazabilidad(selectedBandeja, selectedLote, selectedEspecie)}
                      </p>
                      <p className="text-[clamp(10px,3cqw,16px)] text-slate-800 font-medium truncate">Esp: {selectedEspecie.nombre}</p>
                      <p className="text-[clamp(10px,3cqw,16px)] text-slate-800">Cav: {selectedBandeja.cavidades} V: {selectedBandeja.plantasActuales}</p>
                      <p className="text-[clamp(8px,2.5cqw,14px)] text-slate-600 font-medium">Etapa: {selectedBandeja.etapa || 'En proceso'}</p>
                    </div>
                  )}
                  {tipoEtiqueta === 'MESON' && selectedMeson && selectedVivero && (
                    <div className="flex flex-col justify-between h-full w-[70%]">
                      <h3 className="font-bold text-[clamp(8px,2.5cqw,14px)] text-slate-900">ATM Logistica</h3>
                      <p className="font-black text-[clamp(14px,5cqw,24px)] text-slate-900 leading-tight">
                        {selectedMeson.nombre}
                      </p>
                      <p className="text-[clamp(10px,3cqw,16px)] text-slate-800 font-medium">Cod: {selectedMeson.codigoUnico}</p>
                      <p className="text-[clamp(10px,3cqw,16px)] text-slate-800 truncate">Vivero: {selectedVivero.nombre}</p>
                      <p className="text-[clamp(10px,3cqw,16px)] text-slate-600 font-medium">Cap: {selectedMeson.capacidadBandejas} bandejas</p>
                    </div>
                  )}
                  <div className="flex flex-col items-end justify-start w-[30%]">
                    <div className="w-full aspect-square relative max-w-[80px]">
                      {tipoEtiqueta === 'BANDEJA' && selectedBandeja && selectedLote && selectedEspecie && (
                        <QRCode value={`${getBaseUrl()}/#/trazabilidad?id=${encodeURIComponent(getTrazabilidad(selectedBandeja, selectedLote, selectedEspecie))}`} size={256} style={{ width: '100%', height: '100%' }} level="L" />
                      )}
                      {tipoEtiqueta === 'MESON' && selectedMeson && (
                        <QRCode value={`${getBaseUrl()}/#/trazabilidad?mesonId=${encodeURIComponent(selectedMeson.id)}`} size={256} style={{ width: '100%', height: '100%' }} level="L" />
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="flex gap-4">
            <button 
              onClick={() => setShowZpl(!showZpl)}
              disabled={!zplCode}
              className="w-1/3 flex items-center justify-center gap-2 bg-slate-100 text-slate-700 py-3 rounded-xl font-medium hover:bg-slate-200 transition-colors disabled:opacity-50"
            >
              <Code className="w-5 h-5" /> {showZpl ? 'Ocultar' : 'ZPL'}
            </button>
            <button onClick={handlePrintZebra} className="w-1/3 bg-primary text-white py-3 rounded-xl font-bold hover:bg-primary/90 transition-colors shadow-sm flex items-center justify-center gap-2">
                <Printer className="w-5 h-5" /> Zebra
              </button>
              <button onClick={handlePrintLocal} className="w-1/3 bg-slate-800 text-white py-3 rounded-xl font-bold hover:bg-slate-700 transition-colors shadow-sm flex items-center justify-center gap-2">
                <Printer className="w-5 h-5" /> Local
              </button>
          </div>
        </div>
      </div>

      {zplCode && showZpl && (
        <div className="bg-slate-900 rounded-xl p-6 relative group mt-8 shadow-md print:hidden">
          <p className="text-xs text-slate-400 mb-2 font-medium uppercase tracking-wider">Código Generado (ZPL II)</p>
          <pre className="text-primary font-mono text-sm overflow-x-auto whitespace-pre-wrap break-all">
            {zplCode}
          </pre>
        </div>
      )}

      {/* Representación visual Oculta para impresión estándar */}
      <div className="hidden print:block print:fixed print:top-0 print:left-0 bg-white text-black p-0 m-0 z-50" style={{ width: `${anchoMm}mm`, height: `${altoMm}mm`, overflow: 'hidden' }}>
        <div style={{ position: 'relative', width: '100%', height: '100%', boxSizing: 'border-box', padding: '2mm' }}>
          {tipoEtiqueta === 'BANDEJA' && selectedBandeja && selectedLote && selectedEspecie && (
            <>
              <div style={{ fontSize: '8px', fontWeight: 'bold' }}>ATM Logistica</div>
              <div style={{ fontSize: '12px', fontWeight: 'bold', marginTop: '1mm' }}>{getTrazabilidad(selectedBandeja, selectedLote, selectedEspecie)}</div>
              <div style={{ fontSize: '8px', marginTop: '1mm' }}>Esp: {selectedEspecie.nombre}</div>
              <div style={{ fontSize: '8px', marginTop: '0.5mm' }}>Cav: {selectedBandeja.cavidades} Vivas: {selectedBandeja.plantasActuales}</div>
              <div style={{ fontSize: '8px', marginTop: '0.5mm' }}>Etapa: {selectedBandeja.etapa || 'En proceso'}</div>
              
              <div style={{ position: 'absolute', right: '1mm', top: '2mm', width: '15mm', height: '15mm' }}>
                <QRCode value={`${getBaseUrl()}/#/trazabilidad?id=${encodeURIComponent(getTrazabilidad(selectedBandeja, selectedLote, selectedEspecie))}`} size={256} style={{ width: '100%', height: '100%' }} level="L" />
              </div>
            </>
          )}
          {tipoEtiqueta === 'MESON' && selectedMeson && selectedVivero && (
            <>
              <div style={{ fontSize: '8px', fontWeight: 'bold' }}>ATM Logistica</div>
              <div style={{ fontSize: '14px', fontWeight: 'bold', marginTop: '1mm' }}>{selectedMeson.nombre}</div>
              <div style={{ fontSize: '8px', marginTop: '1mm' }}>Cod: {selectedMeson.codigoUnico}</div>
              <div style={{ fontSize: '8px', marginTop: '0.5mm' }}>Vivero: {selectedVivero.nombre}</div>
              <div style={{ fontSize: '8px', marginTop: '0.5mm' }}>Cap: {selectedMeson.capacidadBandejas} bandejas</div>
              
              <div style={{ position: 'absolute', right: '1mm', top: '2mm', width: '15mm', height: '15mm' }}>
                <QRCode value={`${getBaseUrl()}/#/trazabilidad?mesonId=${encodeURIComponent(selectedMeson.id)}`} size={256} style={{ width: '100%', height: '100%' }} level="L" />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
