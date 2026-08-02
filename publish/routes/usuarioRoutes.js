const express = require('express');
const { Usuario } = require('../models');
const { requireRole } = require('../middleware/auth');
const { hashPassword } = require('../utils/password');

const router = express.Router();
router.use(requireRole('ADMIN'));

router.get('/', async (req, res) => {
    try { res.json(await Usuario.findAll({ where: { negocio_id: req.negocioId }, attributes: ['id', 'nombre_completo', 'username', 'rol', 'estado'], order: [['id', 'ASC']] })); }
    catch (error) { res.status(500).json({ error: error.message }); }
});

router.post('/', async (req, res) => {
    try {
        const { nombre_completo, username, password, rol = 'VENDEDOR' } = req.body;
        if (!username || !password || !['VENDEDOR', 'ALMACENERO'].includes(rol)) return res.status(400).json({ error: 'Datos de usuario inválidos' });
        const user = await Usuario.create({ negocio_id: req.negocioId, nombre_completo, username, password: await hashPassword(password), rol, estado: true });
        res.status(201).json({ id: user.id, username: user.username, rol: user.rol });
    } catch (error) { res.status(error.name === 'SequelizeUniqueConstraintError' ? 409 : 500).json({ error: error.message }); }
});

router.patch('/:id/estado', async (req, res) => {
    try {
        const [updated] = await Usuario.update({ estado: Boolean(req.body.estado) }, { where: { id: req.params.id, negocio_id: req.negocioId, rol: ['VENDEDOR', 'ALMACENERO'] } });
        if (!updated) return res.status(404).json({ error: 'Usuario no encontrado' });
        res.json({ ok: true });
    } catch (error) { res.status(500).json({ error: error.message }); }
});

module.exports = router;
