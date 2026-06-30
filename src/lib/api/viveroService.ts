// ==========================================
// CONFIGURACIÓN DE CONEXIÓN
// ==========================================
export const GAS_URL = 'https://script.google.com/macros/s/AKfycbyLdWUBU0CUOAnIaZyDwT0L2bA9dKxzuoaihNubChyX_iBl5dDt-gk-XfuJqX1lPijfIg/exec';

// ==========================================
// INTERFACES
// ==========================================
export interface Usuario {
  id: string;
  nombre: string;
  pin: string;
  rol: string;
  activo: boolean;
  modulosAcceso?: string;
  puedeEditar?: boolean;
  puedeEliminar?: boolean;
}

export interface Vivero {
  id: string;
  nombre: string;
  ubicacion: string;
  responsable: string;
  activo: boolean;
}

export interface Meson {
  id: string;
  idVivero: string;
  nombre: string;
  codigoUnico: string;
  capacidadBandejas: number;
}

export interface Especie {
  id: string;
  nombre: string;
  sigla: string;
  activa: boolean;
}

export const getTrazabilidad = (bandeja: Bandeja, lote?: Lote, especie?: Especie) => {
  if (!lote || !especie) return bandeja.codigoBandeja || bandeja.id;
  const sigla = especie.sigla || '???';
  const shortYear = (lote.ano?.toString() || '').substring(2, 4);
  return `${lote.numeroLote || 'L?'}-${sigla}-${shortYear}-S${lote.semana || '?'}-${bandeja.codigoBandeja || 'S/C'}`;
};

export interface Lote {
  id: string;
  numeroLote: string;
  fechaSiembra: string;
  idEspecie: string;
  ano: string;
  semana: string;
  cantidadInicial: number;
  observaciones: string;
}

export interface Bandeja {
  id: string;
  codigoBandeja: string;
  idLote: string;
  idMeson: string;
  cavidades: number;
  etapa: string;
  plantasActuales: number;
  fechaIngreso: string;
}

export interface Movimiento {
  id: string;
  fecha: string;
  idBandeja: string;
  desdeMeson: string;
  haciaMeson: string;
  usuario: string;
}

export interface Mortalidad {
  id: string;
  fecha: string;
  idBandeja: string;
  cantidad: number;
  tipoMuerte: string;
  observacion: string;
}

export interface Crecimiento {
  id: string;
  fecha: string;
  idBandeja: string;
  alturaPromedio: number;
  diametro: number;
  observacion: string;
}

export interface Manejo {
  id: string;
  idLugar: string;
  tipoLugar: 'VIVERO' | 'MESON';
  fecha: string;
  tipoManejo: string;
  usuario: string;
  observaciones: string;
}

export interface Mantencion {
  id: string;
  idBandeja: string;
  fecha: string;
  tipoMantencion: string;
  usuario: string;
  observaciones: string;
}

export interface Meta {
  id: string;
  mes: string;
  ano: string;
  cantidadObjetivo: number;
  observaciones: string;
}

export interface Clima {
  id: string;
  fecha: string;
  idVivero: string;
  tempMin: number;
  tempMax: number;
  humedad: number;
  condicion: string;
  riegoMinutos: number;
  estadoCortinas: string;
  observaciones: string;
}

export interface Aplicacion {
  id: string;
  fecha: string;
  idMeson: string;
  tipoAplicacion: string;
  producto: string;
  dosis: number;
  unidad: string;
  usuario: string;
  observaciones: string;
}

export interface AuditoriaLog {
  id: string;
  fecha: string;
  usuario: string;
  accion: string;
  modulo: string;
  detalle: string;
}

// ==========================================
// HTTP HELPER
// ==========================================
let currentUserForLogs = 'Desconocido';

