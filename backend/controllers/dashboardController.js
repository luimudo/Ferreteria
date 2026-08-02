const sequelize = require('../config/database');
const { QueryTypes } = require('sequelize');

// Convierte lo que devuelve MySQL (Date object o string) a 'YYYY-MM-DD'
const toDateStr = (val) => {
    if (!val) return null;
    if (val instanceof Date) return val.toISOString().slice(0, 10);
    return String(val).slice(0, 10);
};

const getResumen = async (req, res) => {
    try {
        // Las ventas anteriores al fix pueden tener fecha_emision = NULL.
        // COALESCE(fecha_emision, created_at) cubre ambos casos.

        // 1. Ventas de hoy
        const [ventasHoy] = await sequelize.query(
            `SELECT COUNT(*) as \`count\`, COALESCE(SUM(total), 0) as total
             FROM ventas
             WHERE negocio_id = :negocioId
               AND DATE(COALESCE(fecha_emision, created_at)) = CURDATE()
               AND estado = 'EMITIDO'`,
            { type: QueryTypes.SELECT, replacements: { negocioId: req.negocioId } }
        );

        // 2. Ventas del mes
        const [ventasMes] = await sequelize.query(
            `SELECT COUNT(*) as \`count\`, COALESCE(SUM(total), 0) as total
             FROM ventas
             WHERE negocio_id = :negocioId
               AND MONTH(COALESCE(fecha_emision, created_at)) = MONTH(CURDATE())
               AND YEAR(COALESCE(fecha_emision, created_at)) = YEAR(CURDATE())
               AND estado = 'EMITIDO'`,
            { type: QueryTypes.SELECT, replacements: { negocioId: req.negocioId } }
        );

        // 3. Compras del mes
        const [comprasMes] = await sequelize.query(
            `SELECT COUNT(*) as \`count\`, COALESCE(SUM(total_compra), 0) as total
             FROM compras
             WHERE negocio_id = :negocioId
               AND MONTH(COALESCE(fecha_emision, created_at)) = MONTH(CURDATE())
               AND YEAR(COALESCE(fecha_emision, created_at)) = YEAR(CURDATE())
               AND estado = 'REGISTRADO'`,
            { type: QueryTypes.SELECT, replacements: { negocioId: req.negocioId } }
        );

        // 4. Ganancia bruta = ventas mes - compras mes
        const gananciaBruta = parseFloat(ventasMes.total) - parseFloat(comprasMes.total);

        // 5. Ventas por día (últimos 30 días)
        const ventasPorDia = await sequelize.query(
            `SELECT DATE(COALESCE(fecha_emision, created_at)) as dia,
                    COALESCE(SUM(total), 0) as total
             FROM ventas
             WHERE negocio_id = :negocioId
               AND COALESCE(fecha_emision, created_at) >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
               AND estado = 'EMITIDO'
             GROUP BY DATE(COALESCE(fecha_emision, created_at))
             ORDER BY dia ASC`,
            { type: QueryTypes.SELECT, replacements: { negocioId: req.negocioId } }
        );

        // 6. Top 5 productos más vendidos del mes
        const topProductos = await sequelize.query(
            `SELECT p.nombre,
                    SUM(dv.cantidad) as total_vendido,
                    SUM(dv.subtotal) as total_ingresos
             FROM detalle_ventas dv
             JOIN productos p ON dv.producto_id = p.id
             JOIN ventas v ON dv.venta_id = v.id
             WHERE v.negocio_id = :negocioId
               AND MONTH(COALESCE(v.fecha_emision, v.created_at)) = MONTH(CURDATE())
               AND YEAR(COALESCE(v.fecha_emision, v.created_at)) = YEAR(CURDATE())
               AND v.estado = 'EMITIDO'
             GROUP BY p.id, p.nombre
             ORDER BY total_vendido DESC
             LIMIT 5`,
            { type: QueryTypes.SELECT, replacements: { negocioId: req.negocioId } }
        );

        // 7. Alertas de stock bajo
        const alertasStock = await sequelize.query(
            `SELECT nombre, stock_actual, stock_minimo
             FROM productos
             WHERE negocio_id = :negocioId AND stock_actual <= stock_minimo AND estado = 1
             LIMIT 10`,
            { type: QueryTypes.SELECT, replacements: { negocioId: req.negocioId } }
        );

        res.json({
            ventas_hoy: {
                count: parseInt(ventasHoy.count),
                total: parseFloat(ventasHoy.total)
            },
            ventas_mes: {
                count: parseInt(ventasMes.count),
                total: parseFloat(ventasMes.total)
            },
            compras_mes: {
                count: parseInt(comprasMes.count),
                total: parseFloat(comprasMes.total)
            },
            ganancia_bruta: gananciaBruta,
            ventas_por_dia: ventasPorDia.map(r => ({
                // Normalizar a string 'YYYY-MM-DD' sin importar si MySQL devuelve Date o string
                dia: toDateStr(r.dia),
                total: parseFloat(r.total)
            })),
            top_productos: topProductos.map(r => ({
                nombre: r.nombre,
                total_vendido: parseFloat(r.total_vendido),
                total_ingresos: parseFloat(r.total_ingresos)
            })),
            alertas_stock: alertasStock.map(r => ({
                nombre: r.nombre,
                stock_actual: parseFloat(r.stock_actual),
                stock_minimo: parseFloat(r.stock_minimo)
            }))
        });

    } catch (error) {
        console.error('Error en dashboard:', error);
        res.status(500).json({ error: error.message });
    }
};

module.exports = { getResumen };
