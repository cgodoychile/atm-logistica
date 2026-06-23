// ==========================================
// 1. SCRIPT DE MIGRACIÓN (Ejecutar SOLO UNA VEZ)
// ==========================================
function migrarDatosViejos() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  
  // 1. Migrar Variedades a Especies
  const hojaEspecies = ss.getSheetByName("VARIEDADES") || ss.getSheetByName("ESPECIES");
  if (hojaEspecies) {
    hojaEspecies.setName("ESPECIES");
    const headers = hojaEspecies.getRange(1, 1, 1, hojaEspecies.getLastColumn()).getValues()[0];
    if (headers.indexOf("SIGLA") === -1) {
      hojaEspecies.insertColumnAfter(2);
      hojaEspecies.getRange(1, 3).setValue("SIGLA");
      const lastRow = hojaEspecies.getLastRow();
      if (lastRow > 1) {
        for (let i = 2; i <= lastRow; i++) {
          let nombre = hojaEspecies.getRange(i, 2).getValue().toString();
          let sigla = nombre.substring(0, 4).toUpperCase();
          hojaEspecies.getRange(i, 3).setValue(sigla);
        }
      }
    }
  }

  // 2. Migrar Mesones
  const hojaMesones = ss.getSheetByName("MESONES");
  if (hojaMesones) {
    const headers = hojaMesones.getRange(1, 1, 1, hojaMesones.getLastColumn()).getValues()[0];
    if (headers.indexOf("CODIGO_UNICO") === -1) {
      hojaMesones.insertColumnAfter(3);
      hojaMesones.getRange(1, 4).setValue("CODIGO_UNICO");
      const lastRow = hojaMesones.getLastRow();
      if (lastRow > 1) {
        for (let i = 2; i <= lastRow; i++) {
          hojaMesones.getRange(i, 4).setValue("M" + (i - 1));
        }
      }
    }
  }

  // 3. Migrar Lotes
  const hojaLotes = ss.getSheetByName("LOTES");
  if (hojaLotes) {
    const headers = hojaLotes.getRange(1, 1, 1, hojaLotes.getLastColumn()).getValues()[0];
    if (headers.indexOf("NUMERO_LOTE") === -1) {
      hojaLotes.insertColumnAfter(1);
      hojaLotes.getRange(1, 2).setValue("NUMERO_LOTE");
      hojaLotes.insertColumnsAfter(4, 2);
      hojaLotes.getRange(1, 5).setValue("ANO");
      hojaLotes.getRange(1, 6).setValue("SEMANA");

      const lastRow = hojaLotes.getLastRow();
      if (lastRow > 1) {
        for (let i = 2; i <= lastRow; i++) {
          hojaLotes.getRange(i, 2).setValue("L" + (i - 1));
          let fecha = new Date(hojaLotes.getRange(i, 3).getValue());
          if (!isNaN(fecha.getTime())) {
            hojaLotes.getRange(i, 5).setValue(fecha.getFullYear());
            hojaLotes.getRange(i, 6).setValue(Math.ceil((fecha.getDate() - 1 - fecha.getDay()) / 7));
          }
        }
      }
    }
  }

  // 4. Migrar Bandejas
  const hojaBandejas = ss.getSheetByName("BANDEJAS");
  if (hojaBandejas) {
    const headers = hojaBandejas.getRange(1, 1, 1, hojaBandejas.getLastColumn()).getValues()[0];
    if (headers.indexOf("CODIGO_BANDEJA") === -1) {
      hojaBandejas.insertColumnAfter(1);
      hojaBandejas.getRange(1, 2).setValue("CODIGO_BANDEJA");
      hojaBandejas.getRange(1, 5).setValue("CAVIDADES"); 
      hojaBandejas.insertColumnAfter(5);
      hojaBandejas.getRange(1, 6).setValue("ETAPA");

      const lastRow = hojaBandejas.getLastRow();
      if (lastRow > 1) {
        for (let i = 2; i <= lastRow; i++) {
          hojaBandejas.getRange(i, 2).setValue("B" + (i - 1));
          hojaBandejas.getRange(i, 6).setValue("En proceso");
        }
      }
    }
  }
}

