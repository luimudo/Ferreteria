const { Proveedor } = require('../models');
const { tenantWhere, tenantData } = require('../utils/tenant');

exports.getAll = async (req, res) => {
    try {
        const proveedores = await Proveedor.findAll({ where: tenantWhere(req) });
        res.json(proveedores);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.create = async (req, res) => {
    try {
        const proveedor = await Proveedor.create(tenantData(req, req.body));
        res.status(201).json(proveedor);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.update = async (req, res) => {
    try {
        const { id } = req.params;
        await Proveedor.update(tenantData(req, req.body), { where: tenantWhere(req, { id }) });
        res.json({ message: 'Proveedor actualizado' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.delete = async (req, res) => {
    try {
        const { id } = req.params;
        await Proveedor.destroy({ where: tenantWhere(req, { id }) });
        res.json({ message: 'Proveedor eliminado' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};
