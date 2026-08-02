const { Correlativo } = require('../models');
const { tenantWhere, tenantData } = require('../utils/tenant');

exports.getAll = async (req, res) => {
    try {
        const list = await Correlativo.findAll({ where: tenantWhere(req) });
        res.json(list);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.update = async (req, res) => {
    try {
        const { id } = req.params;
        const { serie, numero_actual } = req.body;
        await Correlativo.update(tenantData(req, { serie, numero_actual }), { where: tenantWhere(req, { id }) });
        res.json({ message: 'Configuración actualizada' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Seed function to ensure correlatives exist (called once ideally, or check on startup)
exports.initCorrelativos = async (negocioId) => {
    const types = [
        { tipo: 'FACTURA', serie: 'F001' },
        { tipo: 'BOLETA', serie: 'B001' },
        { tipo: 'TICKET', serie: 'T001' }
    ];
    for (const { tipo, serie } of types) {
        const exists = await Correlativo.findOne({ where: { tipo_comprobante: tipo, negocio_id: negocioId } });
        if (!exists) {
            await Correlativo.create({
                tipo_comprobante: tipo,
                serie,
                numero_actual: 0,
                negocio_id: negocioId
            });
        }
    }
};