// ==========================================
// 1.5. SCRIPT PARA FORZAR IDS SECUENCIALES ULTRA RÁPIDO (Ejecutar SOLO UNA VEZ)
// ==========================================
function forzarIDsSecuenciales() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var idMap = {}; // Diccionario para guardar qué ID viejo cambió a qué ID nuevo

  // Función OPTIMIZADA: Solo lee y escribe la columna 1 (ID)
  function reIdSheet(sheetName, prefix) {
    var sheet = ss.getSheetByName(sheetName);
    if (!sheet) return;
    var lastRow = sheet.getLastRow();
    if (lastRow <= 1) return;
    
    // Solo leemos la columna 1, desde la fila 2
    var range = sheet.getRange(2, 1, lastRow - 1, 1);
    var ids = range.getValues();
    var changed = false;
    
    for (var i = 0; i < ids.length; i++) {
      var oldId = ids[i][0];
      if (!oldId) continue; // Salta filas vacías
      
      var newId = prefix + ("000" + (i + 1)).slice(-3); // Genera 001, 002...
      
      if (oldId.toString() !== newId) {
        idMap[oldId.toString()] = newId;
        ids[i][0] = newId;
        changed = true;
      }
    }
    
    if (changed) {
      range.setValues(ids); // Solo reescribe la columna 1, 100x más rápido
    }
  }

  // 1. Generar nuevos IDs primarios
  reIdSheet("VIVEROS", "VIV");
  reIdSheet("MESONES", "MES");
  reIdSheet("ESPECIES", "ESP");
  reIdSheet("LOTES", "LOT");
  reIdSheet("BANDEJAS", "BAN");
  reIdSheet("MORTALIDAD", "MOR");
  reIdSheet("CRECIMIENTO", "CRE");
  reIdSheet("MOVIMIENTOS", "MOV");

  // Función OPTIMIZADA para llaves foráneas
  function updateFKs(sheetName, colIndexes) {
    var sheet = ss.getSheetByName(sheetName);
    if (!sheet) return;
    var lastRow = sheet.getLastRow();
    if (lastRow <= 1) return;
    
    // Leemos toda la tabla porque necesitamos varias columnas, pero reescribimos solo si hay cambios
    var range = sheet.getRange(2, 1, lastRow - 1, sheet.getLastColumn());
    var data = range.getValues();
    var changed = false;
    
    for (var i = 0; i < data.length; i++) {
      for (var k = 0; k < colIndexes.length; k++) {
        var col = colIndexes[k]; // Recordar: en data[], el index 0 es la columna 1 de Excel.
        var oldFk = data[i][col];
        if (oldFk && idMap[oldFk.toString()]) {
          data[i][col] = idMap[oldFk.toString()];
          changed = true;
        }
      }
    }
    if (changed) {
      range.setValues(data);
    }
  }

  // 2. Actualizar las referencias cruzadas
  // colIndexes son índices de arreglo base-0. (ej. ID_VIVERO en hoja MESONES es columna B -> index 1)
  updateFKs("MESONES", [1]);
  updateFKs("LOTES", [3]);
  updateFKs("BANDEJAS", [2, 3]);
  updateFKs("MORTALIDAD", [2]);
  updateFKs("CRECIMIENTO", [2]);
  updateFKs("MOVIMIENTOS", [2, 3, 4]);

  console.log("Migración completada con éxito");
}

// ==========================================
// 2. CODIGO APP SCRIPT ACTUALIZADO Y COMPLETO
// ==========================================

