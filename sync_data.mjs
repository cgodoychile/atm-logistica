import fs from 'fs';
import { execSync } from 'child_process';

const GAS_URL = 'https://script.google.com/macros/s/AKfycbyLdWUBU0CUOAnIaZyDwT0L2bA9dKxzuoaihNubChyX_iBl5dDt-gk-XfuJqX1lPijfIg/exec';

async function run() {
  console.log("Fetching data from Google Apps Script...");
  const response = await fetch(GAS_URL, {
    method: 'POST',
    body: JSON.stringify({ action: 'GET_ALL_DATA', payload: {} })
  });
  const text = await response.text();
  const json = JSON.parse(text);
  
  if (!json.success) {
    console.error("Error fetching data:", json);
    return;
  }
  
  const data = json.data;
  // Añadimos SET NAMES utf8mb4 al inicio del SQL para asegurar la codificación
  let sql = 'USE atm_viveros;\nSET NAMES utf8mb4;\nSET FOREIGN_KEY_CHECKS = 0;\n';
  
  const tableMapping = {
    usuarios: 'usuarios',
    viveros: 'viveros',
    mesones: 'mesones',
    especies: 'especies',
    lotes: 'lotes',
    bandejas: 'bandejas',
    movimientos: 'movimientos',
    mortalidad: 'mortalidad',
    crecimientos: 'crecimiento',
    manejos: 'manejos',
    mantenciones: 'mantenciones',
    metas: 'metas',
    clima: 'clima',
    aplicaciones: 'aplicaciones',
    auditoria: 'auditoria'
  };

  for (const [key, rows] of Object.entries(data)) {
    if (!tableMapping[key]) continue;
    const tableName = tableMapping[key];
    
    // TRUNCATE table to avoid duplicates if run multiple times
    sql += `TRUNCATE TABLE ${tableName};\n`;
    
    if (!Array.isArray(rows) || rows.length === 0) continue;
    
    for (const row of rows) {
      const columns = Object.keys(row);
      const values = Object.values(row).map(v => {
        if (v === null || v === undefined || v === '') return 'NULL';
        if (typeof v === 'boolean') return v ? '1' : '0';
        if (typeof v === 'string') {
          // Escape quotes
          const escaped = v.replace(/'/g, "''");
          return `'${escaped}'`;
        }
        return `'${v}'`;
      });
      
      sql += `INSERT INTO ${tableName} (${columns.join(', ')}) VALUES (${values.join(', ')});\n`;
    }
  }
  
  sql += 'SET FOREIGN_KEY_CHECKS = 1;\n';
  fs.writeFileSync('data.sql', sql, 'utf8');
  console.log("data.sql generated successfully!");
  
  console.log("Importing to MySQL...");
  execSync('cmd /c "C:\\xampp\\mysql\\bin\\mysql.exe -u root --default-character-set=utf8mb4 atm_viveros < data.sql"');
  console.log("Import complete! Encoding fixed.");
}

run();
