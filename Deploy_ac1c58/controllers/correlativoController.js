const { Correlativo } = require('../models');

exports.getAll = async (req, res) => {
    try {
        const list = await Correlativo.findAll();
        res.json(list);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.update = async (req, res) => {
    try {
        const { id } = req.params;
        const { serie, numero_actual } = req.body;
        await Correlativo.update({ serie, numero_actual }, { where: { id } });
        res.json({ message: 'Configuración actualizada' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Seed function to ensure correlatives exist (called once ideally, or check on startup)
exports.initCorrelativos = async () => {
    const types = ['FACTURA', 'BOLETA', 'TICKET'];
    for (const type of types) {
        const exists = await Correlativo.findOne({ where: { tipo_comprobante: type } });
        if (!exists) {
            await Correlativo.create({
                tipo_comprobante: type,
                serie: 'F001', // Default, should be B001 for boleta etc, but fixed via UI
                numero_actual: 0
            });
        }
    }
};
