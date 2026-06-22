// Interfaces basadas en la estructura de Google Sheets
export interface Usuario {
  id: string;
  nombre: string;
  pin: string;
  rol: string;
  activo: boolean;
}

export interface Vivero {
  id: string; // VIV001
  nombre: string;
  ubicacion: string;
  responsable: string;
  activo: boolean;
}

export interface Meson {
  id: string; // MES001
  idVivero: string;
  nombre: string; // Mesón A
  capacidadBandejas: number;
}

export interface Variedad {
  id: string; // VAR001
  nombre: string; // Quillay
  especie: string; // Nativo
  activa: boolean;
}

export interface Lote {
  id: string; // LOT000001
  fechaSiembra: string;
  idVariedad: string;
  cantidadInicial: number;
  observaciones: string;
}

export interface Bandeja {
  id: string; // BAN00001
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
  alturaPromedio: number; // cm
  diametro: number; // mm
  observacion: string;
}

// ==========================================
// MOCK DATA
// ==========================================
let mockUsuarios: Usuario[] = [
  { id: 'USR001', nombre: 'Administrador', pin: '1234', rol: 'Admin', activo: true },
  { id: 'USR002', nombre: 'Operario Terreno', pin: '9999', rol: 'Operario', activo: true },
];

let mockViveros: Vivero[] = [
  { id: 'VIV001', nombre: 'Talca Norte', ubicacion: 'Talca', responsable: 'Juan Perez', activo: true },
  { id: 'VIV002', nombre: 'Constitución', ubicacion: 'Constitución', responsable: 'Ana Gómez', activo: true },
  { id: 'VIV003', nombre: 'Linares', ubicacion: 'Linares', responsable: 'Carlos Ruiz', activo: true },
];

let mockMesones: Meson[] = [
  { id: 'MES001', idVivero: 'VIV001', nombre: 'Mesón A', capacidadBandejas: 250 },
  { id: 'MES002', idVivero: 'VIV001', nombre: 'Mesón B', capacidadBandejas: 250 },
  { id: 'MES003', idVivero: 'VIV002', nombre: 'Mesón A', capacidadBandejas: 300 },
];

let mockVariedades: Variedad[] = [
  { id: 'VAR001', nombre: 'Quillay', especie: 'Nativo', activa: true },
  { id: 'VAR002', nombre: 'Peumo', especie: 'Nativo', activa: true },
  { id: 'VAR003', nombre: 'Pino Radiata', especie: 'Exótico', activa: true },
];

let mockLotes: Lote[] = [
  { id: 'LOT000001', fechaSiembra: '2026-06-15', idVariedad: 'VAR001', cantidadInicial: 1000, observaciones: 'Siembra inicial' },
];

let mockBandejas: Bandeja[] = [
  { id: 'BAN00001', idLote: 'LOT000001', idMeson: 'MES001', celdas: 100, plantasActuales: 98, fechaIngreso: '2026-06-20' },
];

let mockMovimientos: Movimiento[] = [];
let mockMortalidad: Mortalidad[] = [];
let mockCrecimientos: Crecimiento[] = [];


// ==========================================
// SERVICIOS (Simulando API a GAS)
// ==========================================

const delay = (ms: number) => new Promise(res => setTimeout(res, ms));

