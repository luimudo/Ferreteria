const { Configuracion } = require('../models');

exports.getConfig = async (req, res) => {
    try {
        // Use findOrCreate to ensure record with ID 1 always exists
        const [config, created] = await Configuracion.findOrCreate({
            where: { id: 1 },
            defaults: {
                nombre_empresa: 'Ferretería PRO',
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
        const updateData = { nombre_empresa, direccion, telefono, tipo_impresora };

        if (req.file) {
            updateData.logo_url = `/uploads/logo/${req.file.filename}`;
        }

        // Ensure record exists before updating
        await Configuracion.findOrCreate({
            where: { id: 1 },
            defaults: { nombre_empresa: 'Ferretería PRO' }
        });

        await Configuracion.update(updateData, { where: { id: 1 } });
        const updated = await Configuracion.findByPk(1);
        res.json(updated);
    } catch (error) {
        console.error('Error in updateConfig:', error);
        res.status(500).json({ error: error.message });
    }
};
