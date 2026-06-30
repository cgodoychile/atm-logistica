/**
 * ============================================================================
 * SCRIPT GOOGLE APPS SCRIPT - VIVEROS ATM PWA (BACKEND COMPLETO)
 * ============================================================================
 * Instrucciones:
 * 1. Pega este código en el editor de Apps Script asociado a tu Google Sheet.
 * 2. Guarda el proyecto.
 * 3. En el menú superior, selecciona la función "setupDatabase" y haz clic en "Ejecutar".
 * 4. Luego haz clic en "Implementar" -> "Nueva implementación".
 * 5. Selecciona el tipo "Aplicación Web". Ejecutar como "Tú". Acceso: "Cualquier persona".
 * 6. Copia la URL de la aplicación web y utilízala en tu frontend (viveroService.ts).
 */

const DATABASE_SCHEMA = {
  "USUARIOS":     ["ID_USUARIO", "NOMBRE", "PIN", "ROL", "ACTIVO", "MODULOS_ACCESO", "PUEDE_EDITAR", "PUEDE_ELIMINAR"],
  "VIVEROS":      ["ID_VIVERO", "NOMBRE", "UBICACION", "RESPONSABLE", "ACTIVO"],
  "MESONES":      ["ID_MESON", "ID_VIVERO", "NOMBRE", "CODIGO_UNICO", "CAPACIDAD_BANDEJAS"],
  "ESPECIES":     ["ID_ESPECIE", "NOMBRE", "SIGLA", "ACTIVA"],
  "LOTES":        ["ID_LOTE", "NUMERO_LOTE", "FECHA_SIEMBRA", "ID_ESPECIE", "ANO", "SEMANA", "CANTIDAD_INICIAL", "OBSERVACIONES"],
  "BANDEJAS":     ["ID_BANDEJA", "CODIGO_BANDEJA", "ID_LOTE", "ID_MESON", "CAVIDADES", "ETAPA", "PLANTAS_ACTUALES", "FECHA_INGRESO"],
  "MOVIMIENTOS":  ["ID_MOVIMIENTO", "FECHA", "ID_BANDEJA", "DESDE_MESON", "HACIA_MESON", "USUARIO"],
  "MORTALIDAD":   ["ID_MORTALIDAD", "FECHA", "ID_BANDEJA", "CANTIDAD", "TIPO_MUERTE", "OBSERVACION"],
  "CRECIMIENTO":  ["ID_CRECIMIENTO", "FECHA", "ID_BANDEJA", "ALTURA_PROMEDIO_CM", "DIAMETRO_CUELLO_MM", "OBSERVACION"],
  "CLIMA":        ["ID_CLIMA", "FECHA", "ID_VIVERO", "TEMP_MIN", "TEMP_MAX", "HUMEDAD", "CONDICION", "RIEGO_MINUTOS", "ESTADO_CORTINAS", "OBSERVACIONES"],
  "METAS":        ["ID_META", "MES", "ANO", "CANTIDAD_OBJETIVO", "OBSERVACIONES"],
  "APLICACIONES": ["ID_APLICACION", "FECHA", "ID_MESON", "TIPO_APLICACION", "PRODUCTO", "DOSIS", "UNIDAD", "USUARIO", "OBSERVACIONES"],
  "MANEJOS":      ["ID_MANEJO", "ID_LUGAR", "TIPO_LUGAR", "FECHA", "TIPO_MANEJO", "USUARIO", "OBSERVACIONES"],
  "MANTENCIONES": ["ID_MANTENCION", "ID_BANDEJA", "FECHA", "TIPO_MANTENCION", "USUARIO", "OBSERVACIONES"],
  "AUDITORIA":    ["ID_LOG", "FECHA", "USUARIO", "ACCION", "MODULO", "DETALLE"]
};

