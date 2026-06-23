import { useState, useEffect } from 'react';
import { Tags, Printer, Code } from 'lucide-react';
import QRCode from 'react-qr-code';
import { viveroService, type Bandeja, type Lote, type Especie } from '../../lib/api/viveroService';

export default function Etiquetas() {
  const [bandejas, setBandejas] = useState<Bandeja[]>([]);
  const [lotes, setLotes] = useState<Lote[]>([]);
  const [especies, setEspecies] = useState<Especie[]>([]);
  
  // Selection
  const [idBandeja, setIdBandeja] = useState('');
  const [zplCode, setZplCode] = useState('');
  const [showZpl, setShowZpl] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const [bandData, lotesData, espData] = await Promise.all([
      viveroService.getBandejas(),
      viveroService.getLotes(),
      viveroService.getEspecies()
    ]);
    setBandejas(bandData);
    setLotes(lotesData);
    setEspecies(espData);
  };

  const selectedBandeja = bandejas.find(b => b.id === idBandeja);
  const selectedLote = selectedBandeja ? lotes.find(l => l.id === selectedBandeja.idLote) : null;
  const selectedEspecie = selectedLote ? especies.find(v => v.id === selectedLote.idEspecie) : null;

  const generateZPL = () => {
    if (!selectedBandeja || !selectedLote || !selectedEspecie) return;

    const sigla = selectedEspecie.sigla || '???';
    const shortYear = (selectedLote.ano?.toString() || '').substring(2, 4);
    const trazabilidad = `${selectedLote.numeroLote || 'L?'}-${sigla}-${shortYear}-S${selectedLote.semana || '?'}-${selectedBandeja.codigoBandeja || 'S/C'}`;

    // QR URL Dinámica con protección para localhost
    const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    const baseUrl = isLocalhost 
      ? 'https://cgodoychile.github.io/atm-logistica' 
      : `${window.location.origin}${window.location.pathname.split('/etiquetas')[0]}`;
    
    const qrUrl = `${baseUrl}/trazabilidad?id=${encodeURIComponent(trazabilidad)}`;

    // Etiqueta 50x25mm a 203 DPI = Ancho ~400 puntos, Alto ~200 puntos
    // Reduje la magnificación del QR de 4 a 3 (^BQN,2,3) para asegurar que quepa toda la URL
    const code = `
^XA
^PW400
^LL200
^FO15,15^A0N,20,20^FDATM Logistica^FS
^FO15,40^A0N,25,25^FD${trazabilidad}^FS
^FO15,70^A0N,20,20^FDEsp: ${selectedEspecie.nombre}^FS
^FO15,95^A0N,20,20^FDCav: ${selectedBandeja.cavidades}  Vivas: ${selectedBandeja.plantasActuales}^FS
^FO15,120^A0N,20,20^FDEtapa: ${selectedBandeja.etapa || 'En proceso'}^FS
^FO250,20^BQN,2,3^FDQA,${qrUrl}^FS
^XZ
    `.trim();

    setZplCode(code);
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

  const getTrazabilidad = (bandeja: Bandeja, lote: Lote, especie: Especie) => {
    const sigla = especie.sigla || '???';
    const shortYear = (lote.ano?.toString() || '').substring(2, 4);
    return `${lote.numeroLote || 'L?'}-${sigla}-${shortYear}-S${lote.semana || '?'}-${bandeja.codigoBandeja || 'S/C'}`;
  };

  return (
    <div className="space-y-6">
      <header className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Impresión de Etiquetas</h1>
        <p className="text-slate-500 mt-1">Generación de códigos ZPL para etiquetas 50x25mm con QR.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Selector y Controles */}
        <div className="bg-surface border border-border p-6 rounded-2xl shadow-sm space-y-6">
          <h2 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2">
            <Tags className="w-5 h-5 text-primary" /> Seleccionar Origen
          </h2>

          <div>
            <label className="block text-sm font-medium text-slate-600 mb-1">Bandeja a Etiquetar</label>
            <select 
              value={idBandeja}
              onChange={e => {
                setIdBandeja(e.target.value);
                setZplCode(''); // reset
              }}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-4 py-2 text-slate-900 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
            >
              <option value="">Seleccione bandeja...</option>
              {bandejas
                .filter(b => {
                  const lote = lotes.find(l => l.id === b.idLote);
                  return lote && especies.find(e => e.id === lote.idEspecie);
                })
                .map(b => {
                  const lote = lotes.find(l => l.id === b.idLote)!;
                  const especie = especies.find(e => e.id === lote.idEspecie)!;
                  const tz = getTrazabilidad(b, lote, especie);
                  return (
                    <option key={b.id} value={b.id}>{tz}</option>
                  );
                })}
            </select>
          </div>

          <button 
            onClick={generateZPL}
            disabled={!idBandeja}
            className="w-full flex items-center justify-center gap-2 bg-slate-900 text-white px-4 py-3 rounded-lg font-medium hover:bg-slate-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Code className="w-5 h-5" /> Generar Código ZPL
          </button>
        </div>

        {/* Previsualización */}
        <div className="bg-surface border border-border p-6 rounded-2xl shadow-sm space-y-6 flex flex-col">
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            Previsualización de Etiqueta (50x25mm)
          </h2>

          <div className="flex-1 flex flex-col items-center justify-center bg-slate-100 rounded-xl border border-dashed border-slate-300 p-8 min-h-[300px]">
            {!selectedBandeja || !selectedLote || !selectedEspecie ? (
              <p className="text-slate-400 text-center">Seleccione una bandeja y genere el código.</p>
            ) : (
              <div className="bg-white border-2 border-slate-800 p-4 shadow-lg w-full max-w-[320px] h-[160px] flex justify-between">
                <div className="flex flex-col justify-between h-full">
                  <h3 className="font-bold text-sm text-slate-900">ATM Logistica</h3>
                  <p className="font-black text-lg text-slate-900 leading-tight">
                    {getTrazabilidad(selectedBandeja, selectedLote, selectedEspecie)}
                  </p>
                  <p className="text-xs text-slate-800 font-medium truncate max-w-[180px]">Esp: {selectedEspecie.nombre}</p>
                  <p className="text-xs text-slate-800">Cav: {selectedBandeja.cavidades} V: {selectedBandeja.plantasActuales}</p>
                  <p className="text-[10px] text-slate-600 font-medium">Etapa: {selectedBandeja.etapa || 'En proceso'}</p>
                </div>
                <div className="flex flex-col items-center justify-center">
                  <QRCode 
                    value={(() => {
                      const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
                      const baseUrl = isLocalhost ? 'https://cgodoychile.github.io/atm-logistica' : `${window.location.origin}${window.location.pathname.split('/etiquetas')[0]}`;
                      return `${baseUrl}/trazabilidad?id=${encodeURIComponent(getTrazabilidad(selectedBandeja, selectedLote, selectedEspecie))}`;
                    })()}
                    size={72} 
                    level="L" 
                  />
                </div>
              </div>
            )}
          </div>

          <div className="flex gap-4">
            <button 
              onClick={() => setShowZpl(!showZpl)}
              disabled={!zplCode}
              className="w-full flex items-center justify-center gap-2 bg-slate-100 text-slate-700 px-4 py-2 rounded-lg font-medium hover:bg-slate-200 transition-colors disabled:opacity-50"
            >
              <Code className="w-4 h-4" /> {showZpl ? 'Ocultar ZPL' : 'Ver ZPL'}
            </button>
            <button onClick={handlePrintZebra} className="w-full bg-primary text-white py-3 rounded-xl font-bold hover:bg-primary/90 transition-colors shadow-sm flex items-center justify-center gap-2">
                <Printer className="w-5 h-5" /> Enviar a Zebra
              </button>
              <button onClick={handlePrintLocal} className="w-full bg-slate-800 text-white py-3 rounded-xl font-bold hover:bg-slate-700 transition-colors shadow-sm flex items-center justify-center gap-2">
                <Printer className="w-5 h-5" /> Imprimir Local / Red
              </button>
          </div>
        </div>
      </div>

      {zplCode && showZpl && (
        <div className="bg-slate-900 rounded-xl p-6 relative group mt-8 shadow-md">
          <p className="text-xs text-slate-400 mb-2 font-medium uppercase tracking-wider">Código Generado (ZPL II)</p>
          <pre className="text-primary font-mono text-sm overflow-x-auto whitespace-pre-wrap break-all">
            {zplCode}
          </pre>
        </div>
      )}
      {/* Representación visual Oculta para impresión estándar */}
      <div className="hidden print:block absolute top-0 left-0 w-full h-full bg-white text-black p-0 m-0">
        <div style={{ width: '50mm', height: '25mm', border: '1px solid black', padding: '2mm', boxSizing: 'border-box', overflow: 'hidden', position: 'relative' }}>
          {selectedBandeja && selectedLote && selectedEspecie && (
            <>
              <div style={{ fontSize: '6px', fontWeight: 'bold' }}>ATM Logistica</div>
              <div style={{ fontSize: '10px', fontWeight: 'bold', marginTop: '1mm' }}>{getTrazabilidad(selectedBandeja, selectedLote, selectedEspecie)}</div>
              <div style={{ fontSize: '6px', marginTop: '1mm' }}>Esp: {selectedEspecie.nombre}</div>
              <div style={{ fontSize: '6px', marginTop: '0.5mm' }}>Cav: {selectedBandeja.cavidades} Vivas: {selectedBandeja.plantasActuales}</div>
              <div style={{ fontSize: '6px', marginTop: '0.5mm' }}>Etapa: {selectedBandeja.etapa || 'En proceso'}</div>
              
              <div style={{ position: 'absolute', right: '1mm', top: '2mm' }}>
                <QRCode 
                  value={(() => {
                    const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
                    const baseUrl = isLocalhost ? 'https://cgodoychile.github.io/atm-logistica' : `${window.location.origin}${window.location.pathname.split('/etiquetas')[0]}`;
                    return `${baseUrl}/trazabilidad?id=${encodeURIComponent(getTrazabilidad(selectedBandeja, selectedLote, selectedEspecie))}`;
                  })()}
                  size={50} 
                  level="L"
                />
              </div>
            </>
          )}
        </div>
      </div>

    </div>
  );
}
