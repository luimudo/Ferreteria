const sequelize = require('../config/database');
const { QueryTypes } = require('sequelize');

exports.getMovimientos = async (req, res) => {
    try {
        const desde = req.query.desde || '2000-01-01';
        const hasta = req.query.hasta || '2999-12-31';
        const replacements = { negocioId: req.negocioId, desde, hasta };
        const movimientos = await sequelize.query(`
            SELECT * FROM (
                SELECT v.fecha_emision AS fecha, 'INGRESO' AS tipo, 'VENTA CONTADO' AS concepto,
                       CONCAT(v.tipo_comprobante, ' ', v.serie, '-', v.numero) AS referencia,
                       v.total AS ingreso, 0 AS egreso
                FROM ventas v
                WHERE v.negocio_id = :negocioId AND v.estado = 'EMITIDO' AND v.condicion_pago = 'CONTADO'
                  AND DATE(v.fecha_emision) BETWEEN :desde AND :hasta
                UNION ALL
                SELECT p.fecha_pago AS fecha, 'INGRESO' AS tipo, 'ABONO DE CRÉDITO' AS concepto,
                       CONCAT(v.tipo_comprobante, ' ', v.serie, '-', v.numero) AS referencia,
                       p.monto AS ingreso, 0 AS egreso
                FROM pagos_ventas p JOIN ventas v ON v.id = p.venta_id
                WHERE p.negocio_id = :negocioId AND v.estado = 'EMITIDO' AND v.condicion_pago = 'CREDITO'
                  AND DATE(p.fecha_pago) BETWEEN :desde AND :hasta
                UNION ALL
                SELECT c.fecha_emision AS fecha, 'EGRESO' AS tipo, 'COMPRA CONTADO' AS concepto,
                       CONCAT(COALESCE(c.tipo_comprobante, 'COMPRA'), ' ', COALESCE(c.numero, '')) AS referencia,
                       0 AS ingreso, c.total_compra AS egreso
                FROM compras c
                WHERE c.negocio_id = :negocioId AND c.estado = 'REGISTRADO' AND c.condicion_pago = 'CONTADO'
                  AND DATE(c.fecha_emision) BETWEEN :desde AND :hasta
            ) movimientos ORDER BY fecha ASC, tipo ASC`, { replacements, type: QueryTypes.SELECT });

        let saldo = 0;
        const detalle = movimientos.map((movimiento) => {
            const ingreso = Number(movimiento.ingreso || 0);
            const egreso = Number(movimiento.egreso || 0);
            saldo += ingreso - egreso;
            return { ...movimiento, ingreso, egreso, saldo: Number(saldo.toFixed(2)) };
        });
        res.json({ desde, hasta, ingresos: detalle.reduce((s, m) => s + m.ingreso, 0), egresos: detalle.reduce((s, m) => s + m.egreso, 0), saldo: Number(saldo.toFixed(2)), movimientos: detalle });
    } catch (error) { res.status(500).json({ error: error.message }); }
};
