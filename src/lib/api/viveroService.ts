// ==========================================
// CONFIGURACIÓN DE CONEXIÓN
// ==========================================
// TODO: Reemplaza esta URL con la que te entregue Google al "Implementar como Aplicación Web"
export const GAS_URL = "https://script.google.com/macros/s/AKfycbyLdWUBU0CUOAnIaZyDwT0L2bA9dKxzuoaihNubChyX_iBl5dDt-gk-XfuJqX1lPijfIg/exec";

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
  capacidadBandejas: number;
}

export interface Variedad {
  id: string;
  nombre: string;
  especie: string;
  activa: boolean;
}

export interface Lote {
  id: string;
  fechaSiembra: string;
  idVariedad: string;
  cantidadInicial: number;
  observaciones: string;
}

export interface Bandeja {
  id: string;
  idLote: string;
  idMeson: string;
  celdas: number;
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
  idLote: string;
  cantidad: number;
  tipoMuerte: string;
  observacion: string;
}

export interface Crecimiento {
  id: string;
  fecha: string;
  idLote: string;
  alturaPromedio: number;
  diametro: number;
  observacion: string;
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
    const response = await fetch(GAS_URL, {
      method: "POST",
      body: JSON.stringify({ action, payload }),
      // mode: 'no-cors' no se usa si queremos leer el JSON de vuelta,
      // el script de Google debe retornar JSON.
    });
    
    const json = await response.json();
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
    return cacheData;
  },

  // AUTH
  login: async (pin: string): Promise<Omit<Usuario, 'pin'>> => {
    const user = await fetchGAS("LOGIN", { pin });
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
  getVariedades: async (): Promise<Variedad[]> => { 
    await viveroService._ensureCache();
    return cacheData.variedades; 
  },
  getLotes: async (): Promise<Lote[]> => { 
    await viveroService._ensureCache();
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
  getCrecimientos: async (idLote?: string): Promise<Crecimiento[]> => { 
    await viveroService._ensureCache();
    if (idLote) return cacheData.crecimientos.filter((c: Crecimiento) => c.idLote === idLote);
    return cacheData.crecimientos;
  },

  // CREATE / UPDATE / DELETE
  // Después de cada operación que cambie datos, recargamos el caché masivo
  crearVivero: async (data: Omit<Vivero, 'id'>): Promise<Vivero> => {
    const res = await fetchGAS("CREATE_VIVERO", data);
    await viveroService.hydrate();
    return res;
  },
  actualizarVivero: async (id: string, data: Partial<Vivero>): Promise<Vivero> => {
    const res = await fetchGAS("UPDATE_VIVERO", { id, ...data });
    await viveroService.hydrate();
    return res;
  },
  eliminarVivero: async (id: string): Promise<void> => {
    await fetchGAS("DELETE_VIVERO", { id });
    await viveroService.hydrate();
  },

  crearMeson: async (data: Omit<Meson, 'id'>): Promise<Meson> => {
    const res = await fetchGAS("CREATE_MESON", data);
    await viveroService.hydrate();
    return res;
  },
  actualizarMeson: async (id: string, data: Partial<Meson>): Promise<Meson> => {
    const res = await fetchGAS("UPDATE_MESON", { id, ...data });
    await viveroService.hydrate();
    return res;
  },
  eliminarMeson: async (id: string): Promise<void> => {
    await fetchGAS("DELETE_MESON", { id });
    await viveroService.hydrate();
  },

  crearVariedad: async (data: Omit<Variedad, 'id'>): Promise<Variedad> => {
    const res = await fetchGAS("CREATE_VARIEDAD", data);
    await viveroService.hydrate();
    return res;
  },

  crearLote: async (data: Omit<Lote, 'id'>): Promise<Lote> => {
    const res = await fetchGAS("CREATE_LOTE", data);
    await viveroService.hydrate();
    return res;
  },
  actualizarLote: async (id: string, data: Partial<Lote>): Promise<Lote> => {
    const res = await fetchGAS("UPDATE_LOTE", { id, ...data });
    await viveroService.hydrate();
    return res;
  },
  eliminarLote: async (id: string): Promise<void> => {
    await fetchGAS("DELETE_LOTE", { id });
    await viveroService.hydrate();
  },

  crearBandeja: async (data: Omit<Bandeja, 'id'>): Promise<Bandeja> => {
    const res = await fetchGAS("CREATE_BANDEJA", data);
    await viveroService.hydrate();
    return res;
  },
  actualizarBandeja: async (id: string, data: Partial<Bandeja>): Promise<Bandeja> => {
    const res = await fetchGAS("UPDATE_BANDEJA", { id, ...data });
    await viveroService.hydrate();
    return res;
  },
  eliminarBandeja: async (id: string): Promise<void> => {
    await fetchGAS("DELETE_BANDEJA", { id });
    await viveroService.hydrate();
  },

  registrarMovimiento: async (data: Omit<Movimiento, 'id'>): Promise<Movimiento> => {
    const res = await fetchGAS("CREATE_MOVIMIENTO", data);
    await viveroService.hydrate();
    return res;
  },

  registrarMortalidad: async (data: Omit<Mortalidad, 'id'>): Promise<Mortalidad> => {
    const res = await fetchGAS("CREATE_MORTALIDAD", data);
    await viveroService.hydrate();
    return res;
  },

  registrarCrecimiento: async (data: Omit<Crecimiento, 'id'>): Promise<Crecimiento> => {
    const res = await fetchGAS("CREATE_CRECIMIENTO", data);
    await viveroService.hydrate();
    return res;
  },

  getDashboardStats: async () => {
    await viveroService._ensureCache();
    const bandejas = cacheData.bandejas || [];
    const viveros = cacheData.viveros || [];
    const mesones = cacheData.mesones || [];
    
    // Calcular estadísticas reales en base a la data cachead
    let vivas = 0;
    let sembradas = 0;
    bandejas.forEach((b: Bandeja) => {
      vivas += Number(b.plantasActuales);
      sembradas += Number(b.celdas);
    });
    
    let muertas = sembradas - vivas;
    let supervivencia = sembradas > 0 ? ((vivas / sembradas) * 100).toFixed(1) : 0;

    const lotes = cacheData.lotes || [];
    const mortalidadData = cacheData.mortalidad || [];
    const movimientos = cacheData.movimientos || [];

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
        causasPrincipales: [
          { causa: 'General', cantidad: muertas },
        ]
      },
      alertas: alertas.slice(-3).reverse() // Tomar las 3 más recientes
    };
  }
};