async function fetchGAS(action: string, payload: any = {}) {
  try {
    const enrichedPayload = { ...payload, __usuario__: currentUserForLogs };
    
    // Configuración para alternar entre GS y PHP
    const usePhp = import.meta.env.VITE_USE_PHP_BACKEND === 'true';
    const phpUrl = import.meta.env.VITE_PHP_API_URL || 'http://localhost/ATM/backend_php/api.php';
    
    const baseUrl = usePhp ? phpUrl : GAS_URL;
    const urlWithCacheBuster = `${baseUrl}?t=${Date.now()}`;
    
    const response = await fetch(urlWithCacheBuster, {
      method: 'POST',
      cache: 'no-store',
      body: JSON.stringify({ action, payload: enrichedPayload })
    });
    const rawText = await response.text();
    let json;
    try {
      json = JSON.parse(rawText);
    } catch {
      console.error(`[fetchGAS] Parse error for ${action}. Raw:`, rawText.substring(0, 500));
      throw new Error('Google Apps Script devolvió un error HTML. Verifica la consola.');
    }
    if (!json.success) throw new Error(json.error || json.message || `Error desconocido: ${JSON.stringify(json)}`);
    return json.data;
  } catch (err: any) {
    console.error(`Error en fetchGAS [${action}]:`, err);
    throw new Error(err.message || 'Fallo de conexión con el servidor');
  }
}

// CACHÉ LOCAL
let cacheData: any = null;