function doPost(e) {
  var output = { success: false };
  
  // CORS Handling
  if (typeof e === 'undefined') {
    return ContentService.createTextOutput(JSON.stringify({error: "No data received"})).setMimeType(ContentService.MimeType.JSON);
  }

  try {
    var req = JSON.parse(e.postData.contents);
    var action = req.action;
    var payload = req.payload;
    
    switch(action) {
      case "GET_ALL_DATA":
        output.data = getAllData();
        output.success = true;
        break;
        
      case "LOGIN":
        output.data = loginUser(payload.pin);
        output.success = true;
        break;
      
      // === VIVEROS ===
      case "CREATE_VIVERO":
        var newIdViv = generateSequentialId("VIVEROS", "VIV");
        output.data = createRow("VIVEROS", [newIdViv, payload.nombre, payload.ubicacion, payload.responsable, payload.activo !== false]);
        output.success = true;
        break;
      case "UPDATE_VIVERO":
        updateRow("VIVEROS", payload.id, [payload.id, payload.nombre, payload.ubicacion, payload.responsable, payload.activo !== false]);
        output.success = true;
        break;
      case "DELETE_VIVERO":
        deleteRow("VIVEROS", payload.id);
        output.success = true;
        break;

      // === MESONES ===
      case "CREATE_MESON":
        var newIdMeson = generateSequentialId("MESONES", "MES");
        output.data = createRow("MESONES", [newIdMeson, payload.idVivero, payload.nombre, payload.codigoUnico, payload.capacidadBandejas]);
        output.success = true;
        break;
      case "UPDATE_MESON":
        updateRow("MESONES", payload.id, [payload.id, payload.idVivero, payload.nombre, payload.codigoUnico, payload.capacidadBandejas]);
        output.success = true;
        break;
      case "DELETE_MESON":
        deleteRow("MESONES", payload.id);
        output.success = true;
        break;

      // === ESPECIES ===
      case "CREATE_ESPECIE":
        var newIdEsp = generateSequentialId("ESPECIES", "ESP");
        output.data = createRow("ESPECIES", [newIdEsp, payload.nombre, payload.sigla, payload.activa]);
        output.success = true;
        break;
      case "UPDATE_ESPECIE":
        updateRow("ESPECIES", payload.id, [payload.id, payload.nombre, payload.sigla, payload.activa]);
        output.success = true;
        break;
      case "DELETE_ESPECIE":
        deleteRow("ESPECIES", payload.id);
        output.success = true;
        break;

      // === LOTES ===
      case "CREATE_LOTE":
        var newIdLot = generateSequentialId("LOTES", "LOT");
        output.data = createRow("LOTES", [newIdLot, payload.numeroLote, payload.fechaSiembra, payload.idEspecie, payload.ano, payload.semana, payload.cantidadInicial, payload.observaciones]);
        output.success = true;
        break;
      case "UPDATE_LOTE":
        updateRow("LOTES", payload.id, [payload.id, payload.numeroLote, payload.fechaSiembra, payload.idEspecie, payload.ano, payload.semana, payload.cantidadInicial, payload.observaciones]);
        output.success = true;
        break;
      case "DELETE_LOTE":
        deleteRow("LOTES", payload.id);
        output.success = true;
        break;

      // === BANDEJAS ===
      case "CREATE_BANDEJA":
        var newIdBan = generateSequentialId("BANDEJAS", "BAN");
        output.data = createRow("BANDEJAS", [newIdBan, payload.codigoBandeja, payload.idLote, payload.idMeson, payload.cavidades, payload.etapa, payload.plantasActuales, payload.fechaIngreso]);
        output.success = true;
        break;
      case "UPDATE_BANDEJA":
        updateRow("BANDEJAS", payload.id, [payload.id, payload.codigoBandeja, payload.idLote, payload.idMeson, payload.cavidades, payload.etapa, payload.plantasActuales, payload.fechaIngreso]);
        output.success = true;
        break;
      case "DELETE_BANDEJA":
        deleteRow("BANDEJAS", payload.id);
        output.success = true;
        break;

      // === MORTALIDAD ===
      case "CREATE_MORTALIDAD":
        var newIdMor = generateSequentialId("MORTALIDAD", "MOR");
        output.data = createRow("MORTALIDAD", [newIdMor, payload.fecha, payload.idBandeja, payload.cantidad, payload.tipoMuerte, payload.observacion]);
        restarPlantasBandeja(payload.idBandeja, payload.cantidad);
        output.success = true;
        break;
        
      // === CRECIMIENTO ===
      case "CREATE_CRECIMIENTO":
        var newIdCre = generateSequentialId("CRECIMIENTO", "CRE");
        output.data = createRow("CRECIMIENTO", [newIdCre, payload.fecha, payload.idBandeja, payload.alturaPromedio, payload.diametro, payload.observacion]);
        output.success = true;
        break;

      // === MOVIMIENTO ===
      case "CREATE_MOVIMIENTO":
        var newIdMov = generateSequentialId("MOVIMIENTOS", "MOV");
        output.data = createRow("MOVIMIENTOS", [newIdMov, payload.fecha, payload.idBandeja, payload.desdeMeson, payload.haciaMeson, payload.usuario]);
        moverBandeja(payload.idBandeja, payload.haciaMeson);
        output.success = true;
        break;
      // === MANEJOS ===
      case "CREATE_MANEJO":
        var newIdManejo = generateSequentialId("MANEJOS", "MNJ");
        output.data = createRow("MANEJOS", [newIdManejo, payload.idLugar, payload.tipoLugar, payload.fecha, payload.tipoManejo, payload.usuario, payload.observaciones]);
        output.success = true;
        break;
        
      // === MANTENCIONES ===
      case "CREATE_MANTENCION":
        var newIdMan = generateSequentialId("MANTENCIONES", "MNT");
        output.data = createRow("MANTENCIONES", [newIdMan, payload.idBandeja, payload.fecha, payload.tipoMantencion, payload.usuario, payload.observaciones]);
        output.success = true;
        break;

      // === METAS ===
      case "CREATE_META":
        var newIdMeta = generateSequentialId("METAS", "MET");
        output.data = createRow("METAS", [newIdMeta, payload.mes, payload.ano, payload.cantidadObjetivo, payload.observaciones]);
        output.success = true;
        break;
        
      default:
        output.error = "Acción no reconocida: " + action;
    }
  } catch (error) {
    output.error = error.message || error.toString();
  }
  
  return ContentService.createTextOutput(JSON.stringify(output)).setMimeType(ContentService.MimeType.JSON);
}

