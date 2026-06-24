import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { viveroService, type Bandeja, type Lote, type Especie, type Mortalidad, type Mantencion, type Meson, type Vivero } from '../../lib/api/viveroService';
import { ArrowLeft, Leaf, AlertTriangle, CheckCircle2, QrCode, Activity, Scissors, Grid, Server } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../contexts/AuthContext';

export default function Scanner() {
  const [searchParams] = useSearchParams();
  const trazabilidadStr = searchParams.get('id');
  const mesonIdStr = searchParams.get('mesonId');
  const navigate = useNavigate();
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  
  // States for Bandeja view
  const [bandeja, setBandeja] = useState<Bandeja | null>(null);
  const [lote, setLote] = useState<Lote | null>(null);
  const [especie, setEspecie] = useState<Especie | null>(null);
  const [mortalidades, setMortalidades] = useState<Mortalidad[]>([]);
  const [mantenciones, setMantenciones] = useState<Mantencion[]>([]);
  
  // States for Meson view
  const [meson, setMeson] = useState<Meson | null>(null);
  const [vivero, setVivero] = useState<Vivero | null>(null);
  const [bandejasMeson, setBandejasMeson] = useState<Bandeja[]>([]);
  const [lotesGlobal, setLotesGlobal] = useState<Lote[]>([]);
  const [especiesGlobal, setEspeciesGlobal] = useState<Especie[]>([]);

  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (trazabilidadStr || mesonIdStr) {
      loadData();
    } else {
      setLoading(false);
    }
  }, [trazabilidadStr, mesonIdStr]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [bandejasData, lotesData, especiesData, mortData, mantData, mesonesData, viverosData] = await Promise.all([
        viveroService.getBandejas(),
        viveroService.getLotes(),
        viveroService.getEspecies(),
        viveroService.getMortalidad(),
        viveroService.getMantenciones(),
        viveroService.getMesones(),
        viveroService.getViveros()
      ]);

      setLotesGlobal(lotesData);
      setEspeciesGlobal(especiesData);

      if (mesonIdStr) {
        const foundMeson = mesonesData.find(m => m.id === mesonIdStr);
        if (foundMeson) {
          setMeson(foundMeson);
          setVivero(viverosData.find(v => v.id === foundMeson.idVivero) || null);
          setBandejasMeson(bandejasData.filter(b => b.idMeson === foundMeson.id));
        }
      } else if (trazabilidadStr) {
        const parts = trazabilidadStr.split('-');
        const codigoBandeja = parts.length >= 5 ? parts[parts.length - 1] : trazabilidadStr;

        const foundBandeja = bandejasData.find(b => b.codigoBandeja === codigoBandeja || b.id === codigoBandeja);
        if (foundBandeja) {
          setBandeja(foundBandeja);
          const foundLote = lotesData.find(l => l.id === foundBandeja.idLote);
          setLote(foundLote || null);
          if (foundLote) {
            setEspecie(especiesData.find(e => e.id === foundLote.idEspecie) || null);
          }
          
          const mortLote = mortData.filter(m => {
             const band = bandejasData.find(b => b.id === m.idBandeja);
             return band && band.idLote === foundBandeja.idLote;
          });
          setMortalidades(mortLote);
          setMantenciones(mantData.filter(m => m.idBandeja === foundBandeja.id));
        }
      }
    } catch (error: any) {
      toast.error('Error al cargar datos: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRegistrarLimpieza = async () => {
    if (!bandeja || !user) return;
    setIsSubmitting(true);
    try {
      await viveroService.crearMantencion({
        idBandeja: bandeja.id,
        fecha: new Date().toISOString().split('T')[0],
        tipoMantencion: 'Limpieza (Retiro material muerto)',
        usuario: user.nombre,
        observaciones: 'Limpieza registrada vía escáner QR'
      });
      toast.success('Limpieza registrada con éxito');
      loadData();
    } catch (error: any) {
      toast.error('Error: ' + error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return <div className="flex justify-center items-center h-64"><div className="animate-pulse text-primary font-bold">Analizando código...</div></div>;
  }

  if (!trazabilidadStr && !mesonIdStr) {
    return (
      <div className="max-w-lg mx-auto bg-white rounded-2xl shadow-sm border border-slate-200 p-8 text-center mt-10">
        <QrCode className="w-16 h-16 text-slate-300 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-slate-900">Escáner de Trazabilidad</h2>
        <p className="text-slate-500 mt-2">Abre la cámara de tu celular y escanea el código QR de una etiqueta Zebra para ver su información.</p>
      </div>
    );
  }

  // ==== RENDER MESON VIEW ====
  if (mesonIdStr) {
    if (!meson) {
      return (
        <div className="max-w-lg mx-auto bg-white rounded-2xl shadow-sm border border-slate-200 p-8 text-center mt-10">
          <AlertTriangle className="w-16 h-16 text-amber-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-slate-900">Mesón no encontrado</h2>
          <p className="text-slate-500 mt-2">El código escaneado no existe o el mesón fue eliminado.</p>
          <button onClick={() => navigate(-1)} className="mt-6 px-4 py-2 bg-slate-100 rounded-lg text-slate-700 font-medium">Volver</button>
        </div>
      );
    }

    const ocupacion = meson.capacidadBandejas > 0 ? ((bandejasMeson.length / meson.capacidadBandejas) * 100).toFixed(1) : "0";
    
    // Group trays by lot
    const lotesMap: Record<string, { count: number, vivas: number, nombreEspecie: string, numeroLote: string }> = {};
    let totalPlantasVivas = 0;

    bandejasMeson.forEach(b => {
      totalPlantasVivas += Number(b.plantasActuales) || 0;
      if (!lotesMap[b.idLote]) {
        const l = lotesGlobal.find(x => x.id === b.idLote);
        const e = l ? especiesGlobal.find(x => x.id === l.idEspecie) : null;
        lotesMap[b.idLote] = {
          count: 0,
          vivas: 0,
          nombreEspecie: e ? e.nombre : 'Desconocida',
          numeroLote: l ? l.numeroLote : 'S/C'
        };
      }
      lotesMap[b.idLote].count++;
      lotesMap[b.idLote].vivas += Number(b.plantasActuales) || 0;
    });

    const especiesPresentes = Array.from(new Set(Object.values(lotesMap).map(x => x.nombreEspecie)));

    return (
      <div className="max-w-3xl mx-auto space-y-6 pb-20">
        <div className="flex items-center gap-4 mb-6">
          <button onClick={() => navigate(-1)} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
            <ArrowLeft className="w-6 h-6 text-slate-600" />
          </button>
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Trazabilidad de Mesón</h1>
            <p className="text-sm text-slate-500 font-medium">Información y progreso del módulo</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="bg-slate-900 p-6 text-white relative overflow-hidden">
            <div className="absolute top-0 right-0 p-8 opacity-10">
              <Server className="w-32 h-32" />
            </div>
            <div className="relative z-10 flex justify-between items-start">
              <div>
                <p className="text-slate-400 text-sm font-medium mb-1">Identificador de Mesón</p>
                <h2 className="text-3xl font-black tracking-tight">{meson.nombre} <span className="text-lg font-medium text-slate-400 ml-2">({meson.codigoUnico})</span></h2>
              </div>
              <div className="bg-primary/20 text-primary px-3 py-1 rounded-full text-sm font-bold border border-primary/30">
                {vivero ? vivero.nombre : 'Sin invernadero'}
              </div>
            </div>
          </div>
          
          <div className="p-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 flex flex-col justify-center items-center text-center">
              <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">Ocupación</p>
              <p className={`font-black text-3xl mt-2 ${Number(ocupacion) > 90 ? 'text-amber-500' : 'text-primary'}`}>{ocupacion}%</p>
              <div className="w-full bg-slate-200 h-2 rounded-full mt-2 overflow-hidden">
                <div className={`h-full rounded-full ${Number(ocupacion) > 90 ? 'bg-amber-500' : 'bg-primary'}`} style={{ width: `${Math.min(100, Number(ocupacion))}%` }}></div>
              </div>
            </div>
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 flex flex-col justify-center items-center text-center">
              <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">Bandejas</p>
              <p className="font-black text-2xl text-slate-900 mt-2">{bandejasMeson.length} <span className="text-sm text-slate-400">/ {meson.capacidadBandejas}</span></p>
            </div>
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 flex flex-col justify-center items-center text-center">
              <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">Plantas Vivas</p>
              <p className="font-black text-2xl text-slate-900 mt-2">{totalPlantasVivas.toLocaleString()}</p>
            </div>
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 flex flex-col justify-center items-center text-center">
              <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">Especies</p>
              <p className="font-black text-2xl text-slate-900 mt-2">{especiesPresentes.length}</p>
            </div>
          </div>
        </div>

        {/* Especies en el mesón */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex items-center gap-3 bg-slate-50">
            <Leaf className="w-5 h-5 text-emerald-500" />
            <h3 className="text-lg font-bold text-slate-900">Especies Almacenadas</h3>
          </div>
          <div className="p-6 flex flex-wrap gap-2">
            {especiesPresentes.length === 0 ? (
              <p className="text-sm text-slate-500 italic">Mesón vacío</p>
            ) : (
              especiesPresentes.map(esp => (
                <span key={esp} className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-4 py-2 rounded-lg font-bold text-sm flex items-center gap-2">
                  <Leaf className="w-4 h-4" /> {esp}
                </span>
              ))
            )}
          </div>
        </div>

        {/* Lotes Desglose */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex items-center gap-3">
            <Grid className="w-5 h-5 text-indigo-500" />
            <h3 className="text-lg font-bold text-slate-900">Desglose por Lotes</h3>
          </div>
          <div className="p-0">
            {Object.keys(lotesMap).length === 0 ? (
              <div className="p-6 text-sm text-slate-500 italic text-center">No hay bandejas asignadas a este mesón.</div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider">
                    <th className="p-4 font-bold border-b border-slate-200">Lote</th>
                    <th className="p-4 font-bold border-b border-slate-200">Especie</th>
                    <th className="p-4 font-bold border-b border-slate-200 text-right">Bandejas</th>
                    <th className="p-4 font-bold border-b border-slate-200 text-right">Plantas Vivas</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {Object.values(lotesMap).map((item, index) => (
                    <tr key={index} className="hover:bg-slate-50 transition-colors">
                      <td className="p-4 font-bold text-slate-900">{item.numeroLote}</td>
                      <td className="p-4 text-slate-600 font-medium flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-emerald-500"></div> {item.nombreEspecie}
                      </td>
                      <td className="p-4 text-slate-900 font-bold text-right">{item.count}</td>
                      <td className="p-4 text-primary font-black text-right">{item.vivas.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ==== RENDER BANDEJA VIEW ====
  if (!bandeja || !lote || !especie) {
    return (
      <div className="max-w-lg mx-auto bg-white rounded-2xl shadow-sm border border-slate-200 p-8 text-center mt-10">
        <AlertTriangle className="w-16 h-16 text-amber-500 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-slate-900">Bandeja no encontrada</h2>
        <p className="text-slate-500 mt-2">El código escaneado ({trazabilidadStr}) no existe o fue eliminado del sistema.</p>
        <button onClick={() => navigate(-1)} className="mt-6 px-4 py-2 bg-slate-100 rounded-lg text-slate-700 font-medium">Volver</button>
      </div>
    );
  }

  const totalMuertes = mortalidades.reduce((acc, curr) => acc + curr.cantidad, 0);
  const mortalidadPorcentaje = lote.cantidadInicial > 0 ? ((totalMuertes / lote.cantidadInicial) * 100).toFixed(1) : "0";
  const sobrevivencia = (100 - parseFloat(mortalidadPorcentaje)).toFixed(1);

  const causas = mortalidades.reduce((acc, curr) => {
    acc[curr.tipoMuerte] = (acc[curr.tipoMuerte] || 0) + curr.cantidad;
    return acc;
  }, {} as Record<string, number>);

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-20">
      <div className="flex items-center gap-4 mb-6">
        <button onClick={() => navigate(-1)} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
          <ArrowLeft className="w-6 h-6 text-slate-600" />
        </button>
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Trazabilidad</h1>
          <p className="text-sm text-slate-500 font-medium">{trazabilidadStr}</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="bg-slate-900 p-6 text-white relative">
          <div className="flex justify-between items-start relative z-10">
            <div>
              <p className="text-slate-400 text-sm font-medium mb-1">Identificador de Bandeja</p>
              <h2 className="text-3xl font-black tracking-tight">{bandeja.codigoBandeja}</h2>
            </div>
            <div className="bg-primary/20 text-primary px-3 py-1 rounded-full text-sm font-bold border border-primary/30">
              {bandeja.etapa || 'En proceso'}
            </div>
          </div>
        </div>
        <div className="p-6 grid grid-cols-2 gap-4">
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
            <p className="text-xs text-slate-500 font-medium">Especie</p>
            <p className="font-bold text-slate-900 flex items-center gap-2 mt-1">
              <Leaf className="w-4 h-4 text-primary" /> {especie.nombre}
            </p>
          </div>
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
            <p className="text-xs text-slate-500 font-medium">Lote Asociado</p>
            <p className="font-bold text-slate-900 mt-1">{lote.numeroLote}</p>
          </div>
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
            <p className="text-xs text-slate-500 font-medium">Plantas Vivas</p>
            <p className="font-black text-2xl text-primary mt-1">{bandeja.plantasActuales} <span className="text-sm text-slate-500 font-medium">/ {bandeja.cavidades}</span></p>
          </div>
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
            <p className="text-xs text-slate-500 font-medium">Fecha Siembra Lote</p>
            <p className="font-bold text-slate-900 mt-1">{new Date(lote.fechaSiembra).toLocaleDateString()}</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-primary/20 overflow-hidden relative">
        <div className="absolute top-0 left-0 w-1 h-full bg-primary"></div>
        <div className="p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="bg-primary/10 p-2 rounded-lg text-primary">
              <Scissors className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">Manejos de Bandeja</h3>
          </div>
          
          <button 
            onClick={handleRegistrarLimpieza}
            disabled={isSubmitting}
            className="w-full py-4 bg-primary text-white rounded-xl font-bold hover:bg-primary/90 transition-colors shadow-[0_0_20px_rgba(150,190,31,0.3)] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            <CheckCircle2 className="w-5 h-5" />
            {isSubmitting ? 'Registrando...' : 'Registrar Limpieza Rápida'}
          </button>

          {mantenciones.length > 0 && (
            <div className="mt-6">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Historial de Mantenciones</h4>
              <div className="space-y-3">
                {mantenciones.slice().reverse().map(m => (
                  <div key={m.id} className="flex justify-between items-center py-2 border-b border-slate-100 last:border-0">
                    <div>
                      <p className="text-sm font-bold text-slate-900">{m.tipoMantencion}</p>
                      <p className="text-xs text-slate-500">Por {m.usuario}</p>
                    </div>
                    <p className="text-xs font-medium text-slate-400">{new Date(m.fecha).toLocaleDateString()}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center gap-3">
          <Activity className="w-5 h-5 text-indigo-500" />
          <h3 className="text-lg font-bold text-slate-900">Salud del Lote ({lote.numeroLote})</h3>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="text-center p-4 bg-slate-50 rounded-xl">
              <p className="text-xs font-bold text-slate-500 uppercase">Sobrevivencia</p>
              <p className="text-3xl font-black text-emerald-500 mt-1">{sobrevivencia}%</p>
            </div>
            <div className="text-center p-4 bg-red-50 rounded-xl">
              <p className="text-xs font-bold text-red-400 uppercase">Mortalidad</p>
              <p className="text-3xl font-black text-red-500 mt-1">{mortalidadPorcentaje}%</p>
            </div>
          </div>

          <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Principales Causas de Muerte (Global Lote)</h4>
          {Object.keys(causas).length === 0 ? (
            <p className="text-sm text-slate-500 italic">No hay muertes registradas en este lote.</p>
          ) : (
            <div className="space-y-3">
              {Object.entries(causas).sort((a,b) => b[1] - a[1]).map(([causa, cant]) => (
                <div key={causa}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="font-medium text-slate-700">{causa}</span>
                    <span className="font-bold text-slate-900">{cant} pts</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-red-400 rounded-full" 
                      style={{ width: `${(cant / totalMuertes) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
