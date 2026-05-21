const XLSX = require('./backend/node_modules/xlsx');
const path = require('path');

const filePath = path.join(__dirname, 'INVENTARIO - PRECIOS.xlsx');
const workbook = XLSX.readFile(filePath);

// Mostrar TODAS las filas con datos por hoja
workbook.SheetNames.forEach(sheetName => {
    const sheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
    const nonEmpty = data.filter(row => row.some(c => c !== '' && c !== null && c !== undefined));
    console.log(`\n=== Hoja: "${sheetName}" (${nonEmpty.length} filas) ===`);
    nonEmpty.forEach((row, i) => {
        console.log(`  [${i}] ${JSON.stringify(row)}`);
    });
});