// ==========================================
// FUNCIONES AUXILIARES (HELPERS)
// ==========================================

function loginUser(pin) {
  var data = sheetToObjects("USUARIOS");
  for (var i = 0; i < data.length; i++) {
    if (data[i].pin == pin && data[i].activo) {
      delete data[i].pin;
      return data[i];
    }
  }
  throw new Error("PIN incorrecto o usuario inactivo");
}

function ensureHeaders(sheetName, headers) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);
  if (sheet && sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  }
}

function getAllData() {
  ensureHeaders("MANEJOS", ["ID", "ID_LUGAR", "TIPO_LUGAR", "FECHA", "TIPO_MANEJO", "USUARIO", "OBSERVACIONES"]);
  ensureHeaders("MANTENCIONES", ["ID", "ID_BANDEJA", "FECHA", "TIPO_MANTENCION", "USUARIO", "OBSERVACIONES"]);
  ensureHeaders("METAS", ["ID", "MES", "ANO", "CANTIDAD_OBJETIVO", "OBSERVACIONES"]);

  return {
    viveros: sheetToObjects("VIVEROS"),
    mesones: sheetToObjects("MESONES"),
    especies: sheetToObjects("ESPECIES"),
    lotes: sheetToObjects("LOTES"),
    bandejas: sheetToObjects("BANDEJAS"),
    movimientos: sheetToObjects("MOVIMIENTOS"),
    mortalidad: sheetToObjects("MORTALIDAD"),
    crecimientos: sheetToObjects("CRECIMIENTO"),
    manejos: sheetToObjects("MANEJOS"),
    mantenciones: sheetToObjects("MANTENCIONES"),
    metas: sheetToObjects("METAS")
  };
}

