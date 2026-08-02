const { Producto, Categoria } = require('../models');
const { tenantWhere, tenantData } = require('../utils/tenant');

exports.getAll = async (req, res) => {
    try {
        const productos = await Producto.findAll({
            include: [{ model: Categoria, attributes: ['nombre'] }],
            where: tenantWhere(req, { estado: true })
        });
        res.json(productos);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.getById = async (req, res) => {
    try {
        const { id } = req.params;
        const producto = await Producto.findOne({ where: tenantWhere(req, { id }) });
        if (!producto) return res.status(404).json({ error: 'Producto no encontrado' });
        res.json(producto);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.create = async (req, res) => {
    try {
        const producto = await Producto.create(tenantData(req, { ...req.body, estado: true }));
        res.status(201).json(producto);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.update = async (req, res) => {
    try {
        const { id } = req.params;
        await Producto.update(tenantData(req, req.body), { where: tenantWhere(req, { id }) });
        res.json({ message: 'Producto actualizado' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.delete = async (req, res) => {
    try {
        const { id } = req.params;
        await Producto.update({ estado: false }, { where: tenantWhere(req, { id }) });
        res.json({ message: 'Producto eliminado' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};
