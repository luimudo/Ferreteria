const { Compra, DetalleCompra, Producto, Proveedor, sequelize } = require('../models');
const { Op } = require('sequelize');
const { tenantWhere, tenantData } = require('../utils/tenant');

exports.getAll = async (req, res) => {
    try {
        const { desde, hasta } = req.query;
        const where = tenantWhere(req);

        if (desde || hasta) {
            where.fecha_emision = {};
            if (desde) where.fecha_emision[Op.gte] = new Date(desde + 'T00:00:00');
            if (hasta) where.fecha_emision[Op.lte] = new Date(hasta + 'T23:59:59');
        }

        const compras = await Compra.findAll({
            where,
            include: [
                { model: Proveedor, attributes: ['razon_social', 'ruc'] },
                { 
                    model: DetalleCompra, 
                    include: [{ model: Producto, attributes: ['nombre', 'unidad_medida'] }] 
                }
            ],
            order: [['fecha_emision', 'DESC'], ['created_at', 'DESC']]
        });
        res.json(compras);
    } catch (error) {
        console.error('Error al obtener compras:', error);
        res.status(500).json({ error: error.message });
    }
};

exports.create = async (req, res) => {
    const t = await sequelize.transaction();
    try {
        const { proveedor_id, tipo_comprobante, numero, condicioni_pago, total_compra, detalles } = req.body;

        // Generate current date for Peru (-05:00)
        const nowPeru = new Date(new Date().toLocaleString("en-US", {timeZone: "America/Lima"}));

        // 1. Create Purchase Header
        const compra = await Compra.create(tenantData(req, {
            proveedor_id,
            usuario_id: req.user.id,
            tipo_comprobante,
            numero,
            fecha_emision: nowPeru, // Added for timezone consistency
            condicion_pago: condicioni_pago || 'CONTADO',
            total_compra,
            estado: 'REGISTRADO'
        }), { transaction: t });

        // 2. Create Details and Update Stock
        for (const detalle of detalles) {
            await DetalleCompra.create(tenantData(req, {
                compra_id: compra.id,
                producto_id: detalle.producto_id,
                cantidad: detalle.cantidad,
                costo_unitario: detalle.costo_unitario,
                subtotal: detalle.subtotal
            }), { transaction: t });

            // Update Stock
            const producto = await Producto.findOne({ where: tenantWhere(req, { id: detalle.producto_id }), transaction: t });
            if (producto) {
                // Assuming simple weighted average cost or just updating price? 
                // For now, let's just update stock and maybe purchase price
                // New Stock = Old Stock + Quantity
                const nuevoStock = parseFloat(producto.stock_actual) + parseFloat(detalle.cantidad);

                // Update product
                await producto.update({
                    stock_actual: nuevoStock,
                    precio_compra: detalle.costo_unitario // Update last purchase price
                }, { transaction: t });
            }
        }

        await t.commit();
        res.status(201).json({ message: 'Compra registrada exitosamente', compraId: compra.id });

    } catch (error) {
        await t.rollback();
        console.error(error);
        res.status(500).json({ error: error.message });
    }
};
