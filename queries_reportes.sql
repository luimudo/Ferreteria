-- 1. BALANCE: VENTAS VS COMPRAS DEL MES ACTUAL
SELECT 
    MONTHNAME(CURRENT_DATE()) AS mes,
    COALESCE(SUM(v.total), 0) AS total_ventas,
    COALESCE((SELECT SUM(c.total_compra) 
              FROM compras c 
              WHERE MONTH(c.fecha_emision) = MONTH(CURRENT_DATE()) 
              AND YEAR(c.fecha_emision) = YEAR(CURRENT_DATE()) 
              AND c.estado = 'REGISTRADO'), 0) AS total_compras,
    (COALESCE(SUM(v.total), 0) - 
     COALESCE((SELECT SUM(c.total_compra) 
               FROM compras c 
               WHERE MONTH(c.fecha_emision) = MONTH(CURRENT_DATE()) 
               AND YEAR(c.fecha_emision) = YEAR(CURRENT_DATE()) 
               AND c.estado = 'REGISTRADO'), 0)) AS ganancia_bruta
FROM ventas v
WHERE MONTH(v.fecha_emision) = MONTH(CURRENT_DATE()) 
  AND YEAR(v.fecha_emision) = YEAR(CURRENT_DATE()) 
  AND v.estado = 'EMITIDO';

-- 2. ALERTAS: PRODUCTOS CON BAJO STOCK
SELECT 
    id, 
    codigo_barras, 
    nombre, 
    stock_actual, 
    stock_minimo, 
    unidad_medida 
FROM productos 
WHERE stock_actual <= stock_minimo;

-- 3. REPORTE DE DEUDAS (CUENTAS POR COBRAR - CLIENTES)
SELECT 
    c.nombre_razon_social,
    c.telefono,
    COUNT(v.id) as cantidad_ventas_pendientes,
    SUM(v.total) as deuda_total,
    (SUM(v.total) - COALESCE((SELECT SUM(p.monto) FROM pagos_ventas p WHERE p.venta_id = v.id), 0)) as saldo_pendiente
FROM ventas v
JOIN clientes c ON v.cliente_id = c.id
WHERE v.condicion_pago = 'CREDITO' 
  AND v.estado_deuda = 'PENDIENTE' 
  AND v.estado = 'EMITIDO'
GROUP BY c.id, c.nombre_razon_social;

-- 3. REPORTE DE DEUDAS (CUENTAS POR PAGAR - PROVEEDORES)
SELECT 
    p.razon_social,
    p.ruc,
    COUNT(c.id) as compras_pendientes,
    SUM(c.total_compra) as deuda_total
FROM compras c
JOIN proveedores p ON c.proveedor_id = p.id
WHERE c.condicion_pago = 'CREDITO' 
  AND c.estado_deuda = 'PENDIENTE' 
  AND c.estado = 'REGISTRADO'
GROUP BY p.id, p.razon_social;

-- 4. VALORIZADO DE INVENTARIO
SELECT 
    COUNT(*) as total_productos,
    SUM(stock_actual) as total_unidades,
    SUM(stock_actual * precio_compra) as valor_inventario_costo,
    SUM(stock_actual * precio_venta) as valor_inventario_venta_estimado
FROM productos
WHERE estado = 1;