export const viveroService = {
  // AUTH
  login: async (pin: string): Promise<Omit<Usuario, 'pin'>> => {
    await delay(600);
    const user = mockUsuarios.find(u => u.pin === pin && u.activo);
    if (!user) throw new Error("PIN incorrecto o usuario inactivo.");
    
    const { pin: _, ...userWithoutPin } = user;
    return userWithoutPin;
  },

  // GETTERS
  getViveros: async (): Promise<Vivero[]> => { await delay(300); return [...mockViveros]; },
  getMesones: async (idVivero?: string): Promise<Meson[]> => { 
    await delay(300); 
    if (idVivero) return mockMesones.filter(m => m.idVivero === idVivero);
    return [...mockMesones]; 
  },
  getVariedades: async (): Promise<Variedad[]> => { await delay(300); return [...mockVariedades]; },
  getLotes: async (): Promise<Lote[]> => { await delay(300); return [...mockLotes]; },
  getBandejas: async (idMeson?: string): Promise<Bandeja[]> => { 
    await delay(300); 
    if (idMeson) return mockBandejas.filter(b => b.idMeson === idMeson);
    return [...mockBandejas]; 
  },
  getMovimientos: async (): Promise<Movimiento[]> => { await delay(300); return [...mockMovimientos]; },
  getMortalidad: async (): Promise<Mortalidad[]> => { await delay(300); return [...mockMortalidad]; },
  getCrecimientos: async (idLote?: string): Promise<Crecimiento[]> => { 
    await delay(300); 
    if (idLote) return mockCrecimientos.filter(c => c.idLote === idLote);
    return [...mockCrecimientos]; 
  },


  // CRUD VIVEROS
  crearVivero: async (data: Omit<Vivero, 'id'>): Promise<Vivero> => {
    await delay(500);
    const newId = `VIV00${mockViveros.length + 1}`;
    const newVivero = { ...data, id: newId };
    mockViveros.push(newVivero);
    return newVivero;
  },
  actualizarVivero: async (id: string, data: Partial<Vivero>): Promise<Vivero> => {
    await delay(500);
    const idx = mockViveros.findIndex(v => v.id === id);
    if (idx === -1) throw new Error("No encontrado");
    mockViveros[idx] = { ...mockViveros[idx], ...data };
    return mockViveros[idx];
  },
  eliminarVivero: async (id: string): Promise<void> => {
    await delay(500);
    mockViveros = mockViveros.filter(v => v.id !== id);
  },

  // CRUD MESONES
  crearMeson: async (data: Omit<Meson, 'id'>): Promise<Meson> => {
    await delay(400);
    const newId = `MES00${mockMesones.length + 1}`;
    const newMeson = { ...data, id: newId };
    mockMesones.push(newMeson);
    return newMeson;
  },
  actualizarMeson: async (id: string, data: Partial<Meson>): Promise<Meson> => {
    await delay(400);
    const idx = mockMesones.findIndex(m => m.id === id);
    if (idx === -1) throw new Error("No encontrado");
    mockMesones[idx] = { ...mockMesones[idx], ...data };
    return mockMesones[idx];
  },
  eliminarMeson: async (id: string): Promise<void> => {
    await delay(400);
    mockMesones = mockMesones.filter(m => m.id !== id);
  },

  // CRUD VARIEDADES
  crearVariedad: async (data: Omit<Variedad, 'id'>): Promise<Variedad> => {
    await delay(400);
    const newId = `VAR00${mockVariedades.length + 1}`;
    const newVariedad = { ...data, id: newId };
    mockVariedades.push(newVariedad);
    return newVariedad;
  },

  // CRUD LOTES
  crearLote: async (data: Omit<Lote, 'id'>): Promise<Lote> => {
    await delay(600);
    const nextNum = (mockLotes.length + 1).toString().padStart(6, '0');
    const newLote = { ...data, id: `LOT${nextNum}` };
    mockLotes.push(newLote);
    return newLote;
  },
  actualizarLote: async (id: string, data: Partial<Lote>): Promise<Lote> => {
    await delay(500);
    const idx = mockLotes.findIndex(l => l.id === id);
    if (idx === -1) throw new Error("No encontrado");
    mockLotes[idx] = { ...mockLotes[idx], ...data };
    return mockLotes[idx];
  },
  eliminarLote: async (id: string): Promise<void> => {
    await delay(500);
    mockLotes = mockLotes.filter(l => l.id !== id);
  },

  // CRUD BANDEJAS
  crearBandeja: async (data: Omit<Bandeja, 'id'>): Promise<Bandeja> => {
    await delay(400);
    const newId = `BAN0000${mockBandejas.length + 1}`;
    const newBandeja = { ...data, id: newId };
    mockBandejas.push(newBandeja);
    return newBandeja;
  },
  actualizarBandeja: async (id: string, data: Partial<Bandeja>): Promise<Bandeja> => {
    await delay(400);
    const idx = mockBandejas.findIndex(b => b.id === id);
    if (idx === -1) throw new Error("No encontrado");
    mockBandejas[idx] = { ...mockBandejas[idx], ...data };
    return mockBandejas[idx];
  },
  eliminarBandeja: async (id: string): Promise<void> => {
    await delay(400);
    mockBandejas = mockBandejas.filter(b => b.id !== id);
  },

  // CRUD MOVIMIENTOS
  registrarMovimiento: async (data: Omit<Movimiento, 'id'>): Promise<Movimiento> => {
    await delay(400);
    const newId = `MOV${Date.now()}`;
    const newMov = { ...data, id: newId };
    mockMovimientos.push(newMov);
    
    // Update bandeja location
    const bIdx = mockBandejas.findIndex(b => b.id === data.idBandeja);
    if (bIdx > -1) mockBandejas[bIdx].idMeson = data.haciaMeson;
    
    return newMov;
  },

  // CRUD MORTALIDAD
  registrarMortalidad: async (data: Omit<Mortalidad, 'id'>): Promise<Mortalidad> => {
    await delay(400);
    const newId = `MOR${Date.now()}`;
    const newMor = { ...data, id: newId };
    mockMortalidad.push(newMor);
    return newMor;
  },

  // CRUD CRECIMIENTO
  registrarCrecimiento: async (data: Omit<Crecimiento, 'id'>): Promise<Crecimiento> => {
    await delay(400);
    const newId = `CREC${Date.now()}`;
    const newCrec = { ...data, id: newId };
    mockCrecimientos.push(newCrec);
    return newCrec;
  },

  // Dashboard Stats (Mock KPI)
  getDashboardStats: async () => {
    await delay(300);
    return {
      produccion: {
        sembradas: 15420,
        vivas: 14850,
        muertas: 570,
        supervivencia: 96.3
      },
      operacion: {
        viveros: mockViveros.length,
        mesonesOcupados: mockMesones.length,
        mesonesDisponibles: 4,
        bandejasActivas: mockBandejas.length > 0 ? 1250 : 0
      },
      mortalidad: {
        causasPrincipales: [
          { causa: 'Hongo', cantidad: 320 },
          { causa: 'Sequía', cantidad: 150 },
          { causa: 'Daño Mecánico', cantidad: 100 }
        ]
      }
    };
  }
};