function setupDatabase() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  for (let sheetName in DATABASE_SCHEMA) {
    let sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
      sheet = ss.insertSheet(sheetName);
    }
    const headers = DATABASE_SCHEMA[sheetName];
    const headerRange = sheet.getRange(1, 1, 1, headers.length);
    headerRange.setValues([headers]);
    headerRange.setFontWeight("bold").setBackground("#96be1f").setFontColor("white");
    sheet.setFrozenRows(1);
  }
  
  const userSheet = ss.getSheetByName("USUARIOS");
  if (userSheet.getLastRow() === 1) {
    // Admin full access
    userSheet.appendRow(["USR001", "Administrador", "1234", "Administrador", true, "*", true, true]);
    // Standard User limited access
    userSheet.appendRow(["USR002", "Operario Terreno", "9999", "Operario", true, "/viveros,/lotes,/movimientos", false, false]);
  }
}

function repararCorrelativosBandejas() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheetBandejas = ss.getSheetByName('BANDEJAS');
  
  if (!sheetBandejas) return;
  
  const data = sheetBandejas.getDataRange().getValues();
  if (data.length <= 1) return; // Sólo cabeceras
  
  const lotesCount = {};
  
  for (let i = 1; i < data.length; i++) {
    const idLote = data[i][2]; // Índice 2 es ID_LOTE
    if (!idLote) continue;
    
    if (!lotesCount[idLote]) lotesCount[idLote] = 0;
    lotesCount[idLote]++;
    
    const corr = lotesCount[idLote];
    const nuevoCodigo = `BND-${corr.toString().padStart(3, '0')}`;
    
    // Asignar el nuevo código a la columna CODIGO_BANDEJA (columna 2, índice 1)
    sheetBandejas.getRange(i + 1, 2).setValue(nuevoCodigo);
  }
}

// -------------------------------------------------------------
// RESPUESTA CORS OPTIONS
// -------------------------------------------------------------
function doOptions(e) {
  return ContentService.createTextOutput("")
    .setMimeType(ContentService.MimeType.TEXT);
}

// -------------------------------------------------------------
// RESPUESTA GET (Puede usarse para GET_ALL_DATA rápido)
// -------------------------------------------------------------
function doGet(e) {
  const action = e.parameter.action;
  try {
    if (action === "GET_ALL_DATA") {
      return respondJSON({ success: true, data: getAllData() });
    }
    return respondJSON({ status: "success", message: "API Vivero ATM online." });
  } catch(error) {
    return respondJSON({ success: false, error: error.toString() });
  }
}

// -------------------------------------------------------------
// ENRUTADOR PRINCIPAL POST
// -------------------------------------------------------------
function doPost(e) {
  try {
    const request = JSON.parse(e.postData.contents);
    const action = request.action;
    const payload = request.payload || {};
    
    let responseData = null;

    switch(action) {
      case "LOGIN": responseData = handleLogin(payload); break;
      case "GET_ALL_DATA": responseData = getAllData(); break;
      case "FACTORY_RESET": responseData = factoryReset(); break;
      
      // CREATE
      case "CREATE_USUARIO":    responseData = createRecord("USUARIOS", payload); break;
      case "CREATE_VIVERO":     responseData = createRecord("VIVEROS", payload); break;
      case "CREATE_MESON":      responseData = createRecord("MESONES", payload); break;
      case "CREATE_ESPECIE":    responseData = createRecord("ESPECIES", payload); break;
      case "CREATE_LOTE":       responseData = createRecord("LOTES", payload); break;
      case "CREATE_BANDEJA":    responseData = createRecord("BANDEJAS", payload); break;
      case "CREATE_CLIMA":      responseData = createRecord("CLIMA", payload); break;
      case "CREATE_META":       responseData = createRecord("METAS", payload); break;
      case "CREATE_APLICACION": responseData = createRecord("APLICACIONES", payload); break;
      case "CREATE_MANEJO":     responseData = createRecord("MANEJOS", payload); break;
      case "CREATE_MANTENCION": responseData = createRecord("MANTENCIONES", payload); break;
      
      // REGISTROS (Movimientos, Mortalidad, Crecimiento)
      case "CREATE_MOVIMIENTO":  responseData = registrarMovimiento(payload); break;
      case "CREATE_MORTALIDAD":  responseData = createRecord("MORTALIDAD", payload); break;
      case "CREATE_CRECIMIENTO": responseData = createRecord("CRECIMIENTO", payload); break;

      // UPDATE
      case "UPDATE_USUARIO": responseData = updateRecord("USUARIOS", payload.id, payload); break;
      case "UPDATE_VIVERO":  responseData = updateRecord("VIVEROS",  payload.id, payload); break;
      case "UPDATE_MESON":   responseData = updateRecord("MESONES",  payload.id, payload); break;
      case "UPDATE_ESPECIE": responseData = updateRecord("ESPECIES", payload.id, payload); break;
      case "UPDATE_LOTE":    responseData = updateRecord("LOTES",    payload.id, payload); break;
      case "UPDATE_BANDEJA": responseData = updateRecord("BANDEJAS", payload.id, payload); break;
      case "UPDATE_CLIMA":   responseData = updateRecord("CLIMA",    payload.id, payload); break;
      
      // DELETE
      case "DELETE_USUARIO": responseData = deleteRecord("USUARIOS", payload.id, payload); break;
      case "DELETE_VIVERO":  responseData = deleteRecord("VIVEROS",  payload.id, payload); break;
      case "DELETE_MESON":   responseData = deleteRecord("MESONES",  payload.id, payload); break;
      case "DELETE_ESPECIE": responseData = deleteRecord("ESPECIES", payload.id, payload); break;
      case "DELETE_LOTE":    responseData = deleteRecord("LOTES",    payload.id, payload); break;
      case "DELETE_BANDEJA": responseData = deleteRecord("BANDEJAS", payload.id, payload); break;
      case "DELETE_CLIMA":   responseData = deleteRecord("CLIMA",    payload.id, payload); break;

      default:
        throw new Error("Acción no reconocida: " + action);
    }

    return respondJSON({ success: true, data: responseData });

  } catch (error) {
    return respondJSON({ success: false, error: error.toString() });
  }
}

