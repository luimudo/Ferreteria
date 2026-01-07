const { Compra, DetalleCompra, Producto, Proveedor, sequelize } = require('../models');

exports.getAll = async (req, res) => {
    try {
        const compras = await Compra.findAll({
            include: [
                { model: Proveedor, attributes: ['razon_social'] }
            ],
            order: [['created_at', 'DESC']]
        });
        res.json(compras);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.create = async (req, res) => {
    const t = await sequelize.transaction();
    try {
        const { proveedor_id, usuario_id, tipo_comprobante, numero, condicioni_pago, total_compra, detalles } = req.body;

        // 1. Create Purchase Header
        const compra = await Compra.create({
            proveedor_id,
            usuario_id,
            tipo_comprobante,
            numero,
            condicion_pago: condicioni_pago || 'CONTADO',
            total_compra,
            estado: 'REGISTRADO'
        }, { transaction: t });

        // 2. Create Details and Update Stock
        for (const detalle of detalles) {
            await DetalleCompra.create({
                compra_id: compra.id,
                producto_id: detalle.producto_id,
                cantidad: detalle.cantidad,
                costo_unitario: detalle.costo_unitario,
                subtotal: detalle.subtotal
            }, { transaction: t });

            // Update Stock
            const producto = await Producto.findByPk(detalle.producto_id, { transaction: t });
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
