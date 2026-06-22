/**
 * ============================================================================
 * SCRIPT GOOGLE APPS SCRIPT - VIVEROS ATM PWA
 * ============================================================================
 * Instrucciones:
 * 1. Pega este código en el editor de Apps Script asociado a tu Google Sheet.
 * 2. Guarda el proyecto.
 * 3. En el menú superior, selecciona la función "setupDatabase" y haz clic en "Ejecutar".
 *    (Esto pedirá permisos y creará todas las pestañas necesarias con sus encabezados).
 * 4. Luego haz clic en "Implementar" -> "Nueva implementación".
 * 5. Selecciona el tipo "Aplicación Web". 
 *    - Ejecutar como: "Tú"
 *    - Quién tiene acceso: "Cualquier persona"
 * 6. Copia la URL de la aplicación web y utilízala en tu frontend.
 */

// Configuración de las Hojas y sus columnas (Esquema de BD)
const DATABASE_SCHEMA = {
  "USUARIOS": ["ID_USUARIO", "NOMBRE", "PIN", "ROL", "ACTIVO"],
  "VIVEROS": ["ID_VIVERO", "NOMBRE", "UBICACION", "RESPONSABLE", "ACTIVO"],
  "MESONES": ["ID_MESON", "ID_VIVERO", "NOMBRE", "CAPACIDAD_BANDEJAS"],
  "VARIEDADES": ["ID_VARIEDAD", "NOMBRE", "ESPECIE", "ACTIVA"],
  "LOTES": ["ID_LOTE", "FECHA_SIEMBRA", "ID_VARIEDAD", "CANTIDAD_INICIAL", "OBSERVACIONES"],
  "BANDEJAS": ["ID_BANDEJA", "ID_LOTE", "ID_MESON", "CELDAS", "PLANTAS_ACTUALES", "FECHA_INGRESO"],
  "MOVIMIENTOS": ["ID_MOVIMIENTO", "FECHA", "ID_BANDEJA", "DESDE_MESON", "HACIA_MESON", "USUARIO"],
  "MORTALIDAD": ["ID_MORTALIDAD", "FECHA", "ID_LOTE", "CANTIDAD", "TIPO_MUERTE", "OBSERVACION"],
  "CRECIMIENTO": ["ID_CRECIMIENTO", "FECHA", "ID_LOTE", "ALTURA_PROMEDIO_CM", "DIAMETRO_CUELLO_MM", "OBSERVACION"]
};

/**
 * Función inicializadora: Crea las hojas y las cabeceras si no existen.
 */
function setupDatabase() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  
  for (let sheetName in DATABASE_SCHEMA) {
    let sheet = ss.getSheetByName(sheetName);
    
    // Si la hoja no existe, la crea
    if (!sheet) {
      sheet = ss.insertSheet(sheetName);
    }
    
    // Configura los encabezados en la primera fila
    const headers = DATABASE_SCHEMA[sheetName];
    const headerRange = sheet.getRange(1, 1, 1, headers.length);
    headerRange.setValues([headers]);
    
    // Estilos para encabezados (Opcional, para que se vea bien)
    headerRange.setFontWeight("bold");
    headerRange.setBackground("#96be1f"); // Color verde corporativo
    headerRange.setFontColor("white");
    sheet.setFrozenRows(1);
  }
  
  // Agregar un usuario por defecto si la tabla USUARIOS está vacía
  const userSheet = ss.getSheetByName("USUARIOS");
  if (userSheet.getLastRow() === 1) { // Solo tiene la cabecera
    userSheet.appendRow(["USR001", "Administrador", "1234", "Admin", true]);
    userSheet.appendRow(["USR002", "Operario Terreno", "9999", "Operario", true]);
  }
}

/**
 * Maneja las peticiones GET. Útil para verificar que el endpoint funciona
 * o para obtener información de prueba.
 */
function doGet(e) {
  return ContentService.createTextOutput(JSON.stringify({
    status: "success",
    message: "La API del Vivero ATM está en línea.",
    version: "1.0"
  })).setMimeType(ContentService.MimeType.JSON);
}

/**
 * Maneja las peticiones POST enviadas desde la PWA.
 * Toda petición debe traer un JSON con "action" y "payload".
 */
function doPost(e) {
  try {
    const jsonString = e.postData.contents;
    const request = JSON.parse(jsonString);
    
    const action = request.action;
    const payload = request.payload;
    
    let responseData = null;

    // Ruteador de acciones
    switch(action) {
      case "LOGIN":
        responseData = handleLogin(payload);
        break;
      // ... Aquí irían todos los demás métodos (GET_VIVEROS, CREATE_LOTE, etc.)
      default:
        throw new Error("Acción no reconocida: " + action);
    }

    return ContentService.createTextOutput(JSON.stringify({
      success: true,
      data: responseData
    })).setMimeType(ContentService.MimeType.JSON);

  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({
      success: false,
      error: error.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * Ejemplo: Validación de Login
 */
function handleLogin(payload) {
  const pin = payload.pin; // Esperamos recibir el PIN
  
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName("USUARIOS");
  const data = sheet.getDataRange().getValues();
  
  // Buscar desde la fila 2 (saltar cabeceras)
  for (let i = 1; i < data.length; i++) {
    const rowPin = data[i][2].toString(); // Columna PIN
    const isActivo = data[i][4]; // Columna ACTIVO
    
    if (rowPin === pin.toString() && isActivo === true) {
      return {
        id: data[i][0],
        nombre: data[i][1],
        rol: data[i][3]
      };
    }
  }
  
  throw new Error("PIN incorrecto o usuario inactivo.");
}

// Para implementar las operaciones de lectura genéricas:
function getRecords(sheetName) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet) throw new Error("Hoja no encontrada: " + sheetName);
  
  const data = sheet.getDataRange().getValues();
  const headers = data.shift(); // Saca los encabezados
  
  const records = data.map(row => {
    let obj = {};
    headers.forEach((header, i) => {
      obj[header] = row[i];
    });
    return obj;
  });
  
  return records;
}