function respondJSON(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// -------------------------------------------------------------
// FUNCIONES DE NEGOCIO
// -------------------------------------------------------------

function factoryReset() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  for (let sheetName in DATABASE_SCHEMA) {
    if (sheetName === "USUARIOS") continue; // Preservar usuarios
    const sheet = ss.getSheetByName(sheetName);
    if (sheet) {
      const lastRow = sheet.getLastRow();
      if (lastRow > 1) {
        sheet.deleteRows(2, lastRow - 1);
      }
    }
  }
  return { message: "Base de datos reiniciada correctamente. Los IDs comenzarán desde 001." };
}

function handleLogin(payload) {
  const pin = payload.pin;
  const data = getRawData("USUARIOS");
  for (let i = 1; i < data.length; i++) {
    if (data[i][2].toString() === pin.toString() && data[i][4] === true) {
      return { 
        id: data[i][0], 
        nombre: data[i][1], 
        rol: data[i][3],
        modulosAcceso: data[i][5] || "",
        puedeEditar: data[i][6] === true || data[i][6] === "TRUE" || data[i][6] === "true",
        puedeEliminar: data[i][7] === true || data[i][7] === "TRUE" || data[i][7] === "true"
      };
    }
  }
  throw new Error("PIN incorrecto o usuario inactivo.");
}

