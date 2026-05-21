/**
 * Genera SQL solo para categoría ALIEXPRESS
 * Agrega a los datos existentes sin borrar nada
 */
const XLSX = require('./backend/node_modules/xlsx');
const fs   = require('fs');
const path = require('path');

const workbook = XLSX.readFile(path.join(__dirname, 'INVENTARIO - PRECIOS.xlsx'));
const sheet    = workbook.Sheets['ALIEXPRESS'];
const rows     = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
const nonEmpty = rows.filter(row => row.some(c => c !== '' && c !== null && c !== undefined));

// Fila 0 es un total, saltar. Procesar desde fila 1.
const dataRows = nonEmpty.slice(1).filter(row => {
    const cantidad = row[0];
    const nombre   = String(row[1] || '').trim();
    return nombre !== '' && typeof cantidad === 'number' && cantidad > 0;
});

console.log(`Productos ALIEXPRESS encontrados: ${dataRows.length}`);
dataRows.forEach((r, i) => console.log(`  [${i+1}] cant=${r[0]} | nombre="${r[1]}" | total=${r[2]}`));

// Obtener el max id de categorias y productos actuales
// categoria ALIEXPRESS = 4 (ya hay 3: JOYAS-REGALOS=1, UTILES=2, COMPRAS EE.UU=3)
const CATEGORIA_ID  = 4;
const PRODUCTO_START = 247; // ya hay 246

let sql = '';
sql += `-- ============================================================\n`;
sql += `-- ADICIÓN CATEGORÍA: ALIEXPRESS\n`;
sql += `-- Se agrega sin borrar datos existentes\n`;
sql += `-- ============================================================\n\n`;

sql += `SET FOREIGN_KEY_CHECKS = 0;\n\n`;

sql += `-- Categoría ALIEXPRESS\n`;
sql += `INSERT INTO categorias (nombre, descripcion, estado, created_at)\n`;
sql += `VALUES ('ALIEXPRESS', NULL, 1, NOW());\n\n`;

sql += `-- Productos ALIEXPRESS (usa el id de la categoría recién insertada)\n`;
sql += `SET @cat_id = LAST_INSERT_ID();\n\n`;

dataRows.forEach(row => {
    const stock      = parseFloat(row[0]) || 0;
    const nombre     = String(row[1]).replace(/'/g, "''").trim();
    const pCompra    = Math.round((parseFloat(row[2]) || 0) * 100) / 100;
    const pVenta     = pCompra;

    sql += `INSERT INTO productos (codigo_barras, nombre, unidad_medida, precio_compra, precio_venta, stock_actual, stock_minimo, estado, categoria_id, created_at, updated_at)\n`;
    sql += `VALUES (NULL, '${nombre}', 'UND', ${pCompra}, ${pVenta}, ${stock}, 1, 1, @cat_id, NOW(), NOW());\n`;
});

sql += `\nSET FOREIGN_KEY_CHECKS = 1;\n\n`;
sql += `-- Verificación\n`;
sql += `SELECT 'categorias' AS tabla, COUNT(*) AS total FROM categorias\n`;
sql += `UNION ALL SELECT 'productos', COUNT(*) FROM productos;\n`;

fs.writeFileSync(path.join(__dirname, 'agregar_aliexpress.sql'), sql, 'utf8');
console.log(`\n✅ SQL generado: agregar_aliexpress.sql`);
console.log(`   Categoría ID: ${CATEGORIA_ID}`);
console.log(`   Productos: ${dataRows.length} insertados con AUTO_INCREMENT`);
