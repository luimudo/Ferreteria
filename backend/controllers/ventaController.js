const sequelize = require('../config/database');
const { Op } = require('sequelize');
const { Venta, DetalleVenta, Producto, PagoVenta, Correlativo, Cliente, Configuracion } = require('../models');
const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

const registrarVenta = async (req, res) => {
    const t = await sequelize.transaction();
    try {
        const { cliente_id, usuario_id = 1, tipo_comprobante, condicion_pago, items, metodo_pago } = req.body;

        if (!items || items.length === 0) throw new Error("El detalle de la venta no puede estar vacío.");

        const correlativo = await Correlativo.findOne({
            where: { tipo_comprobante },
            lock: t.LOCK.UPDATE,
            transaction: t
        });

        if (!correlativo) throw new Error("Tipo de comprobante no configurado.");

        const nuevoNumero = correlativo.numero_actual + 1;
        const serie = correlativo.serie;
        correlativo.numero_actual = nuevoNumero;
        await correlativo.save({ transaction: t });

        const numeroStr = nuevoNumero.toString().padStart(8, '0');
        let totalVenta = 0;

        for (const item of items) {
            const producto = await Producto.findByPk(item.producto_id, { transaction: t, lock: t.LOCK.UPDATE });
            if (!producto) throw new Error(`Producto ID ${item.producto_id} no encontrado.`);
            if (producto.stock_actual < item.cantidad) throw new Error(`Stock insuficiente para ${producto.nombre}.`);

            totalVenta += item.cantidad * item.precio_unitario;
            await producto.decrement('stock_actual', { by: item.cantidad, transaction: t });
            item.nombre = producto.nombre;
            item.unidad = producto.unidad_medida;
        }

        const totalGravada = totalVenta / 1.18;
        const totalIGV = totalVenta - totalGravada;
        const nowPeru = new Date(new Date().toLocaleString("en-US", {timeZone: "America/Lima"}));

        const nuevaVenta = await Venta.create({
            cliente_id,
            usuario_id,
            tipo_comprobante,
            serie,
            numero: numeroStr,
            fecha_emision: nowPeru,
            condicion_pago,
            estado_deuda: condicion_pago === 'CONTADO' ? 'PAGADO' : 'PENDIENTE',
            subtotal: totalGravada,
            igv: totalIGV,
            total: totalVenta,
            estado: 'EMITIDO'
        }, { transaction: t });

        const detalles = items.map(item => ({
            venta_id: nuevaVenta.id,
            producto_id: item.producto_id,
            cantidad: item.cantidad,
            precio_unitario: item.precio_unitario,
            subtotal: item.cantidad * item.precio_unitario
        }));

        await DetalleVenta.bulkCreate(detalles, { transaction: t });

        if (condicion_pago === 'CONTADO') {
            await PagoVenta.create({
                venta_id: nuevaVenta.id,
                usuario_id,
                monto: totalVenta,
                metodo_pago: metodo_pago || 'EFECTIVO',
                referencia: 'PAGO AUTOMATICO VENTA CONTADO'
            }, { transaction: t });
        }

        const cliente = await Cliente.findByPk(cliente_id, { transaction: t });
        const config = await Configuracion.findByPk(1, { transaction: t });

        await t.commit();

        const filename = await generateInvoicePDF(nuevaVenta, items, cliente, config);

        res.status(201).json({
            ok: true,
            message: 'Venta registrada exitosamente',
            data: { ...nuevaVenta.toJSON(), pdfUrl: `/api/ventas/comprobante/${filename}` }
        });

    } catch (error) {
        await t.rollback();
        console.error("Error en Transacción de Venta:", error);
        res.status(500).json({ ok: false, message: error.message });
    }
};