function getAllData() {
  return {
    usuarios:     getRecords("USUARIOS",     ["id", "nombre", "pin", "rol", "activo", "modulosAcceso", "puedeEditar", "puedeEliminar"]),
    viveros:      getRecords("VIVEROS",      ["id", "nombre", "ubicacion", "responsable", "activo"]),
    mesones:      getRecords("MESONES",      ["id", "idVivero", "nombre", "codigoUnico", "capacidadBandejas"]),
    especies:     getRecords("ESPECIES",     ["id", "nombre", "sigla", "activa"]),
    lotes:        getRecords("LOTES",        ["id", "numeroLote", "fechaSiembra", "idEspecie", "ano", "semana", "cantidadInicial", "observaciones"]),
    bandejas:     getRecords("BANDEJAS",     ["id", "codigoBandeja", "idLote", "idMeson", "cavidades", "etapa", "plantasActuales", "fechaIngreso"]),
    movimientos:  getRecords("MOVIMIENTOS",  ["id", "fecha", "idBandeja", "desdeMeson", "haciaMeson", "usuario"]),
    mortalidad:   getRecords("MORTALIDAD",   ["id", "fecha", "idBandeja", "cantidad", "tipoMuerte", "observacion"]),
    crecimientos: getRecords("CRECIMIENTO",  ["id", "fecha", "idBandeja", "alturaPromedio", "diametro", "observacion"]),
    metas:        getRecords("METAS",        ["id", "mes", "ano", "cantidadObjetivo", "observaciones"]),
    aplicaciones: getRecords("APLICACIONES", ["id", "fecha", "idMeson", "tipoAplicacion", "producto", "dosis", "unidad", "usuario", "observaciones"]),
    manejos:      getRecords("MANEJOS",      ["id", "idLugar", "tipoLugar", "fecha", "tipoManejo", "usuario", "observaciones"]),
    mantenciones: getRecords("MANTENCIONES", ["id", "idBandeja", "fecha", "tipoMantencion", "usuario", "observaciones"]),
    auditoria:    getRecords("AUDITORIA",    ["id", "fecha", "usuario", "accion", "modulo", "detalle"])
  };
}

function registrarMovimiento(payload) {
  // 1. Guardar el registro en MOVIMIENTOS
  const newMov = createRecord("MOVIMIENTOS", payload);
  
  // 2. Actualizar la ubicación de la bandeja
  updateRecord("BANDEJAS", payload.idBandeja, { idMeson: payload.haciaMeson });
  
  return newMov;
}

// -------------------------------------------------------------
// CORE CRUD & AUDITORIA
// -------------------------------------------------------------

function logAction(usuario, accion, modulo, detalle) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName("AUDITORIA");
    if (!sheet) {
      sheet = ss.insertSheet("AUDITORIA");
      const headers = DATABASE_SCHEMA["AUDITORIA"];
      const headerRange = sheet.getRange(1, 1, 1, headers.length);
      headerRange.setValues([headers]);
      headerRange.setFontWeight("bold").setBackground("#96be1f").setFontColor("white");
      sheet.setFrozenRows(1);
    }
    const fecha = new Date().toISOString();
    const id = "LOG" + new Date().getTime();
    sheet.appendRow([id, fecha, usuario || "Sistema", accion, modulo, detalle]);
  } catch(e) {
    console.error("Error al registrar auditoria: " + e);
  }
}

function getRawData(sheetName) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);
  if (!sheet) return [];
  return sheet.getDataRange().getValues();
}

function getRecords(sheetName, mappedKeys) {
  const data = getRawData(sheetName);
  if (data.length <= 1) return [];
  data.shift(); // Quitar cabecera
  
  return data.map(row => {
    let obj = {};
    mappedKeys.forEach((key, idx) => {
      obj[key] = row[idx];
    });
    return obj;
  });
}

