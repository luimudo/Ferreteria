const sequelize = require('../config/database');
const { Op } = require('sequelize');
const { Venta, DetalleVenta, Producto, PagoVenta, Correlativo, Cliente, Configuracion, Negocio } = require('../models');
const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');
const { tenantWhere, tenantData } = require('../utils/tenant');

const registrarVenta = async (req, res) => {
    const t = await sequelize.transaction();
    let transactionCommitted = false;
    try {
        const { cliente_id, tipo_comprobante, condicion_pago, items, metodo_pago } = req.body;

        if (!items || items.length === 0) throw new Error("El detalle de la venta no puede estar vacío.");

        const correlativo = await Correlativo.findOne({
            where: tenantWhere(req, { tipo_comprobante }),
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
            const producto = await Producto.findOne({ where: tenantWhere(req, { id: item.producto_id }), transaction: t, lock: t.LOCK.UPDATE });
            if (!producto) throw new Error(`Producto ID ${item.producto_id} no encontrado.`);
            if (producto.stock_actual < item.cantidad) throw new Error(`Stock insuficiente para ${producto.nombre}.`);

            totalVenta += item.cantidad * item.precio_unitario;
            await producto.decrement('stock_actual', { by: item.cantidad, transaction: t });
            item.nombre = producto.nombre;
            item.unidad = producto.unidad_medida;
        }

        const isTicket = tipo_comprobante === 'TICKET';
        const totalGravada = isTicket ? totalVenta : totalVenta / 1.18;
        const totalIGV = isTicket ? 0 : totalVenta - totalGravada;
        const nowPeru = new Date(new Date().toLocaleString("en-US", {timeZone: "America/Lima"}));

        const nuevaVenta = await Venta.create(tenantData(req, {
            cliente_id,
            usuario_id: req.user.id,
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
        }), { transaction: t });

        const detalles = items.map(item => tenantData(req, {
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
                usuario_id: req.user.id,
                negocio_id: req.negocioId,
                monto: totalVenta,
                metodo_pago: metodo_pago || 'EFECTIVO',
                referencia: 'PAGO AUTOMATICO VENTA CONTADO'
            }, { transaction: t });
        }

        const cliente = await Cliente.findOne({ where: tenantWhere(req, { id: cliente_id }), transaction: t });
        const config = await Configuracion.findOne({ where: tenantWhere(req), transaction: t });
        const negocio = await Negocio.findByPk(req.negocioId, { transaction: t });

        await t.commit();
        transactionCommitted = true;

        let filename = null;
        try {
            filename = await generateInvoicePDF(nuevaVenta, items, cliente, config, negocio);
        } catch (pdfError) {
            console.error('La venta fue registrada, pero no se pudo generar el PDF:', pdfError);
        }

        res.status(201).json({
            ok: true,
            message: filename ? 'Venta registrada exitosamente' : 'Venta registrada, pero el comprobante no pudo generarse',
            data: { ...nuevaVenta.toJSON(), pdfUrl: filename ? `/api/ventas/comprobante/${filename}` : null }
        });

    } catch (error) {
        if (!transactionCommitted) await t.rollback();
        console.error("Error en Transacción de Venta:", error);
        fs.appendFileSync(
            path.join(__dirname, '../venta-errors.log'),
            `${new Date().toISOString()} | ${error.name}: ${error.message} | payload=${JSON.stringify(req.body)}\n`
        );
        res.status(500).json({ ok: false, message: error.message });
    }
};

const generateInvoicePDF = (venta, items, cliente, config, negocio) => {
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

            const businessName = negocio?.nombre || config?.nombre_empresa || 'Venta Express';
            const businessAddress = config?.direccion || '';
            const businessPhone = config?.telefono || '';
            const businessRuc = negocio?.ruc || '';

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

            doc.fontSize(isTicket ? 12 : 16).font('Helvetica-Bold').text(businessName, { align: 'center' });
            doc.font('Helvetica').fontSize(isTicket ? 8 : 10);
            if (businessRuc) doc.text(`RUC: ${businessRuc}`, { align: 'center' });
            if (businessAddress) doc.text(businessAddress, { align: 'center' });
            if (businessPhone) doc.text(`Tel: ${businessPhone}`, { align: 'center' });
            doc.moveDown();

            const documentTitle = isTicket ? 'TICKET DE VENTA' : `${venta.tipo_comprobante} ELECTRÓNICA`;
            doc.font('Helvetica-Bold').fontSize(isTicket ? 10 : 14).text(documentTitle, { align: 'center' });
            doc.font('Helvetica');
            doc.text(`${venta.serie} - ${venta.numero}`, { align: 'center' });
            doc.moveDown();

            // Client Info
            doc.fontSize(isTicket ? 8 : 10);
            doc.text(`FECHA: ${new Date(venta.fecha_emision).toLocaleString('es-PE')}`);
            doc.text(`CLIENTE: ${cliente?.nombre_razon_social || 'PÚBLICO GENERAL'}`);
            doc.text(`DOC: ${cliente?.numero_documento || '-'}`);
            doc.text(`CONDICIÓN: ${venta.condicion_pago}`);
            doc.text('MONEDA: SOLES');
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
            if (!isTicket) {
                doc.text('SUBTOTAL:', { continued: true });
                doc.text(`S/ ${parseFloat(venta.subtotal).toFixed(2)}`, { align: 'right' });
                doc.text('IGV (18%):', { continued: true });
                doc.text(`S/ ${parseFloat(venta.igv).toFixed(2)}`, { align: 'right' });
            }
            doc.font('Helvetica-Bold').fontSize(isTicket ? 10 : 12).text(isTicket ? 'TOTAL PAGADO:' : 'TOTAL:', { continued: true });
            doc.text(`S/ ${parseFloat(venta.total).toFixed(2)}`, { align: 'right', bold: true });

            doc.moveDown();
            doc.font('Helvetica').fontSize(isTicket ? 7 : 9).text('Gracias por su compra', { align: 'center' });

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

const anularVenta = async (req, res) => {
    const t = await sequelize.transaction();
    try {
        const motivo = String(req.body.motivo || '').trim();
        if (!motivo) { await t.rollback(); return res.status(400).json({ error: 'El motivo de anulación es obligatorio' }); }

        const venta = await Venta.findOne({
            where: tenantWhere(req, { id: req.params.id, estado: 'EMITIDO' }),
            include: [{ model: DetalleVenta }], transaction: t, lock: t.LOCK.UPDATE
        });
        if (!venta) { await t.rollback(); return res.status(404).json({ error: 'Venta emitida no encontrada o ya anulada' }); }

        for (const detalle of venta.detalle_ventas) {
            const producto = await Producto.findOne({ where: tenantWhere(req, { id: detalle.producto_id }), transaction: t, lock: t.LOCK.UPDATE });
            if (!producto) throw new Error(`Producto ${detalle.producto_id} no encontrado para devolver stock`);
            await producto.increment('stock_actual', { by: detalle.cantidad, transaction: t });
        }
        await venta.update({ estado: 'ANULADO' }, { transaction: t });
        const [cliente, config, negocio] = await Promise.all([
            Cliente.findOne({ where: tenantWhere(req, { id: venta.cliente_id }), transaction: t }),
            Configuracion.findOne({ where: tenantWhere(req), transaction: t }),
            Negocio.findByPk(req.negocioId, { transaction: t })
        ]);
        await t.commit();

        const filename = await generateAnulacionPDF(venta, cliente, config, negocio, motivo, req.user);
        res.json({ ok: true, message: 'Venta anulada y stock restaurado', pdfUrl: `/api/ventas/comprobante/${filename}` });
    } catch (error) {
        if (!t.finished) await t.rollback();
        console.error('Error al anular venta:', error);
        res.status(500).json({ error: error.message });
    }
};

const generateAnulacionPDF = (venta, cliente, config, negocio, motivo, usuario) => new Promise((resolve, reject) => {
    try {
        const doc = new PDFDocument({ size: 'A4', margin: 48 });
        const dir = path.join(__dirname, '../comprobantes');
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        const filename = `anulacion-${venta.negocio_id}-${venta.serie}-${venta.numero}.pdf`;
        const stream = fs.createWriteStream(path.join(dir, filename));
        doc.pipe(stream);
        doc.font('Helvetica-Bold').fontSize(18).text(negocio?.nombre || config?.nombre_empresa || 'Venta Express', { align: 'center' });
        doc.font('Helvetica').fontSize(10);
        if (negocio?.ruc) doc.text(`RUC: ${negocio.ruc}`, { align: 'center' });
        if (config?.direccion) doc.text(config.direccion, { align: 'center' });
        doc.moveDown(2).font('Helvetica-Bold').fontSize(16).fillColor('#B91C1C').text('CONSTANCIA DE ANULACIÓN', { align: 'center' });
        doc.fillColor('black').font('Helvetica').fontSize(11).moveDown();
        doc.text(`Comprobante anulado: ${venta.tipo_comprobante} ${venta.serie}-${venta.numero}`);
        doc.text(`Fecha de emisión: ${new Date(venta.fecha_emision).toLocaleString('es-PE')}`);
        doc.text(`Cliente: ${cliente?.nombre_razon_social || 'PÚBLICO GENERAL'}`);
        doc.text(`Total anulado: S/ ${parseFloat(venta.total).toFixed(2)}`);
        doc.text(`Fecha de anulación: ${new Date().toLocaleString('es-PE')}`);
        doc.text(`Responsable: ${usuario?.nombre_completo || usuario?.username || 'Administrador'}`);
        doc.moveDown().font('Helvetica-Bold').text('Motivo de anulación:');
        doc.font('Helvetica').text(motivo, { width: 490 });
        doc.moveDown(3).fontSize(9).fillColor('#555').text('La anulación restaura el stock de los productos y excluye esta venta de los reportes y cuentas por cobrar.', { align: 'center' });
        doc.end();
        stream.on('finish', () => resolve(filename));
        stream.on('error', reject);
    } catch (error) { reject(error); }
});

const getAll = async (req, res) => {
    try {
        const { desde, hasta, tipo_comprobante } = req.query;
        const where = tenantWhere(req);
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

module.exports = { registrarVenta, descargarComprobante, getAll, anularVenta };
