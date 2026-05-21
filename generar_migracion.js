/**
 * GENERADOR DE MIGRACIÓN - INVENTARIO EXCEL → MySQL
 *
 * Uso: node generar_migracion.js
 * Genera: migracion_inventario.sql
 *
 * Categorías usadas (hojas del Excel):
 *   - JOYAS - REGALOS
 *   - UTILES
 *   - ALIEXPRESS
 *   - COMPRAS EE.UU
 *
 * Hojas ignoradas: LISTAS COMPRADAS, VICTORIA SECRET
 */

const XLSX = require('./backend/node_modules/xlsx');
const fs   = require('fs');
const path = require('path');

const EXCEL_FILE  = path.join(__dirname, 'INVENTARIO - PRECIOS.xlsx');
const OUTPUT_FILE = path.join(__dirname, 'migracion_inventario.sql');

// Hojas a procesar y cómo leer sus columnas
const HOJAS_CONFIG = {
    'JOYAS - REGALOS': {
        // Header fila 0: Cantidad | Descripción | PRECIO COSTO | PRECIO UNITARIO | | PRECIO DE VENTA
        headerRow: 0,
        colStock:       0,  // Cantidad
        colNombre:      1,  // Descripción
        colPrecioCompra: 3, // PRECIO UNITARIO (costo por unidad)
        colPrecioVenta:  5, // PRECIO DE VENTA
        colUnidad:      -1,
    },
    'UTILES': {
        // Header fila 0: Cantidad | Descripción | PRECIO COSTO | PRECIO COSTO UNIT | | | PRECIO VENTA | UNIDAD
        headerRow: 0,
        colStock:       0,
        colNombre:      1,
        colPrecioCompra: 3, // PRECIO COSTO UNIT
        colPrecioVenta:  6, // precio de venta (columna sin cabecera)
        colUnidad:       7, // "c/u", "C/U", etc.
    },
    'ALIEXPRESS': {
        // Fila 0 es un total, fila 1 en adelante son productos
        // Columnas: Cantidad | Descripción | Precio total
        headerRow: -1, // no hay cabecera real
        colStock:       0,
        colNombre:      1,
        colPrecioCompra: 2, // precio total → dividir entre cantidad para obtener unit
        colPrecioVenta:  -1, // no tiene, se calculará con 30% de margen
        colUnidad:      -1,
    },
    'COMPRAS EE.UU': {
        // Header fila 0: Cantidad | Descripción/codigo | Precio USD | S/. | PV | | | Nombre descriptivo
        headerRow: 0,
        colStock:       0,
        colNombre:      7,  // Nombre descriptivo (col 1 tiene el código)
        colNombreFallback: 1, // Si col 7 vacío, usar col 1
        colPrecioCompra: 3, // S/. (soles)
        colPrecioVenta:  4, // PV (precio de venta)
        colUnidad:      -1,
    },
};

const HOJAS_IGNORAR = new Set(['LISTAS COMPRADAS', 'VICTORIA SECRET', 'ALIEXPRESS']);

// ─── Helpers ────────────────────────────────────────────────────────────────

function escSql(str) {
    if (str === null || str === undefined) return 'NULL';
    return `'${String(str).replace(/'/g, "''").replace(/\\/g, '\\\\').trim()}'`;
}

function toDecimal(val) {
    if (val === '' || val === null || val === undefined) return null;
    const n = parseFloat(val);
    return isNaN(n) ? null : Math.round(n * 100) / 100;
}

function mapUnidad(raw) {
    if (!raw) return 'UND';
    const u = String(raw).trim().toUpperCase();
    if (u === 'KG')   return 'KG';
    if (u === 'M')    return 'M';
    if (u === 'LT')   return 'LT';
    if (u === 'CAJA') return 'CAJA';
    return 'UND';
}

// ─── Leer Excel ─────────────────────────────────────────────────────────────

const workbook = XLSX.readFile(EXCEL_FILE);
const now = new Date().toISOString().slice(0, 19).replace('T', ' ');

let sql = '';

sql += `-- ============================================================\n`;
sql += `-- MIGRACIÓN DE INVENTARIO DESDE EXCEL\n`;
sql += `-- Generado: ${now}\n`;
sql += `-- ============================================================\n\n`;

sql += `SET FOREIGN_KEY_CHECKS = 0;\n\n`;

// ─── Limpiar tablas (respetando dependencias) ─────────────────────────────

sql += `-- ------------------------------------------------------------\n`;
sql += `-- 1. LIMPIAR DATOS EXISTENTES\n`;
sql += `-- ------------------------------------------------------------\n`;
sql += `DELETE FROM detalle_ventas;\n`;
sql += `DELETE FROM pagos_ventas;\n`;
sql += `DELETE FROM ventas;\n`;
sql += `DELETE FROM detalle_compras;\n`;
sql += `DELETE FROM compras;\n`;
sql += `DELETE FROM productos;\n`;
sql += `DELETE FROM categorias;\n`;
sql += `DELETE FROM proveedores;\n`;
sql += `DELETE FROM clientes;\n\n`;

