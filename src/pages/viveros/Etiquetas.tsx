import { useState, useEffect } from 'react';
import { Tags, Printer, Code, QrCode } from 'lucide-react';
import { viveroService, type Bandeja, type Lote, type Variedad } from '../../lib/api/viveroService';

export default function Etiquetas() {
  const [bandejas, setBandejas] = useState<Bandeja[]>([]);
  const [lotes, setLotes] = useState<Lote[]>([]);
  const [variedades, setVariedades] = useState<Variedad[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Selection
  const [idBandeja, setIdBandeja] = useState('');
  const [zplCode, setZplCode] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    const [bandData, lotesData, varData] = await Promise.all([
      viveroService.getBandejas(),
      viveroService.getLotes(),
      viveroService.getVariedades()
    ]);
    setBandejas(bandData);
    setLotes(lotesData);
    setVariedades(varData);
    setLoading(false);
  };

  const selectedBandeja = bandejas.find(b => b.id === idBandeja);
  const selectedLote = selectedBandeja ? lotes.find(l => l.id === selectedBandeja.idLote) : null;
  const selectedVariedad = selectedLote ? variedades.find(v => v.id === selectedLote.idVariedad) : null;

  const generateZPL = () => {
    if (!selectedBandeja || !selectedLote || !selectedVariedad) return;

    // Generar un código ZPL de ejemplo real simulado
    const code = `
^XA
^PW600
^LL400
^FO50,50^A0N,40,40^FDATM Logistica Forestal^FS
^FO50,110^A0N,30,30^FDLote: ${selectedLote.id}^FS
^FO50,160^A0N,30,30^FDVariedad: ${selectedVariedad.nombre}^FS
^FO50,210^A0N,25,25^FDEspecie: ${selectedVariedad.especie}^FS
^FO50,260^A0N,25,25^FDFecha: ${selectedLote.fechaSiembra}^FS
^FO50,310^A0N,25,25^FDBandeja: ${selectedBandeja.id}^FS
^FO400,100^BQN,2,6^FDQA,${selectedBandeja.id}^FS
^XZ
    `.trim();

    setZplCode(code);
  };

  const handlePrint = () => {
    if (!zplCode) {
      alert("Genere la etiqueta primero.");
      return;
    }
    // Mock print to Zebra
    alert(`Enviando código ZPL a impresora Zebra predeterminada...\n\n${zplCode}`);
  };

  return (
    <div className="space-y-6">
      <header className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Impresión de Etiquetas</h1>
        <p className="text-slate-500 mt-1">Generación de códigos ZPL para impresoras Zebra de terreno.</p>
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
              {bandejas.map(b => (
                <option key={b.id} value={b.id}>{b.id} (Lote: {b.idLote})</option>
              ))}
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
            Previsualización de Ticket
          </h2>

          <div className="flex-1 flex flex-col items-center justify-center bg-slate-100 rounded-xl border border-dashed border-slate-300 p-8 min-h-[300px]">
            {!selectedBandeja || !selectedLote || !selectedVariedad ? (
              <p className="text-slate-400 text-center">Seleccione una bandeja y genere el código para ver la previsualización.</p>
            ) : (
              <div className="bg-white border-2 border-slate-800 p-6 shadow-lg w-full max-w-[400px] flex justify-between aspect-[3/2]">
                <div className="flex flex-col">
                  <h3 className="font-black text-xl mb-3 text-slate-900">ATM Forestal</h3>
                  <p className="text-sm font-bold text-slate-800">Lote: {selectedLote.id}</p>
                  <p className="text-sm text-slate-800">Var: {selectedVariedad.nombre}</p>
                  <p className="text-sm text-slate-800">Esp: {selectedVariedad.especie}</p>
                  <p className="text-sm text-slate-800">Fech: {selectedLote.fechaSiembra}</p>
                  <p className="text-sm font-bold mt-auto text-slate-900">ID: {selectedBandeja.id}</p>
                </div>
                <div className="flex flex-col items-center justify-center border-l-2 border-dashed border-slate-300 pl-4">
                  <QrCode className="w-24 h-24 text-slate-900" />
                </div>
              </div>
            )}
          </div>

          <div className="flex gap-4">
            <button 
              onClick={() => setZplCode(zplCode ? '' : '...')}
              disabled={!zplCode}
              className="flex-1 flex items-center justify-center gap-2 bg-slate-100 text-slate-700 px-4 py-2 rounded-lg font-medium hover:bg-slate-200 transition-colors disabled:opacity-50"
            >
              <Code className="w-4 h-4" /> Ver ZPL
            </button>
            <button 
              onClick={handlePrint}
              disabled={!zplCode}
              className="flex-1 flex items-center justify-center gap-2 bg-primary text-white px-4 py-2 rounded-lg font-medium hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              <Printer className="w-4 h-4" /> Enviar a Zebra
            </button>
          </div>
        </div>
      </div>

      {zplCode && (
        <div className="bg-slate-900 rounded-xl p-6 relative group mt-8 shadow-md">
          <p className="text-xs text-slate-400 mb-2 font-medium uppercase tracking-wider">Código Generado (ZPL II)</p>
          <pre className="text-primary font-mono text-sm overflow-x-auto whitespace-pre-wrap break-all">
            {zplCode}
          </pre>
        </div>
      )}
    </div>
  );
}
