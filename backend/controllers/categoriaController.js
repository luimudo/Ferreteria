const { Categoria } = require('../models');
const { tenantWhere, tenantData } = require('../utils/tenant');

exports.getAll = async (req, res) => {
    try {
        const categorias = await Categoria.findAll({ where: tenantWhere(req, { estado: true }) });
        res.json(categorias);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.create = async (req, res) => {
    try {
        const categoria = await Categoria.create(tenantData(req, { ...req.body, estado: true }));
        res.status(201).json(categoria);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.update = async (req, res) => {
    try {
        const { id } = req.params;
        await Categoria.update(tenantData(req, req.body), { where: tenantWhere(req, { id }) });
        res.json({ message: 'Categoría actualizada' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.delete = async (req, res) => {
    try {
        const { id } = req.params;
        await Categoria.update({ estado: false }, { where: tenantWhere(req, { id }) });
        res.json({ message: 'Categoría eliminada' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};