// Reset auto-increment
sql += `ALTER TABLE detalle_ventas  AUTO_INCREMENT = 1;\n`;
sql += `ALTER TABLE pagos_ventas    AUTO_INCREMENT = 1;\n`;
sql += `ALTER TABLE ventas          AUTO_INCREMENT = 1;\n`;
sql += `ALTER TABLE detalle_compras AUTO_INCREMENT = 1;\n`;
sql += `ALTER TABLE compras         AUTO_INCREMENT = 1;\n`;
sql += `ALTER TABLE productos       AUTO_INCREMENT = 1;\n`;
sql += `ALTER TABLE categorias      AUTO_INCREMENT = 1;\n`;
sql += `ALTER TABLE proveedores     AUTO_INCREMENT = 1;\n`;
sql += `ALTER TABLE clientes        AUTO_INCREMENT = 1;\n\n`;

// ─── Cliente VARIOS ───────────────────────────────────────────────────────

sql += `-- ------------------------------------------------------------\n`;
sql += `-- 2. CLIENTE VARIOS\n`;
sql += `-- ------------------------------------------------------------\n`;
sql += `INSERT INTO clientes (id, tipo_documento, numero_documento, nombre_razon_social, direccion, telefono, email, created_at)\n`;
sql += `VALUES (1, 'DNI', '00000000', 'VARIOS', NULL, NULL, NULL, NOW());\n\n`;

// ─── Categorías y productos ───────────────────────────────────────────────

sql += `-- ------------------------------------------------------------\n`;
sql += `-- 3. CATEGORÍAS Y PRODUCTOS\n`;
sql += `-- ------------------------------------------------------------\n`;

let categoriaId = 1;
let productoId  = 1;

workbook.SheetNames.forEach(sheetName => {
    if (HOJAS_IGNORAR.has(sheetName)) return;

    const cfg   = HOJAS_CONFIG[sheetName];
    if (!cfg) {
        console.warn(`[ADVERTENCIA] Hoja "${sheetName}" no tiene configuración definida, se omite.`);
        return;
    }

    const sheet  = workbook.Sheets[sheetName];
    const rows   = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });

    // Filtrar filas vacías
    const dataRows = rows.filter(row => row.some(c => c !== '' && c !== null && c !== undefined));

    // Determinar desde qué fila empiezan los datos (saltear header)
    const startRow = cfg.headerRow >= 0 ? cfg.headerRow + 1 : 1;

    // Insertar categoría
    sql += `\n-- Categoría: ${sheetName}\n`;
    sql += `INSERT INTO categorias (id, nombre, descripcion, estado, created_at)\n`;
    sql += `VALUES (${categoriaId}, ${escSql(sheetName)}, NULL, 1, NOW());\n\n`;

    let productosInsertados = 0;

    dataRows.slice(startRow).forEach((row) => {
        const stock = toDecimal(row[cfg.colStock]);
        let nombre  = String(row[cfg.colNombre] || '').trim();

        // Fallback nombre para COMPRAS EE.UU
        if (!nombre && cfg.colNombreFallback !== undefined) {
            nombre = String(row[cfg.colNombreFallback] || '').trim();
        }

        // Saltar filas sin nombre o sin datos relevantes
        if (!nombre) return;

        let precioCompra = toDecimal(row[cfg.colPrecioCompra]);
        let precioVenta  = cfg.colPrecioVenta >= 0 ? toDecimal(row[cfg.colPrecioVenta]) : null;

        // ALIEXPRESS: precio en col 2 es total → calcular unitario
        if (sheetName === 'ALIEXPRESS' && precioCompra !== null && stock && stock > 0) {
            precioCompra = Math.round((precioCompra / stock) * 100) / 100;
        }

        // Si no hay precio de venta, calcular con 30% de margen
        if ((precioVenta === null || precioVenta === 0) && precioCompra !== null) {
            precioVenta = Math.round(precioCompra * 1.30 * 100) / 100;
        }

        const unidadRaw = cfg.colUnidad >= 0 ? row[cfg.colUnidad] : null;
        const unidad    = mapUnidad(unidadRaw);

        const stockActual  = stock !== null ? stock : 0;
        const stockMinimo  = 1;
        const pCompra      = precioCompra !== null ? precioCompra : 0;
        const pVenta       = precioVenta  !== null ? precioVenta  : 0;

        sql += `INSERT INTO productos (id, codigo_barras, nombre, unidad_medida, precio_compra, precio_venta, stock_actual, stock_minimo, estado, categoria_id, created_at, updated_at)\n`;
        sql += `VALUES (${productoId}, NULL, ${escSql(nombre)}, '${unidad}', ${pCompra}, ${pVenta}, ${stockActual}, ${stockMinimo}, 1, ${categoriaId}, NOW(), NOW());\n`;

        productoId++;
        productosInsertados++;
    });

    console.log(`✓ Categoría "${sheetName}": ${productosInsertados} productos`);
    categoriaId++;
});

sql += `\nSET FOREIGN_KEY_CHECKS = 1;\n\n`;
sql += `-- Verificación\n`;
sql += `SELECT 'categorias' AS tabla, COUNT(*) AS total FROM categorias\n`;
sql += `UNION ALL SELECT 'productos', COUNT(*) FROM productos\n`;
sql += `UNION ALL SELECT 'clientes', COUNT(*) FROM clientes;\n`;

fs.writeFileSync(OUTPUT_FILE, sql, 'utf8');
console.log(`\n✅ Archivo generado: ${OUTPUT_FILE}`);
console.log(`   Total categorías: ${categoriaId - 1}`);
console.log(`   Total productos:  ${productoId - 1}`);
