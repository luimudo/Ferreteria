const sequelize = require('../config/database');
const { Venta, DetalleVenta, Producto, PagoVenta, Correlativo, Cliente } = require('../models'); // Assumed models
const PDFDocument = require('pdfkit');
const fs = require('fs');

/**
 * Controller for Sales (Ventas)
 */
const registrarVenta = async (req, res) => {
    const t = await sequelize.transaction();

    try {
        const {
            cliente_id,
            usuario_id = 1, // Default to admin/first user if missing
            tipo_comprobante, // FACTURA, BOLETA, TICKET
            condicion_pago, // CONTADO, CREDITO
            items, // Array of { producto_id, cantidad, precio_unitario }
            metodo_pago // For cash payments: EFECTIVO, TARJETA, etc.
        } = req.body;

        // 1. Validations
        if (!items || items.length === 0) {
            throw new Error("El detalle de la venta no puede estar vacío.");
        }

        // 2. Manage Correlativo (Atomic Update)
        // We fetch and increment atomically to prevent duplicates concurrent transactions needed?
        // In MySQL UPDATE returns updated info or we select for update.
        const correlativo = await Correlativo.findOne({
            where: { tipo_comprobante },
            lock: t.LOCK.UPDATE, // Database lock
            transaction: t
        });

        if (!correlativo) throw new Error("Tipo de comprobante no configurado.");

        const nuevoNumero = correlativo.numero_actual + 1;
        const serie = correlativo.serie;

        // Update Correlativo
        await correlativo.update({ numero_actual: nuevoNumero }, { transaction: t });

        // Format number (e.g., 0000123)
        const numeroStr = nuevoNumero.toString().padStart(8, '0');

        // 3. Calculate Totals and Validate Stock
        let totalGravada = 0;
        let totalIGV = 0;
        let totalVenta = 0;

        for (const item of items) {
            const producto = await Producto.findByPk(item.producto_id, { transaction: t, lock: t.LOCK.UPDATE });

            if (!producto) throw new Error(`Producto ID ${item.producto_id} no encontrado.`);

            // Validation & Stock Update & Gather Details
            if (producto.stock_actual < item.cantidad) {
                throw new Error(`Stock insuficiente para ${producto.nombre}. Disponible: ${producto.stock_actual}`);
            }

            // Calculations
            const subtotal = item.cantidad * item.precio_unitario;
            totalVenta += subtotal;

            // Update Stock
            await producto.decrement('stock_actual', { by: item.cantidad, transaction: t });

            // Add details for PDF
            items[items.indexOf(item)].nombre = producto.nombre;
        }

        // Simple Tax Logic (IGV 18% included or added depending on rules, assuming added here for simplicity or derived)
        // Assuming prices coming in are "Valor Venta" (no tax) for this example:
        // totalGravada = totalVenta;
        // totalIGV = totalGravada * 0.18;
        // totalVenta = totalGravada + totalIGV;

        // OR Assuming prices include tax (Retail logic):
        totalGravada = totalVenta / 1.18;
        totalIGV = totalVenta - totalGravada;

        // 4. Create Venta Header
        const nuevaVenta = await Venta.create({
            cliente_id,
            usuario_id,
            tipo_comprobante,
            serie,
            numero: numeroStr,
            condicion_pago,
            estado_deuda: condicion_pago === 'CONTADO' ? 'PAGADO' : 'PENDIENTE',
            subtotal: totalGravada,
            igv: totalIGV,
            total: totalVenta,
            estado: 'EMITIDO'
        }, { transaction: t });

        // 5. Create Venta Details
        const detalles = items.map(item => ({
            venta_id: nuevaVenta.id,
            producto_id: item.producto_id,
            cantidad: item.cantidad,
            precio_unitario: item.precio_unitario,
            subtotal: item.cantidad * item.precio_unitario
        }));

        await DetalleVenta.bulkCreate(detalles, { transaction: t });

        // 6. Register Auto-Payment if CONTADO
        if (condicion_pago === 'CONTADO') {
            await PagoVenta.create({
                venta_id: nuevaVenta.id,
                usuario_id,
                monto: totalVenta,
                metodo_pago: metodo_pago || 'EFECTIVO',
                referencia: 'PAGO AUTOMATICO VENTA CONTADO'
            }, { transaction: t });
        }

        // 7. Commit Transaction
        await t.commit();

        // 8. Generate PDF
        const filename = await generateInvoicePDF(nuevaVenta, items);

        res.status(201).json({
            ok: true,
            message: 'Venta registrada exitosamente',
            data: {
                ...nuevaVenta.toJSON(),
                pdfUrl: `/api/ventas/comprobante/${filename}`
            }
        });

    } catch (error) {
        // Rollback if any error
        await t.rollback();
        console.error("Error en Transacción de Venta:", error);
        res.status(500).json({ ok: false, message: error.message });
    }
};

const descargarComprobante = (req, res) => {
    const { filename } = req.params;
    const path = require('path');
    const filePath = path.join(__dirname, '../comprobantes', filename);

    if (fs.existsSync(filePath)) {
        res.download(filePath);
    } else {
        res.status(404).json({ message: 'Comprobante no encontrado' });
    }
};

// Helper: PDF Generation
const generateInvoicePDF = (venta, items) => {
    return new Promise((resolve, reject) => {
        try {
            const doc = new PDFDocument();
            const dir = './comprobantes';

            if (!fs.existsSync(dir)) {
                fs.mkdirSync(dir);
            }

            const filename = `comprobante-${venta.serie}-${venta.numero}.pdf`;
            const writeStream = fs.createWriteStream(`${dir}/${filename}`);

            doc.pipe(writeStream);

            // PDF Content
            doc.fontSize(20).text(`Comprobante ${venta.tipo_comprobante}`, { align: 'center' });
            doc.fontSize(12).text(`Serie: ${venta.serie} - Nro: ${venta.numero}`, { align: 'center' });
            doc.moveDown();

            doc.text(`Fecha: ${new Date().toLocaleString()}`);
            doc.text(`Cliente ID: ${venta.cliente_id}`); // In real app, fetch Client Name too
            doc.moveDown();

            doc.text('--------------------------------------------------');
            items.forEach(item => {
                const nombre = item.nombre || `Producto ID ${item.producto_id}`;
                doc.text(`${item.cantidad} x ${nombre} - S/ ${item.precio_unitario} = S/ ${item.cantidad * item.precio_unitario}`);
            });
            doc.text('--------------------------------------------------');

            doc.moveDown();
            doc.fontSize(14).text(`Total: S/ ${venta.total}`, { align: 'right' });

            doc.end();

            writeStream.on('finish', () => {
                resolve(filename);
            });

            writeStream.on('error', (err) => {
                reject(err);
            });

        } catch (err) {
            console.error("Error generating PDF:", err);
            reject(err);
        }
    });
};

module.exports = { registrarVenta, descargarComprobante };
