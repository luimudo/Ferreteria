const { Configuracion } = require('../models');
const { tenantWhere, tenantData } = require('../utils/tenant');

exports.getConfig = async (req, res) => {
    try {
        // Use findOrCreate to ensure record with ID 1 always exists
        const [config, created] = await Configuracion.findOrCreate({
            where: tenantWhere(req),
            defaults: {
                nombre_empresa: 'Venta Express',
                tipo_impresora: 'IMPRESORA'
            }
        });
        res.json(config);
    } catch (error) {
        console.error('Error in getConfig:', error);
        res.status(500).json({ error: error.message });
    }
};

exports.updateConfig = async (req, res) => {
    try {
        const { nombre_empresa, direccion, telefono, tipo_impresora } = req.body;
        const updateData = tenantData(req, { nombre_empresa, direccion, telefono, tipo_impresora });

        if (req.file) {
            updateData.logo_url = `/uploads/logo/${req.file.filename}`;
        }

        // Ensure record exists before updating
        await Configuracion.findOrCreate({
            where: tenantWhere(req),
            defaults: { nombre_empresa: 'Venta Express' }
        });

        await Configuracion.update(updateData, { where: tenantWhere(req) });
        const updated = await Configuracion.findOne({ where: tenantWhere(req) });
        res.json(updated);
    } catch (error) {
        console.error('Error in updateConfig:', error);
        res.status(500).json({ error: error.message });
    }
};