const generateInvoicePDF = (venta, items, cliente, config) => {
    return new Promise((resolve, reject) => {
        try {
            const isTicket = config?.tipo_impresora === 'ETIQUETERA';
            const options = isTicket ? { size: [226.77, 841.89], margin: 10 } : { size: 'A4', margin: 40 };
            
            const doc = new PDFDocument(options);
            const dir = './comprobantes';
            if (!fs.existsSync(dir)) fs.mkdirSync(dir);

            const filename = `comprobante-${venta.serie}-${venta.numero}.pdf`;
            const writeStream = fs.createWriteStream(`${dir}/${filename}`);
            doc.pipe(writeStream);

            const businessName = config?.nombre_empresa || 'Ferretería PRO';
            const businessAddress = config?.direccion || '';
            const businessPhone = config?.telefono || '';

            // Header - Business Info
            if (config?.logo_url) {
                try {
                    const logoPath = path.join(__dirname, '..', config.logo_url);
                    if (fs.existsSync(logoPath)) {
                        doc.image(logoPath, isTicket ? 80 : 40, doc.y, { width: isTicket ? 60 : 80 });
                        doc.moveDown(0.5);
                    }
                } catch (e) { console.error("Logo error:", e); }
            }

            doc.fontSize(isTicket ? 12 : 16).text(businessName, { align: 'center', bold: true });
            doc.fontSize(isTicket ? 8 : 10).text(businessAddress, { align: 'center' });
            doc.text(`Tel: ${businessPhone}`, { align: 'center' });
            doc.moveDown();

            doc.fontSize(isTicket ? 10 : 14).text(`${venta.tipo_comprobante} ELECTRÓNICA`, { align: 'center', bold: true });
            doc.text(`${venta.serie} - ${venta.numero}`, { align: 'center' });
            doc.moveDown();

            // Client Info
            doc.fontSize(isTicket ? 8 : 10);
            doc.text(`FECHA: ${new Date(venta.fecha_emision).toLocaleString('es-PE')}`);
            doc.text(`CLIENTE: ${cliente?.nombre_razon_social || 'PÚBLICO GENERAL'}`);
            doc.text(`DOC: ${cliente?.numero_documento || '-'}`);
            doc.text(`MONEDA: SOLES`);
            doc.moveDown(0.5);

            // Table Header
            const startX = doc.page.margins.left;
            const width = doc.page.width - doc.page.margins.left - doc.page.margins.right;
            
            doc.text('-'.repeat(isTicket ? 45 : 95));
            doc.text('CANT  DESCRIPCIÓN', { continued: true });
            doc.text('TOTAL', { align: 'right' });
            doc.text('-'.repeat(isTicket ? 45 : 95));

            // Items
            items.forEach(item => {
                const desc = `${item.nombre}`.substring(0, isTicket ? 25 : 60);
                doc.text(`${item.cantidad} ${desc}`, { continued: true });
                doc.text(`S/ ${(item.cantidad * item.precio_unitario).toFixed(2)}`, { align: 'right' });
            });
            doc.text('-'.repeat(isTicket ? 45 : 95));

            // Totals
            doc.moveDown(0.5);
            doc.text(`SUBTOTAL:`, { continued: true });
            doc.text(`S/ ${parseFloat(venta.subtotal).toFixed(2)}`, { align: 'right' });
            doc.text(`IGV (18%):`, { continued: true });
            doc.text(`S/ ${parseFloat(venta.igv).toFixed(2)}`, { align: 'right' });
            doc.fontSize(isTicket ? 10 : 12).text(`TOTAL:`, { continued: true, bold: true });
            doc.text(`S/ ${parseFloat(venta.total).toFixed(2)}`, { align: 'right', bold: true });

            doc.moveDown();
            doc.fontSize(isTicket ? 7 : 9).text('Gracias por su compra', { align: 'center' });

            doc.end();
            writeStream.on('finish', () => resolve(filename));
            writeStream.on('error', (err) => reject(err));
        } catch (err) { reject(err); }
    });
};

const descargarComprobante = (req, res) => {
    const { filename } = req.params;
    const filePath = path.join(__dirname, '../comprobantes', filename);
    if (fs.existsSync(filePath)) res.download(filePath);
    else res.status(404).json({ message: 'Comprobante no encontrado' });
};

const getAll = async (req, res) => {
    try {
        const { desde, hasta, tipo_comprobante } = req.query;
        const where = {};
        if (desde || hasta) {
            where.fecha_emision = {};
            if (desde) where.fecha_emision[Op.gte] = new Date(desde + 'T00:00:00');
            if (hasta) where.fecha_emision[Op.lte] = new Date(hasta + 'T23:59:59');
        }
        if (tipo_comprobante) where.tipo_comprobante = tipo_comprobante;

        const ventas = await Venta.findAll({
            where,
            include: [
                { model: Cliente, attributes: ['nombre_razon_social', 'numero_documento'] },
                { model: DetalleVenta, include: [{ model: Producto, attributes: ['nombre', 'unidad_medida'] }] }
            ],
            order: [['fecha_emision', 'DESC']]
        });
        res.json(ventas);
    } catch (error) { res.status(500).json({ error: error.message }); }
};

module.exports = { registrarVenta, descargarComprobante, getAll };