function createRecord(sheetName, payload) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);
  if (!sheet) throw new Error("Hoja no encontrada: " + sheetName);
  
  const headers = DATABASE_SCHEMA[sheetName];
  let newRow = [];
  
  // Mapear el payload al orden de las cabeceras
  // Se asume que payload tiene propiedades coincidentes con los nombres en camelCase
  // Ej: idVivero, nombre, ubicacion.
  // Para hacerlo dinámico en esta BD, el ID siempre es la primera columna
  
  const idColName = headers[0];
  let newId = payload.id;
  
  // Generar ID automático secuencial (Ej: "BAN001") si no viene
  if (!newId) {
    const prefix = idColName.split("_")[1].substring(0,3).toUpperCase(); 
    const data = sheet.getDataRange().getValues();
    let maxNum = 0;
    
    for (let i = 1; i < data.length; i++) {
      const currentId = data[i][0];
      if (currentId && typeof currentId === 'string' && currentId.startsWith(prefix)) {
        const numStr = currentId.substring(prefix.length);
        const num = parseInt(numStr, 10);
        if (!isNaN(num) && num > maxNum) {
          maxNum = num;
        }
      }
    }
    const nextNum = maxNum + 1;
    newId = prefix + nextNum.toString().padStart(3, '0');
  }
  
  // Mapeo rudimentario asumiendo orden:
  // Es mejor extraer las "keys" del objeto basándonos en nuestra interfaz
  // Para simplicidad, recibimos el array ordenado, o armamos el array mapeando
  // Para esta versión PWA, esperamos que payload venga con las claves exactas en un array
  // PERO como en JS mandamos un objeto, haremos un parseo basado en el esquema.
  
  // Función auxiliar de mapeo segura
  const mapPayloadToRow = (payloadObj, headersArr, generatedId) => {
    return headersArr.map((h, i) => {
      if (i === 0) return generatedId;
      
      const searchKey = h.toLowerCase().replace(/_/g, "");
      
      // Mapeos manuales para evitar problemas
      if (searchKey === "activo" && payloadObj.activa !== undefined) return payloadObj.activa;
      if (searchKey === "alturapromediocm" && payloadObj.alturaPromedio !== undefined) return payloadObj.alturaPromedio;
      if (searchKey === "diametrocuellomm" && payloadObj.diametro !== undefined) return payloadObj.diametro;
      if (searchKey === "observacion" && payloadObj.observaciones !== undefined) return payloadObj.observaciones;
      if (searchKey === "observaciones" && payloadObj.observacion !== undefined) return payloadObj.observacion;

      for(let key in payloadObj) {
        if (key === "__usuario__" || key === "id") continue;
        const normalizedKey = key.toLowerCase();
        if (normalizedKey === searchKey) {
          return payloadObj[key];
        }
      }
      return "";
    });
  };

  newRow = mapPayloadToRow(payload, headers, newId);
  sheet.appendRow(newRow);
  
  const usuario = payload.__usuario__ || "Desconocido";
  logAction(usuario, "CREAR", sheetName, "ID: " + newId);
  
  return { id: newId, ...payload };
}

function updateRecord(sheetName, id, payload) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);
  if (!sheet) throw new Error("Hoja no encontrada: " + sheetName);
  
  const data = sheet.getDataRange().getValues();
  const headers = data[0];
  
  for (let i = 1; i < data.length; i++) {
    if (data[i][0].toString() === id.toString()) {
      // Encontramos la fila
      const row = i + 1;
      
      // Actualizar columnas basándose en payload
      headers.forEach((h, colIndex) => {
        if (colIndex === 0) return; // No actualizar ID
        const searchKey = h.toLowerCase().replace(/_/g, "");
        
        let mappedValue = undefined;
        if (searchKey === "activo" && payload.activa !== undefined) mappedValue = payload.activa;
        else if (searchKey === "alturapromediocm" && payload.alturaPromedio !== undefined) mappedValue = payload.alturaPromedio;
        else if (searchKey === "diametrocuellomm" && payload.diametro !== undefined) mappedValue = payload.diametro;
        else if (searchKey === "observacion" && payload.observaciones !== undefined) mappedValue = payload.observaciones;
        else if (searchKey === "observaciones" && payload.observacion !== undefined) mappedValue = payload.observacion;
        else {
          for(let key in payload) {
            if (key === "__usuario__" || key === "id") continue;
            if(key.toLowerCase() === searchKey) {
              mappedValue = payload[key];
              break;
            }
          }
        }

        if (mappedValue !== undefined) {
          sheet.getRange(row, colIndex + 1).setValue(mappedValue);
        }
      });
      
      const usuario = payload.__usuario__ || "Desconocido";
      logAction(usuario, "EDITAR", sheetName, "ID: " + id);
      
      return { id, ...payload };
    }
  }
  throw new Error("Registro no encontrado para actualizar: " + id);
}

function deleteRecord(sheetName, id, payload = {}) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);
  if (!sheet) throw new Error("Hoja no encontrada: " + sheetName);
  
  const data = sheet.getDataRange().getValues();
  
  for (let i = 1; i < data.length; i++) {
    if (data[i][0].toString() === id.toString()) {
      sheet.deleteRow(i + 1);
      
      const usuario = payload.__usuario__ || "Desconocido";
      logAction(usuario, "ELIMINAR", sheetName, "ID: " + id);
      
      return { success: true, deletedId: id };
    }
  }
  throw new Error("Registro no encontrado para borrar: " + id);
}
