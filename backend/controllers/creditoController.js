const { Venta, PagoVenta, Cliente, DetalleVenta, Producto } = require('../models');
const { Op } = require('sequelize');
const sequelize = require('../config/database');
const { QueryTypes } = require('sequelize');
const { tenantWhere } = require('../utils/tenant');

/**
 * GET /api/creditos
 * Lista ventas a crédito con total abonado y saldo pendiente
 */
const getCreditos = async (req, res) => {
    try {
        const { estado_deuda } = req.query; // PENDIENTE | PAGADO | (vacío = todos)

        const where = tenantWhere(req, {
            condicion_pago: 'CREDITO',
            estado: 'EMITIDO'
        });

        if (estado_deuda) {
            where.estado_deuda = estado_deuda;
        }

        const ventas = await Venta.findAll({
            where,
            include: [
                { model: Cliente, attributes: ['nombre_razon_social', 'numero_documento', 'telefono'] },
                { model: PagoVenta, attributes: ['id', 'monto', 'metodo_pago', 'fecha_pago', 'referencia'] },
                { 
                    model: DetalleVenta, 
                    include: [{ model: Producto, attributes: ['nombre', 'unidad_medida'] }] 
                }
            ],
            order: [['fecha_emision', 'DESC']]
        });

        const result = ventas.map(v => {
            const abonado = v.pagos_ventas.reduce((sum, p) => sum + parseFloat(p.monto), 0);
            const saldo = parseFloat(v.total) - abonado;
            return {
                id: v.id,
                cliente: v.cliente,
                tipo_comprobante: v.tipo_comprobante,
                serie: v.serie,
                numero: v.numero,
                fecha_emision: v.fecha_emision,
                subtotal: parseFloat(v.subtotal),
                igv: parseFloat(v.igv),
                total: parseFloat(v.total),
                abonado: parseFloat(abonado.toFixed(2)),
                saldo: parseFloat(saldo.toFixed(2)),
                estado_deuda: v.estado_deuda,
                pagos: v.pagos_ventas,
                detalle_ventas: v.detalle_ventas
            };
        });

        res.json(result);
    } catch (error) {
        console.error('Error al obtener créditos:', error);
        res.status(500).json({ error: error.message });
    }
};

/**
 * POST /api/creditos/:ventaId/abonar
 * Registra un abono parcial o total
 */
const registrarAbono = async (req, res) => {
    const t = await sequelize.transaction();
    try {
        const { ventaId } = req.params;
        const { monto, metodo_pago, referencia } = req.body;

        if (!monto || parseFloat(monto) <= 0) {
            return res.status(400).json({ error: 'El monto debe ser mayor a 0' });
        }

        const venta = await Venta.findOne({
            where: tenantWhere(req, { id: ventaId, condicion_pago: 'CREDITO', estado: 'EMITIDO' }),
            include: [{ model: PagoVenta, attributes: ['monto'] }],
            transaction: t
        });

        if (!venta) {
            await t.rollback();
            return res.status(404).json({ error: 'Venta de crédito no encontrada' });
        }

        const abonado = venta.pagos_ventas.reduce((sum, p) => sum + parseFloat(p.monto), 0);
        const saldo = parseFloat(venta.total) - abonado;

        if (parseFloat(monto) > saldo + 0.01) {
            await t.rollback();
            return res.status(400).json({ error: `El monto (S/ ${monto}) supera el saldo pendiente (S/ ${saldo.toFixed(2)})` });
        }

        const nowPeru = new Date(new Date().toLocaleString("en-US", {timeZone: "America/Lima"}));

        // Registrar pago
        await PagoVenta.create({
            venta_id: venta.id,
            usuario_id: req.user.id,
            negocio_id: req.negocioId,
            fecha_pago: nowPeru,
            monto: parseFloat(monto),
            metodo_pago: metodo_pago || 'EFECTIVO',
            referencia: referencia || 'ABONO CRÉDITO'
        }, { transaction: t });

        // Si el saldo queda en 0 (con tolerancia de centavo), marcar como PAGADO
        const nuevoSaldo = saldo - parseFloat(monto);
        if (nuevoSaldo <= 0.01) {
            await venta.update({ estado_deuda: 'PAGADO' }, { transaction: t });
        }

        await t.commit();
        res.json({ ok: true, message: 'Abono registrado correctamente', saldo_restante: Math.max(0, nuevoSaldo) });

    } catch (error) {
        await t.rollback();
        console.error('Error al registrar abono:', error);
        res.status(500).json({ error: error.message });
    }
};

module.exports = { getCreditos, registrarAbono };