function getWeekNumber(d: Date): number {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  date.setUTCDate(date.getUTCDate() + 4 - (date.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  return Math.ceil((((date.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
}

// ==========================================
// SERVICIOS
// ==========================================
export const viveroService = {

  hydrate: async () => {
    cacheData = await fetchGAS('GET_ALL_DATA');
    if (cacheData) {
      const normalize = (arr: any[], idKey: string) => {
        if (!arr) return [];
        return arr.map(item => {
          const target = idKey.toLowerCase();
          const realKey = Object.keys(item).find(k =>
            k.toLowerCase().replace(/[^a-z]/g, '') === target
          ) || Object.keys(item)[0];
          const idEspecieAlias = item.idEspecie || item.idvariedad || item.idVariedad || item.id_variedad;
          return { ...item, id: item[realKey] || item.id, idEspecie: idEspecieAlias };
        }).filter(item => item.id && item.id !== '');
      };
      cacheData.usuarios     = normalize(cacheData.usuarios     || [], 'idusuario');
      cacheData.viveros      = normalize(cacheData.viveros      || [], 'idvivero');
      cacheData.mesones      = normalize(cacheData.mesones      || [], 'idmeson');
      cacheData.especies     = normalize(cacheData.especies     || [], 'idespecie');
      cacheData.lotes        = normalize(cacheData.lotes        || [], 'idlote');
      cacheData.bandejas     = normalize(cacheData.bandejas     || [], 'idbandeja');
      cacheData.movimientos  = normalize(cacheData.movimientos  || [], 'idmovimiento');
      cacheData.mortalidad   = normalize(cacheData.mortalidad   || [], 'idmortalidad');
      cacheData.crecimientos = normalize(cacheData.crecimientos || [], 'idcrecimiento');
      cacheData.manejos      = normalize(cacheData.manejos      || [], 'idmanejo');
      cacheData.mantenciones = normalize(cacheData.mantenciones || [], 'idmantencion');
      cacheData.metas        = normalize(cacheData.metas        || [], 'idmeta');
      cacheData.clima        = normalize(cacheData.clima        || [], 'idclima');
      cacheData.aplicaciones = normalize(cacheData.aplicaciones || [], 'idaplicacion');
      cacheData.auditoria    = normalize(cacheData.auditoria    || [], 'idlog');
    }
    return cacheData;
  },

  setCurrentUser: (name: string) => {
    currentUserForLogs = name;
  },

  login: async (pin: string, nombre: string): Promise<Omit<Usuario, 'pin'>> => {
    const user = await fetchGAS('LOGIN', { pin });
    if (user && user.idUsuario) user.id = user.idUsuario;
    // Doble validación: verificar que el nombre ingresado corresponde al usuario del PIN
    // Esto previene acceso si alguien adivina el PIN de otro usuario
    if (!user || !user.nombre) {
      throw new Error('Credenciales inválidas. Verifique su usuario y PIN.');
    }
    const nombreIngresado = nombre.toLowerCase().trim();
    const nombreBackend   = user.nombre.toLowerCase().trim();
    const idBackend       = (user.id || '').toLowerCase().trim();
    
    if (nombreBackend !== nombreIngresado && !nombreBackend.includes(nombreIngresado) && !nombreIngresado.includes(nombreBackend) && idBackend !== nombreIngresado) {
      throw new Error('Usuario o PIN incorrectos. Verifique sus credenciales.');
    }
    const isActivo = user.activo ?? user.Activo ?? true;
    if (isActivo === false || String(isActivo).toLowerCase() === 'false' || String(isActivo).toLowerCase() === 'inactivo') {
      throw new Error('Su cuenta está desactivada. Contacte al administrador.');
    }
    return user;
  },

  _ensureCache: async () => {
    if (!cacheData) await viveroService.hydrate();
  },

  invalidateCache: () => { cacheData = null; },

  // ---- GETTERS ----
  getUsuarios: async (): Promise<Usuario[]> => {
    await viveroService._ensureCache();
    return cacheData.usuarios || [];
  },
  getViveros: async (): Promise<Vivero[]> => {
    await viveroService._ensureCache();
    return cacheData.viveros || [];
  },
  getMesones: async (idVivero?: string): Promise<Meson[]> => {
    await viveroService._ensureCache();
    const mesones = cacheData.mesones || [];
    if (idVivero) return mesones.filter((m: Meson) => String(m.idVivero) === String(idVivero));
    return mesones;
  },
  getEspecies: async (): Promise<Especie[]> => {
    await viveroService._ensureCache();
    return cacheData.especies || [];
  },
  getLotes: async (idEspecie?: string): Promise<Lote[]> => {
    await viveroService._ensureCache();
    const lotes = cacheData.lotes || [];
    if (idEspecie) return lotes.filter((l: Lote) => l.idEspecie === idEspecie);
    return lotes;
  },
  getBandejas: async (idMeson?: string): Promise<Bandeja[]> => {
    await viveroService._ensureCache();
    const bandejas = cacheData.bandejas || [];
    if (idMeson) return bandejas.filter((b: Bandeja) => String(b.idMeson) === String(idMeson));
    return bandejas;
  },
  getMovimientos: async (): Promise<Movimiento[]> => {
    await viveroService._ensureCache();
    return cacheData.movimientos || [];
  },
  getMortalidad: async (): Promise<Mortalidad[]> => {
    await viveroService._ensureCache();
    return cacheData.mortalidad || [];
  },
  getCrecimientos: async (idBandeja?: string): Promise<Crecimiento[]> => {
    await viveroService._ensureCache();
    const data = cacheData.crecimientos || [];
    if (idBandeja) return data.filter((c: Crecimiento) => c.idBandeja === idBandeja);
    return data;
  },
  getManejos: async (idLugar?: string): Promise<Manejo[]> => {
    await viveroService._ensureCache();
    const data = cacheData.manejos || [];
    if (idLugar) return data.filter((m: Manejo) => m.idLugar === idLugar);
    return data;
  },
  getMantenciones: async (idBandeja?: string): Promise<Mantencion[]> => {
    await viveroService._ensureCache();
    const data = cacheData.mantenciones || [];
    if (idBandeja) return data.filter((m: Mantencion) => m.idBandeja === idBandeja);
    return data;
  },
  getMetas: async (): Promise<Meta[]> => {
    await viveroService._ensureCache();
    return cacheData.metas || [];
  },
  getAuditoria: async (): Promise<AuditoriaLog[]> => {
    await viveroService._ensureCache();
    return (cacheData.auditoria || []).sort((a: any, b: any) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
  },
  getClima: async (idVivero?: string): Promise<Clima[]> => {
    await viveroService._ensureCache();
    const data = cacheData.clima || [];
    if (idVivero) return data.filter((c: Clima) => String(c.idVivero) === String(idVivero));
    return data;
  },
  getAplicaciones: async (idMeson?: string): Promise<Aplicacion[]> => {
    await viveroService._ensureCache();
    const data = cacheData.aplicaciones || [];
    if (idMeson) return data.filter((a: Aplicacion) => String(a.idMeson) === String(idMeson));
    return data;
  },

  // ---- FACTORY RESET ----
  factoryReset: async (): Promise<any> => {
    const res = await fetchGAS('FACTORY_RESET');
    viveroService.invalidateCache();
    return res;
  },

  // ---- VIVEROS CRUD ----
  crearVivero: async (data: Omit<Vivero, 'id'>): Promise<Vivero> => {
    const res = await fetchGAS('CREATE_VIVERO', data);
    viveroService.invalidateCache();
    return res;
  },

  // ---- USUARIOS CRUD ----
  crearUsuario: async (data: Omit<Usuario, 'id'>): Promise<Usuario> => {
    const res = await fetchGAS('CREATE_USUARIO', data);
    viveroService.invalidateCache();
    return res;
  },
  actualizarUsuario: async (id: string, data: Partial<Usuario>): Promise<Usuario> => {
    const res = await fetchGAS('UPDATE_USUARIO', { id, ...data });
    viveroService.invalidateCache();
    return res;
  },
  eliminarUsuario: async (id: string): Promise<{success: boolean}> => {
    const res = await fetchGAS('DELETE_USUARIO', { id });
    viveroService.invalidateCache();
    return res;
  },
  actualizarVivero: async (id: string, data: Partial<Vivero>): Promise<Vivero> => {
    await fetchGAS('UPDATE_VIVERO', { id, ...data });
    if (cacheData) {
      const idx = cacheData.viveros.findIndex((x: any) => x.id === id);
      if (idx >= 0) cacheData.viveros[idx] = { ...cacheData.viveros[idx], ...data };
    } else { viveroService.invalidateCache(); }
    return { id, ...data } as Vivero;
  },
  eliminarVivero: async (id: string): Promise<void> => {
    await fetchGAS('DELETE_VIVERO', { id });
    if (cacheData) cacheData.viveros = cacheData.viveros.filter((x: any) => x.id !== id);
    else viveroService.invalidateCache();
  },

  // ---- MESONES CRUD ----
  crearMeson: async (data: Omit<Meson, 'id'>): Promise<Meson> => {
    const res = await fetchGAS('CREATE_MESON', data);
    const obj = { ...data, id: res.id } as Meson;
    if (cacheData) cacheData.mesones.push(obj);
    else viveroService.invalidateCache();
    return obj;
  },
  actualizarMeson: async (id: string, data: Partial<Meson>): Promise<Meson> => {
    await fetchGAS('UPDATE_MESON', { id, ...data });
    if (cacheData) {
      const idx = cacheData.mesones.findIndex((x: any) => x.id === id);
      if (idx >= 0) cacheData.mesones[idx] = { ...cacheData.mesones[idx], ...data };
    } else { viveroService.invalidateCache(); }
    return { id, ...data } as Meson;
  },
  eliminarMeson: async (id: string): Promise<void> => {
    await fetchGAS('DELETE_MESON', { id });
    if (cacheData) cacheData.mesones = cacheData.mesones.filter((x: any) => x.id !== id);
    else viveroService.invalidateCache();
  },

  // ---- ESPECIES CRUD ----
  crearEspecie: async (data: Omit<Especie, 'id'>): Promise<Especie> => {
    const res = await fetchGAS('CREATE_ESPECIE', data);
    const obj = { ...data, id: res.id } as Especie;
    if (cacheData) cacheData.especies.push(obj);
    else viveroService.invalidateCache();
    return obj;
  },
  actualizarEspecie: async (id: string, data: Partial<Especie>): Promise<Especie> => {
    await fetchGAS('UPDATE_ESPECIE', { id, ...data });
    if (cacheData) {
      const idx = cacheData.especies.findIndex((x: any) => x.id === id);
      if (idx >= 0) cacheData.especies[idx] = { ...cacheData.especies[idx], ...data };
    } else { viveroService.invalidateCache(); }
    return { id, ...data } as Especie;
  },
  eliminarEspecie: async (id: string): Promise<boolean> => {
    await fetchGAS('DELETE_ESPECIE', { id });
    if (cacheData) cacheData.especies = cacheData.especies.filter((x: any) => x.id !== id);
    else viveroService.invalidateCache();
    return true;
  },

  // ---- LOTES CRUD ----
  crearLote: async (data: Omit<Lote, 'id'>): Promise<Lote> => {
    const res = await fetchGAS('CREATE_LOTE', data);
    const obj = { ...data, id: res.id } as Lote;
    if (cacheData) cacheData.lotes.push(obj);
    else viveroService.invalidateCache();
    return obj;
  },
  actualizarLote: async (id: string, data: Partial<Lote>): Promise<Lote> => {
    await fetchGAS('UPDATE_LOTE', { id, ...data });
    if (cacheData) {
      const idx = cacheData.lotes.findIndex((x: any) => x.id === id);
      if (idx >= 0) cacheData.lotes[idx] = { ...cacheData.lotes[idx], ...data };
    } else { viveroService.invalidateCache(); }
    return { id, ...data } as Lote;
  },
  eliminarLote: async (id: string): Promise<void> => {
    await fetchGAS('DELETE_LOTE', { id });
    if (cacheData) cacheData.lotes = cacheData.lotes.filter((x: any) => x.id !== id);
    else viveroService.invalidateCache();
  },

  // ---- BANDEJAS CRUD ----
  crearBandeja: async (data: Omit<Bandeja, 'id'>): Promise<Bandeja> => {
    const res = await fetchGAS('CREATE_BANDEJA', data);
    const obj = { ...data, id: res.id } as Bandeja;
    if (cacheData) cacheData.bandejas.push(obj);
    else viveroService.invalidateCache();
    return obj;
  },
  actualizarBandeja: async (id: string, data: Partial<Bandeja>): Promise<Bandeja> => {
    await fetchGAS('UPDATE_BANDEJA', { id, ...data });
    if (cacheData) {
      const idx = cacheData.bandejas.findIndex((x: any) => x.id === id);
      if (idx >= 0) cacheData.bandejas[idx] = { ...cacheData.bandejas[idx], ...data };
    } else { viveroService.invalidateCache(); }
    return { id, ...data } as Bandeja;
  },
  eliminarBandeja: async (id: string): Promise<void> => {
    await fetchGAS('DELETE_BANDEJA', { id });
    if (cacheData) cacheData.bandejas = cacheData.bandejas.filter((x: any) => x.id !== id);
    else viveroService.invalidateCache();
  },

  // ---- REGISTROS OPERACIONALES ----
  registrarMovimiento: async (data: Omit<Movimiento, 'id'>): Promise<Movimiento> => {
    const res = await fetchGAS('CREATE_MOVIMIENTO', data);
    const obj = { ...data, id: res.id } as Movimiento;
    if (cacheData) {
      cacheData.movimientos.push(obj);
      const idx = cacheData.bandejas.findIndex((b: any) => b.id === data.idBandeja);
      if (idx >= 0) {
        cacheData.bandejas[idx].idMeson = data.haciaMeson;
        try {
          await fetchGAS('UPDATE_BANDEJA', { id: data.idBandeja, idMeson: data.haciaMeson });
        } catch (e) {
          console.error('Error al actualizar el idMeson de la bandeja en backend', e);
        }
      }
    }
    return obj;
  },

  registrarMortalidad: async (data: Omit<Mortalidad, 'id'>): Promise<Mortalidad> => {
    const res = await fetchGAS('CREATE_MORTALIDAD', data);
    const obj = { ...data, id: res.id } as Mortalidad;
    if (cacheData) {
      cacheData.mortalidad.push(obj);
      const idx = cacheData.bandejas.findIndex((b: any) => b.id === data.idBandeja);
      if (idx >= 0) {
        const nuevasPlantas = Math.max(
          0,
          Number(cacheData.bandejas[idx].plantasActuales) - Number(data.cantidad)
        );
        cacheData.bandejas[idx].plantasActuales = nuevasPlantas;
        try {
          await fetchGAS('UPDATE_BANDEJA', { id: data.idBandeja, plantasActuales: nuevasPlantas });
        } catch (e) {
          console.error('Error al actualizar plantas actuales en backend', e);
        }
      }
    } else { viveroService.invalidateCache(); }
    return obj;
  },

  registrarCrecimiento: async (data: Omit<Crecimiento, 'id'>): Promise<Crecimiento> => {
    const res = await fetchGAS('CREATE_CRECIMIENTO', data);
    const obj = { ...data, id: res.id } as Crecimiento;
    if (cacheData) cacheData.crecimientos.push(obj);
    else viveroService.invalidateCache();
    return obj;
  },

  crearManejo: async (data: Omit<Manejo, 'id'>): Promise<Manejo> => {
    const res = await fetchGAS('CREATE_MANEJO', data);
    const obj = { ...data, id: res.id } as Manejo;
    if (cacheData) cacheData.manejos.push(obj);
    else viveroService.invalidateCache();
    return obj;
  },

  crearMantencion: async (data: Omit<Mantencion, 'id'>): Promise<Mantencion> => {
    const res = await fetchGAS('CREATE_MANTENCION', data);
    const obj = { ...data, id: res.id } as Mantencion;
    if (cacheData) cacheData.mantenciones.push(obj);
    else viveroService.invalidateCache();
    return obj;
  },

  crearMeta: async (data: Omit<Meta, 'id'>): Promise<Meta> => {
    const res = await fetchGAS('CREATE_META', data);
    const obj = { ...data, id: res.id } as Meta;
    if (cacheData) cacheData.metas.push(obj);
    else viveroService.invalidateCache();
    return obj;
  },

  crearClima: async (data: Omit<Clima, 'id'>): Promise<Clima> => {
    const res = await fetchGAS('CREATE_CLIMA', data);
    const obj = { ...data, id: res.id } as Clima;
    if (cacheData) { if (!cacheData.clima) cacheData.clima = []; cacheData.clima.push(obj); }
    else viveroService.invalidateCache();
    return obj;
  },
  actualizarClima: async (id: string, data: Partial<Clima>): Promise<Clima> => {
    await fetchGAS('UPDATE_CLIMA', { id, ...data });
    if (cacheData && cacheData.clima) {
      const idx = cacheData.clima.findIndex((x: any) => x.id === id);
      if (idx >= 0) cacheData.clima[idx] = { ...cacheData.clima[idx], ...data };
    } else { viveroService.invalidateCache(); }
    return { id, ...data } as Clima;
  },
  eliminarClima: async (id: string): Promise<void> => {
    await fetchGAS('DELETE_CLIMA', { id });
    if (cacheData && cacheData.clima) cacheData.clima = cacheData.clima.filter((x: any) => x.id !== id);
    else viveroService.invalidateCache();
  },

  crearAplicacion: async (data: Omit<Aplicacion, 'id'>): Promise<Aplicacion> => {
    const res = await fetchGAS('CREATE_APLICACION', data);
    const obj = { ...data, id: res.id } as Aplicacion;
    if (cacheData) { if (!cacheData.aplicaciones) cacheData.aplicaciones = []; cacheData.aplicaciones.push(obj); }
    else viveroService.invalidateCache();
    return obj;
  },

  // ---- DASHBOARD STATS ----
  getDashboardStats: async () => {
    await viveroService._ensureCache();
    const bandejas       = cacheData.bandejas       || [];
    const viveros        = cacheData.viveros        || [];
    const mesones        = cacheData.mesones        || [];
    const lotes          = cacheData.lotes          || [];
    const mortalidadData = cacheData.mortalidad     || [];
    const movimientos    = cacheData.movimientos    || [];

    let vivas = 0, sembradas = 0;
    bandejas.forEach((b: Bandeja) => {
      vivas     += Number(b.plantasActuales) || 0;
      sembradas += Number(b.cavidades)       || 0;
    });

    let muertas = 0;
    const causas: Record<string, number> = {};
    mortalidadData.forEach((m: any) => {
      const cant = Number(m.cantidad) || 0;
      muertas += cant;
      if (cant > 0) {
        causas[m.tipoMuerte || 'Desconocida'] = (causas[m.tipoMuerte || 'Desconocida'] || 0) + cant;
      }
    });

    const supervivencia = sembradas > 0 ? ((vivas / sembradas) * 100).toFixed(1) : '0';

    // Mortalidad por semana (últimas 6 semanas)
    const mortalidadSemanal: Record<string, number> = {};
    mortalidadData.forEach((m: any) => {
      if (!m.fecha) return;
      const d = new Date(m.fecha);
      if (isNaN(d.getTime())) return;
      const key = `S${getWeekNumber(d)}`;
      mortalidadSemanal[key] = (mortalidadSemanal[key] || 0) + (Number(m.cantidad) || 0);
    });
    const mortalidadChart = Object.entries(mortalidadSemanal)
      .slice(-6)
      .map(([semana, bajas]) => ({ semana, bajas }));

    // Alertas dinámicas
    const alertas: any[] = [];
    const supervNum = parseFloat(supervivencia);
    if (supervNum > 0 && supervNum < 80) {
      alertas.push({ title: '⚠️ Supervivencia Crítica', time: new Date().toISOString().split('T')[0], type: 'danger', desc: `Supervivencia global en ${supervivencia}% — Por debajo del umbral mínimo (80%)` });
    }
    if (lotes.length > 0) {
      const lastLote = lotes[lotes.length - 1];
      alertas.push({ title: 'Nuevo Lote Sembrado', time: lastLote.fechaSiembra, type: 'info', desc: `${lastLote.numeroLote} — ${lastLote.cantidadInicial} plantas` });
    }
    if (mortalidadData.length > 0) {
      const lastMort = mortalidadData[mortalidadData.length - 1];
      alertas.push({ title: 'Registro de Mortalidad', time: lastMort.fecha, type: Number(lastMort.cantidad) > 100 ? 'danger' : 'warning', desc: `Causa: ${lastMort.tipoMuerte} (${lastMort.cantidad} plantas)` });
    }
    if (movimientos.length > 0) {
      const lastMov = movimientos[movimientos.length - 1];
      alertas.push({ title: 'Movimiento de Bandejas', time: lastMov.fecha, type: 'info', desc: `Por: ${lastMov.usuario || 'Sistema'}` });
    }
    if (alertas.length === 0) {
      alertas.push({ title: 'Sistema Iniciado', time: new Date().toISOString().split('T')[0], type: 'success', desc: 'Monitoreo activo — Sin alertas pendientes' });
    }

    // Lotes con días desde siembra
    const today = new Date();
    const lotesConDias = lotes.map((l: Lote) => {
      const siembra = new Date(l.fechaSiembra);
      const dias = isNaN(siembra.getTime()) ? 0 : Math.floor((today.getTime() - siembra.getTime()) / (1000 * 60 * 60 * 24));
      return { ...l, diasDesde: dias };
    }).sort((a: any, b: any) => b.diasDesde - a.diasDesde);

    const metas = cacheData.metas || [];
    const currentMonthStr = new Date().toISOString().substring(0, 7);
    const currentMeta = metas.slice().reverse().find((m: Meta) => m.mes === currentMonthStr) || { cantidadObjetivo: 0 };

    let bandejasDelMes = 0;
    bandejas.forEach((b: Bandeja) => {
      if (b.fechaIngreso && b.fechaIngreso.startsWith(currentMonthStr)) {
        bandejasDelMes++;
      }
    });

    // ── Índice de Esbeltez (IE) por Lote ──────────────────────────────
    // IE = Altura_cm / Diámetro_mm  |  < 6 óptimo  |  6-8 aceptable  |  > 8 frágil
    const crecimientos  = cacheData.crecimientos || [];
    const especies      = cacheData.especies      || [];

    // Última medición por bandeja
    const lastCrec: Record<string, any> = {};
    crecimientos.forEach((c: any) => {
      if (!c.idBandeja) return;
      const prev = lastCrec[c.idBandeja];
      if (!prev || new Date(c.fecha) > new Date(prev.fecha)) {
        lastCrec[c.idBandeja] = c;
      }
    });

    // Acumular IE por lote
    const loteIEMap: Record<string, { suma: number; count: number; lote: any; especie: any }> = {};
    Object.values(lastCrec).forEach((c: any) => {
      const h = Number(c.alturaPromedio) || 0;
      const d = Number(c.diametro)       || 0;
      if (h <= 0 || d <= 0) return;
      const ie      = h / d;
      const bandeja = bandejas.find((b: any) => b.id === c.idBandeja);
      if (!bandeja) return;
      const lote    = lotes.find((l: any) => l.id === bandeja.idLote);
      if (!lote)    return;
      if (!loteIEMap[bandeja.idLote]) {
        const esp = especies.find((e: any) => e.id === lote.idEspecie);
        loteIEMap[bandeja.idLote] = { suma: 0, count: 0, lote, especie: esp };
      }
      loteIEMap[bandeja.idLote].suma  += ie;
      loteIEMap[bandeja.idLote].count += 1;
    });

    const lotesIE = Object.values(loteIEMap).map(v => {
      const ie = v.count > 0 ? v.suma / v.count : 0;
      return {
        lote:     v.lote.numeroLote,
        idLote:   v.lote.id,
        especie:  v.especie?.nombre || 'Desconocida',
        ie:       Number(ie.toFixed(1)),
        mediciones: v.count,
        estado:   ie < 6 ? 'optimo' : ie <= 8 ? 'aceptable' : 'fragil'
      };
    }).sort((a, b) => a.ie - b.ie);   // mejor IE primero

    return {
      produccion: { sembradas, vivas, muertas, supervivencia, bandejasDelMes },
      operacion: {
        viveros: viveros.length,
        mesonesOcupados: mesones.length,
        mesonesDisponibles: 0,
        bandejasActivas: bandejas.length
      },
      mortalidad: {
        causasPrincipales: Object.keys(causas).map(k => ({ causa: k, cantidad: causas[k] })).sort((a, b) => b.cantidad - a.cantidad),
        semanal: mortalidadChart
      },
      alertas,
      metas,
      currentMeta,
      lotesActivos: lotesConDias.slice(0, 5),
      lotesIE
    };
  }
};
