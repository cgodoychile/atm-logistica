import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Html5QrcodeScanner, Html5QrcodeScanType } from 'html5-qrcode';
import { X, Camera, Keyboard, QrCode, ArrowRightLeft, Skull, Info, Edit, Box } from 'lucide-react';
import { toast } from 'react-hot-toast';

interface GlobalScannerModalProps {
  onClose: () => void;
}

export default function GlobalScannerModal({ onClose }: GlobalScannerModalProps) {
  const [scannedCode, setScannedCode] = useState<string | null>(null);
  const [manualCode, setManualCode] = useState('');
  const [isCameraMode, setIsCameraMode] = useState(true);
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);

  // Reproducir sonido al escanear
  const playBeep = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(800, audioCtx.currentTime);
      gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      oscillator.start();
      setTimeout(() => oscillator.stop(), 100);
    } catch (e) {
      // Ignorar si falla el audio
    }
  };

  const parseScannedCode = (text: string) => {
    let code = text;
    if (code.includes('?id=')) {
      code = code.split('?id=')[1].split('&')[0];
    } else if (code.includes('?mesonId=')) {
      code = code.split('?mesonId=')[1].split('&')[0];
    }
    
    try {
      code = decodeURIComponent(code);
    } catch(e) {}
    
    // Extract tray code if it's a full trazabilidad string (e.g. L1-2026-001-ACAE-26-S26-BND-015 -> BND-015)
    const match = code.match(/-S\d+-(.+)$/);
    if (match && match[1]) {
      code = match[1];
    }
    
    return code.trim().toUpperCase();
  };

  useEffect(() => {
    if (isCameraMode && !scannedCode) {
      // Iniciar el escáner HTML5
      scannerRef.current = new Html5QrcodeScanner(
        "reader",
        { 
          fps: 30, 
          qrbox: { width: 250, height: 250 },
          aspectRatio: 1.0,
          supportedScanTypes: [Html5QrcodeScanType.SCAN_TYPE_CAMERA],
          rememberLastUsedCamera: false,
          videoConstraints: {
            facingMode: { ideal: "environment" },
            width: { ideal: 1280 },
            height: { ideal: 720 }
          }
        },
        false
      );

      scannerRef.current.render(
        (decodedText) => {
          playBeep();
          setScannedCode(parseScannedCode(decodedText));
          if (scannerRef.current) {
            scannerRef.current.clear().catch(console.error);
          }
        },
        (_error) => {
          // Ignore parse errors, they are spammy when no code is visible
        }
      );
    }

    return () => {
      if (scannerRef.current) {
        scannerRef.current.clear().catch(console.error);
      }
    };
  }, [isCameraMode, scannedCode]);

  useEffect(() => {
    if (!isCameraMode && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isCameraMode]);

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (manualCode.trim()) {
      setScannedCode(parseScannedCode(manualCode));
    } else {
      toast.error('Ingrese un código válido');
    }
  };

  const handleAction = (route: string) => {
    if (!scannedCode) return;
    navigate(route);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
        
        {/* Header */}
        <div className="bg-slate-900 px-6 py-4 flex items-center justify-between">
          <h2 className="text-white font-bold text-lg flex items-center gap-2">
            <QrCode className="w-5 h-5 text-primary" />
            Escáner de Bandejas
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6 max-h-[85vh] overflow-y-auto">
          {!scannedCode ? (
            <div className="space-y-6">
              {/* Toggle Mode */}
              <div className="flex bg-slate-100 p-1 rounded-lg">
                <button
                  onClick={() => setIsCameraMode(true)}
                  className={`flex-1 flex items-center justify-center gap-2 py-2 text-sm font-medium rounded-md transition-all ${isCameraMode ? 'bg-white shadow text-primary' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  <Camera className="w-4 h-4" /> Cámara
                </button>
                <button
                  onClick={() => setIsCameraMode(false)}
                  className={`flex-1 flex items-center justify-center gap-2 py-2 text-sm font-medium rounded-md transition-all ${!isCameraMode ? 'bg-white shadow text-primary' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  <Keyboard className="w-4 h-4" /> Manual / Pistola
                </button>
              </div>

              {isCameraMode ? (
                <div className="rounded-xl overflow-hidden bg-black aspect-square flex items-center justify-center relative">
                  <div id="reader" className="w-full h-full text-white [&>div]:!border-none [&_video]:!object-cover" />
                </div>
              ) : (
                <div className="py-8">
                  <form onSubmit={handleManualSubmit} className="space-y-4">
                    <p className="text-sm text-slate-500 text-center">
                      Conecta la pistola escáner y escanea, o escribe el código manualmente y presiona Enter.
                    </p>
                    <div className="relative">
                      <Box className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                      <input
                        ref={inputRef}
                        type="text"
                        value={manualCode}
                        onChange={(e) => setManualCode(e.target.value)}
                        placeholder="Ej. BAN-12345"
                        className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary focus:border-primary transition-all font-mono text-center text-lg"
                        autoFocus
                      />
                    </div>
                    <button type="submit" className="w-full py-3 bg-primary text-slate-900 font-bold rounded-xl hover:bg-primary/90 transition-colors">
                      Buscar Código
                    </button>
                  </form>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-300">
              <div className="text-center">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <QrCode className="w-8 h-8 text-green-600" />
                </div>
                <h3 className="text-slate-500 text-sm font-medium uppercase tracking-wider mb-1">Código Identificado</h3>
                <p className="text-2xl font-black text-slate-900 font-mono tracking-tight">{scannedCode}</p>
                <button 
                  onClick={() => { setScannedCode(null); setManualCode(''); }}
                  className="text-primary text-sm font-bold hover:underline mt-2 inline-block"
                >
                  Volver a escanear
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-6">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest text-center mb-2">¿Qué deseas hacer?</h4>
                
                <button onClick={() => handleAction(`/bandejas?bandejaId=${scannedCode}&action=edit`)} className="flex items-center gap-4 p-4 rounded-xl border border-slate-200 hover:border-blue-400 hover:bg-blue-50 transition-all text-left group">
                  <div className="w-10 h-10 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Edit className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-bold text-slate-900">Modificar Bandeja</p>
                    <p className="text-xs text-slate-500">Editar estado, cantidad o tipo.</p>
                  </div>
                </button>

                <button onClick={() => handleAction(`/movimientos?bandejaId=${scannedCode}&action=new`)} className="flex items-center gap-4 p-4 rounded-xl border border-slate-200 hover:border-purple-400 hover:bg-purple-50 transition-all text-left group">
                  <div className="w-10 h-10 rounded-lg bg-purple-100 text-purple-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <ArrowRightLeft className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-bold text-slate-900">Registrar Movimiento</p>
                    <p className="text-xs text-slate-500">Mover a otro mesón o invernadero.</p>
                  </div>
                </button>

                <button onClick={() => handleAction(`/mortalidad?bandejaId=${scannedCode}&action=new`)} className="flex items-center gap-4 p-4 rounded-xl border border-slate-200 hover:border-red-400 hover:bg-red-50 transition-all text-left group">
                  <div className="w-10 h-10 rounded-lg bg-red-100 text-red-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Skull className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-bold text-slate-900">Registrar Mortalidad</p>
                    <p className="text-xs text-slate-500">Dar de baja plantas de esta bandeja.</p>
                  </div>
                </button>

                <button onClick={() => handleAction(`/scanner?id=${scannedCode}`)} className="flex items-center gap-4 p-4 rounded-xl border border-slate-200 hover:border-teal-400 hover:bg-teal-50 transition-all text-left group">
                  <div className="w-10 h-10 rounded-lg bg-teal-100 text-teal-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Info className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-bold text-slate-900">Ver Trazabilidad</p>
                    <p className="text-xs text-slate-500">Ver el historial completo de la bandeja.</p>
                  </div>
                </button>

              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
