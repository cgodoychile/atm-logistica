// ==========================================
// CONFIGURACIÓN DE CONEXIÓN
// ==========================================
// URL actualizada del backend en Google Apps Script
export const GAS_URL = 'https://script.google.com/macros/s/AKfycbyLdWUBU0CUOAnIaZyDwT0L2bA9dKxzuoaihNubChyX_iBl5dDt-gk-XfuJqX1lPijfIg/exec';

// Interfaces
export interface Usuario {
  id: string;
  nombre: string;
  pin: string;
  rol: string;
  activo: boolean;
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

// ==========================================
// AYUDANTE DE PETICIONES HTTP A GOOGLE
// ==========================================
async function fetchGAS(action: string, payload: any = {}) {
  if ((GAS_URL as string) === "TU_URL_DE_APPS_SCRIPT_AQUI") {
    console.warn(`[Modo Desconectado] Acción: ${action}`);
    throw new Error("Falta configurar la URL de Google Apps Script en viveroService.ts");
  }

  try {
    const urlWithCacheBuster = `${GAS_URL}?t=${Date.now()}`;
    const response = await fetch(urlWithCacheBuster, {
      method: "POST",
      cache: "no-store",
      body: JSON.stringify({ action, payload })
    });
    
    const rawText = await response.text();
    let json;
    try {
      json = JSON.parse(rawText);
    } catch (parseError) {
      console.error(`[fetchGAS] Error parsing JSON for action ${action}. Raw response starts with:`, rawText.substring(0, 500));
      throw new Error(`Google Apps Script devolvió un error HTML en lugar de JSON. Verifica la consola para más detalles.`);
    }

    if (!json.success) {
      throw new Error(json.error || "Error desconocido en Google Sheets");
    }
    return json.data;
  } catch (err: any) {
    console.error(`Error en fetchGAS [${action}]:`, err);
    throw new Error(err.message || "Fallo de conexión con el servidor");
  }
}

// CACHÉ LOCAL para que la app sea rápida
let cacheData: any = null;

// ==========================================
// SERVICIOS CRUD
// ==========================================
export const viveroService = {
  // Inicialización (Trae todo de un golpe)
  hydrate: async () => {
    cacheData = await fetchGAS("GET_ALL_DATA");
    if (cacheData) {
      // Normalizar las llaves primarias de Google Sheets para que siempre sean 'id'
      const normalize = (arr: any[], idKey: string) => {
        if (!arr) return [];
        return arr.map(item => {
          // Busca la llave que coincida ignorando mayúsculas/espacios/guiones, o usa la primera
          const target = idKey.toLowerCase();
          const realKey = Object.keys(item).find(k => k.toLowerCase().replace(/[^a-z]/g, '') === target) || Object.keys(item)[0];
          
          // Si el usuario cambió la cabecera ID_ESPECIE por ID_VARIEDAD, la forzamos a idEspecie
          const idEspecieAlias = item.idEspecie || item.idvariedad || item.idVariedad || item.id_variedad;
          
          return { 
            ...item, 
            id: item[realKey] || item.id,
            idEspecie: idEspecieAlias 
          };
        }).filter(item => item.id); // Eliminar filas que vengan completamente sin ID
      };
      
      cacheData.viveros = normalize(cacheData.viveros, 'idvivero');
      cacheData.mesones = normalize(cacheData.mesones, 'idmeson');
      cacheData.especies = normalize(cacheData.especies, 'idespecie');
      cacheData.lotes = normalize(cacheData.lotes, 'idlote');
      cacheData.bandejas = normalize(cacheData.bandejas, 'idbandeja');
      cacheData.movimientos = normalize(cacheData.movimientos, 'idmovimiento');
      cacheData.mortalidad = normalize(cacheData.mortalidad, 'idmortalidad');
      cacheData.crecimientos = normalize(cacheData.crecimientos, 'idcrecimiento');
      cacheData.manejos = normalize(cacheData.manejos, 'idmanejo');
      cacheData.mantenciones = normalize(cacheData.mantenciones, 'idmantencion');
      cacheData.metas = normalize(cacheData.metas, 'idmeta');
    }
    return cacheData;
  },

  // AUTH
  login: async (pin: string): Promise<Omit<Usuario, 'pin'>> => {
    const user = await fetchGAS("LOGIN", { pin });
    if (user && user.idUsuario) user.id = user.idUsuario;
    return user;
  },

  // GETTERS (Usa Caché o Pide si no hay)
  _ensureCache: async () => {
    if (!cacheData) await viveroService.hydrate();
  },

  getViveros: async (): Promise<Vivero[]> => { 
    await viveroService._ensureCache(); 
    return cacheData.viveros; 
  },
  getMesones: async (idVivero?: string): Promise<Meson[]> => { 
    await viveroService._ensureCache();
    if (idVivero) return cacheData.mesones.filter((m: Meson) => m.idVivero === idVivero);
    return cacheData.mesones;
  },
  getEspecies: async (): Promise<Especie[]> => { 
    await viveroService._ensureCache();
    return cacheData.especies;
  },
  getLotes: async (idEspecie?: string): Promise<Lote[]> => { 
    await viveroService._ensureCache();
    if (idEspecie) return cacheData.lotes.filter((l: Lote) => l.idEspecie === idEspecie);
    return cacheData.lotes; 
  },

  getBandejas: async (idMeson?: string): Promise<Bandeja[]> => { 
    await viveroService._ensureCache();
    if (idMeson) return cacheData.bandejas.filter((b: Bandeja) => b.idMeson === idMeson);
    return cacheData.bandejas;
  },
  getMovimientos: async (): Promise<Movimiento[]> => { 
    await viveroService._ensureCache();
    return cacheData.movimientos; 
  },
  getMortalidad: async (): Promise<Mortalidad[]> => { 
    await viveroService._ensureCache();
    return cacheData.mortalidad; 
  },
  getCrecimientos: async (idBandeja?: string): Promise<Crecimiento[]> => { 
    await viveroService._ensureCache();
    if (idBandeja) return cacheData.crecimientos.filter((c: Crecimiento) => c.idBandeja === idBandeja);
    return cacheData.crecimientos;
  },
  getManejos: async (idLugar?: string): Promise<Manejo[]> => { 
    await viveroService._ensureCache();
    if (idLugar) return cacheData.manejos.filter((m: Manejo) => m.idLugar === idLugar);
    return cacheData.manejos;
  },
  getMantenciones: async (idBandeja?: string): Promise<Mantencion[]> => { 
    await viveroService._ensureCache();
    if (idBandeja) return cacheData.mantenciones.filter((m: Mantencion) => m.idBandeja === idBandeja);
    return cacheData.mantenciones;
  },
  getMetas: async (): Promise<Meta[]> => {
    await viveroService._ensureCache();
    return cacheData.metas || [];
  },

  // CREATE / UPDATE / DELETE
  // Actualización optimista de caché para que la UI no se bloquee
  crearVivero: async (data: Omit<Vivero, 'id'>): Promise<Vivero> => {
    const res = await fetchGAS("CREATE_VIVERO", data);
    const newObj = { ...data, id: res.id } as Vivero;
    if (cacheData) cacheData.viveros.push(newObj);
    viveroService.hydrate(); // Background sync
    return newObj;
  },
  actualizarVivero: async (id: string, data: Partial<Vivero>): Promise<Vivero> => {
    await fetchGAS("UPDATE_VIVERO", { id, ...data });
    if (cacheData) {
      const idx = cacheData.viveros.findIndex((x: any) => x.id === id);
      if (idx >= 0) cacheData.viveros[idx] = { ...cacheData.viveros[idx], ...data };
    }
    viveroService.hydrate();
    return { id, ...data } as Vivero;
  },
  eliminarVivero: async (id: string): Promise<void> => {
    await fetchGAS("DELETE_VIVERO", { id });
    if (cacheData) cacheData.viveros = cacheData.viveros.filter((x: any) => x.id !== id);
    viveroService.hydrate();
  },

  crearMeson: async (data: Omit<Meson, 'id'>): Promise<Meson> => {
    const res = await fetchGAS("CREATE_MESON", data);
    const newObj = { ...data, id: res.id } as Meson;
    if (cacheData) cacheData.mesones.push(newObj);
    viveroService.hydrate();
    return newObj;
  },
  actualizarMeson: async (id: string, data: Partial<Meson>): Promise<Meson> => {
    await fetchGAS("UPDATE_MESON", { id, ...data });
    if (cacheData) {
      const idx = cacheData.mesones.findIndex((x: any) => x.id === id);
      if (idx >= 0) cacheData.mesones[idx] = { ...cacheData.mesones[idx], ...data };
    }
    viveroService.hydrate();
    return { id, ...data } as Meson;
  },
  eliminarMeson: async (id: string): Promise<void> => {
    await fetchGAS("DELETE_MESON", { id });
    if (cacheData) cacheData.mesones = cacheData.mesones.filter((x: any) => x.id !== id);
    viveroService.hydrate();
  },

  crearEspecie: async (data: Omit<Especie, 'id'>): Promise<Especie> => {
    const res = await fetchGAS("CREATE_ESPECIE", data);
    const newObj = { ...data, id: res.id } as Especie;
    if (cacheData) cacheData.especies.push(newObj);
    viveroService.hydrate();
    return newObj;
  },
  actualizarEspecie: async (id: string, data: Partial<Especie>): Promise<Especie> => {
    await fetchGAS("UPDATE_ESPECIE", { id, ...data });
    if (cacheData) {
      const idx = cacheData.especies.findIndex((x: any) => x.id === id);
      if (idx >= 0) cacheData.especies[idx] = { ...cacheData.especies[idx], ...data };
    }
    viveroService.hydrate();
    return { id, ...data } as Especie;
  },
  eliminarEspecie: async (id: string): Promise<boolean> => {
    await fetchGAS("DELETE_ESPECIE", { id });
    if (cacheData) cacheData.especies = cacheData.especies.filter((x: any) => x.id !== id);
    viveroService.hydrate();
    return true;
  },

  crearLote: async (data: Omit<Lote, 'id'>): Promise<Lote> => {
    const res = await fetchGAS("CREATE_LOTE", data);
    const newObj = { ...data, id: res.id } as Lote;
    if (cacheData) cacheData.lotes.push(newObj);
    viveroService.hydrate();
    return newObj;
  },
  actualizarLote: async (id: string, data: Partial<Lote>): Promise<Lote> => {
    await fetchGAS("UPDATE_LOTE", { id, ...data });
    if (cacheData) {
      const idx = cacheData.lotes.findIndex((x: any) => x.id === id);
      if (idx >= 0) cacheData.lotes[idx] = { ...cacheData.lotes[idx], ...data };
    }
    viveroService.hydrate();
    return { id, ...data } as Lote;
  },
  eliminarLote: async (id: string): Promise<void> => {
    await fetchGAS("DELETE_LOTE", { id });
    if (cacheData) cacheData.lotes = cacheData.lotes.filter((x: any) => x.id !== id);
    viveroService.hydrate();
  },

  crearBandeja: async (data: Omit<Bandeja, 'id'>): Promise<Bandeja> => {
    const res = await fetchGAS("CREATE_BANDEJA", data);
    const newObj = { ...data, id: res.id } as Bandeja;
    if (cacheData) cacheData.bandejas.push(newObj);
    viveroService.hydrate();
    return newObj;
  },
  actualizarBandeja: async (id: string, data: Partial<Bandeja>): Promise<Bandeja> => {
    await fetchGAS("UPDATE_BANDEJA", { id, ...data });
    if (cacheData) {
      const idx = cacheData.bandejas.findIndex((x: any) => x.id === id);
      if (idx >= 0) cacheData.bandejas[idx] = { ...cacheData.bandejas[idx], ...data };
    }
    viveroService.hydrate();
    return { id, ...data } as Bandeja;
  },
  eliminarBandeja: async (id: string): Promise<void> => {
    await fetchGAS("DELETE_BANDEJA", { id });
    if (cacheData) cacheData.bandejas = cacheData.bandejas.filter((x: any) => x.id !== id);
    viveroService.hydrate();
  },

  registrarMovimiento: async (data: Omit<Movimiento, 'id'>): Promise<Movimiento> => {
    const res = await fetchGAS("CREATE_MOVIMIENTO", data);
    const newObj = { ...data, id: res.id } as Movimiento;
    if (cacheData) cacheData.movimientos.push(newObj);
    viveroService.hydrate();
    return newObj;
  },

  registrarMortalidad: async (data: Omit<Mortalidad, 'id'>): Promise<Mortalidad> => {
    const res = await fetchGAS("CREATE_MORTALIDAD", data);
    const newObj = { ...data, id: res.id } as Mortalidad;
    if (cacheData) cacheData.mortalidad.push(newObj);
    viveroService.hydrate();
    return newObj;
  },

  registrarCrecimiento: async (data: Omit<Crecimiento, 'id'>): Promise<Crecimiento> => {
    const res = await fetchGAS("CREATE_CRECIMIENTO", data);
    const newObj = { ...data, id: res.id } as Crecimiento;
    if (cacheData) cacheData.crecimientos.push(newObj);
    viveroService.hydrate();
    return newObj;
  },

  crearManejo: async (data: Omit<Manejo, 'id'>): Promise<Manejo> => {
    const res = await fetchGAS("CREATE_MANEJO", data);
    const newObj = { ...data, id: res.id } as Manejo;
    if (cacheData) cacheData.manejos.push(newObj);
    viveroService.hydrate();
    return newObj;
  },

  crearMantencion: async (data: Omit<Mantencion, 'id'>): Promise<Mantencion> => {
    const res = await fetchGAS("CREATE_MANTENCION", data);
    const newObj = { ...data, id: res.id } as Mantencion;
    if (cacheData) cacheData.mantenciones.push(newObj);
    viveroService.hydrate();
    return newObj;
  },

  crearMeta: async (data: Omit<Meta, 'id'>): Promise<Meta> => {
    const res = await fetchGAS("CREATE_META", data);
    const newObj = { ...data, id: res.id } as Meta;
    if (cacheData) cacheData.metas.push(newObj);
    viveroService.hydrate();
    return newObj;
  },

  getDashboardStats: async () => {
    await viveroService._ensureCache();
    const bandejas = cacheData.bandejas || [];
    const viveros = cacheData.viveros || [];
    const mesones = cacheData.mesones || [];
    
    // Calcular estadísticas reales en base a la data cacheada
    let vivas = 0;
    let sembradas = 0;
    bandejas.forEach((b: Bandeja) => {
      vivas += Number(b.plantasActuales);
      sembradas += Number(b.cavidades);
    });
    
    const lotes = cacheData.lotes || [];
    const mortalidadData = cacheData.mortalidad || [];
    const movimientos = cacheData.movimientos || [];

    // Calcular mortalidad sumando el historial del módulo Mortalidad
    let muertas = 0;
    const causas: Record<string, number> = {};
    mortalidadData.forEach((m: any) => {
      const cant = Number(m.cantidad) || 0;
      muertas += cant;
      if (cant > 0) {
        causas[m.tipoMuerte || 'Desconocida'] = (causas[m.tipoMuerte || 'Desconocida'] || 0) + cant;
      }
    });

    let supervivencia = sembradas > 0 ? ((vivas / sembradas) * 100).toFixed(1) : 0;

    // Generar alertas dinámicas basadas en datos reales
    const alertas = [];
    
    // 1. Último Lote Sembrado
    if (lotes.length > 0) {
      const lastLote = lotes[lotes.length - 1];
      alertas.push({
        title: "Nuevo Lote Sembrado",
        time: lastLote.fechaSiembra, // Formato YYYY-MM-DD
        type: "info",
        desc: `Cantidad: ${lastLote.cantidadInicial}`
      });
    }

    // 2. Última Mortalidad Registrada
    if (mortalidadData.length > 0) {
      const lastMort = mortalidadData[mortalidadData.length - 1];
      alertas.push({
        title: "Registro de Mortalidad",
        time: lastMort.fecha,
        type: lastMort.cantidad > 100 ? "danger" : "warning",
        desc: `Causa: ${lastMort.tipoMuerte} (${lastMort.cantidad} plantas)`
      });
    }

    // 3. Último Movimiento
    if (movimientos.length > 0) {
      const lastMov = movimientos[movimientos.length - 1];
      alertas.push({
        title: "Movimiento de Bandejas",
        time: lastMov.fecha,
        type: "info",
        desc: `Realizado por: ${lastMov.usuario || 'Sistema'}`
      });
    }

    // Si no hay alertas, poner una por defecto
    if (alertas.length === 0) {
      alertas.push({
        title: "Sistema Iniciado",
        time: new Date().toISOString().split('T')[0],
        type: "info",
        desc: "Monitoreo activo"
      });
    }

    return {
      produccion: {
        sembradas,
        vivas,
        muertas,
        supervivencia
      },
      operacion: {
        viveros: viveros.length,
        mesonesOcupados: mesones.length, // asumiendo que están todos ocupados
        mesonesDisponibles: 0,
        bandejasActivas: bandejas.length
      },
      mortalidad: {
        causasPrincipales: Object.keys(causas).map(k => ({ causa: k, cantidad: causas[k] })).sort((a,b) => b.cantidad - a.cantidad)
      },
      alertas,
      metas: cacheData.metas || []
    };
  }
};