function sheetToObjects(sheetName) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);
  if (!sheet) return [];
  var data = sheet.getDataRange().getValues();
  if (data.length <= 1) return []; 
  
  var headers = data[0];
  var result = [];
  
  for (var i = 1; i < data.length; i++) {
    // Ultra rápido: si la celda de ID (columna 1) y la siguiente están vacías, ignoramos la fila entera
    if (data[i][0] === "" && data[i][1] === "") continue;

    var obj = {};
    for (var j = 0; j < headers.length; j++) {
      var key = toCamelCase(headers[j]);
      var value = data[i][j];
      
      if (value instanceof Date) {
        value = value.toISOString().split('T')[0];
      }
      obj[key] = value;
    }
    result.push(obj);
  }
  return result;
}

function toCamelCase(str) {
  if (!str) return "";
  var s = str.toString().toLowerCase();
  return s.replace(/_([a-z])/g, function (g) { return g[1].toUpperCase(); });
}

function createRow(sheetName, rowData) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);
  if (!sheet) throw new Error("Hoja no encontrada: " + sheetName);
  sheet.appendRow(rowData);
  return { id: rowData[0] };
}

function updateRow(sheetName, id, rowData) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);
  if (!sheet) throw new Error("Hoja no encontrada: " + sheetName);
  var data = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (data[i][0] == id) {
      sheet.getRange(i + 1, 1, 1, rowData.length).setValues([rowData]);
      return true;
    }
  }
  throw new Error("Registro no encontrado para actualizar en " + sheetName);
}

function deleteRow(sheetName, id) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);
  if (!sheet) throw new Error("Hoja no encontrada: " + sheetName);
  var data = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (data[i][0] == id) {
      sheet.deleteRow(i + 1);
      return true;
    }
  }
  throw new Error("Registro no encontrado para eliminar en " + sheetName);
}

function generateSequentialId(sheetName, prefix) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);
  if (!sheet) return prefix + "001";
  var data = sheet.getDataRange().getValues();
  var maxNum = 0;
  for (var i = 1; i < data.length; i++) {
    var currentId = data[i][0] ? data[i][0].toString() : "";
    if (currentId.indexOf(prefix) === 0) {
      var numStr = currentId.substring(prefix.length);
      var num = parseInt(numStr, 10);
      if (!isNaN(num) && num > maxNum) {
        maxNum = num;
      }
    }
  }
  maxNum++;
  var paddedNum = ("000" + maxNum).slice(-3); // Asegura al menos 3 digitos (001, 002)
  return prefix + paddedNum;
}

function restarPlantasBandeja(idBandeja, cantidadMuerta) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("BANDEJAS");
  var data = sheet.getDataRange().getValues();
  // id, codigoBandeja, idLote, idMeson, cavidades, etapa, plantasActuales, fechaIngreso
  // Índice 0 es ID. Índice 6 es PLANTAS_ACTUALES (Columna G)
  for (var i = 1; i < data.length; i++) {
    if (data[i][0] == idBandeja) {
      var actuales = parseInt(data[i][6]) || 0; 
      var vivas = actuales - cantidadMuerta;
      if (vivas < 0) vivas = 0;
      sheet.getRange(i + 1, 7).setValue(vivas);
      break;
    }
  }
}

function moverBandeja(idBandeja, idNuevoMeson) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("BANDEJAS");
  var data = sheet.getDataRange().getValues();
  // Índice 3 es ID_MESON (Columna D)
  for (var i = 1; i < data.length; i++) {
    if (data[i][0] == idBandeja) {
      sheet.getRange(i + 1, 4).setValue(idNuevoMeson);
      break;
    }
  }
}
