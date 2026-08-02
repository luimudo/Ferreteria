const express = require('express');
const { Negocio, Usuario, Correlativo } = require('../models');
const { requireRole } = require('../middleware/auth');
const { hashPassword } = require('../utils/password');

const router = express.Router();
router.use(requireRole('SUPERADMIN'));

router.get('/negocios', async (_req, res) => {
    try {
        const negocios = await Negocio.findAll({ include: [{ model: Usuario, where: { rol: 'ADMIN' }, required: false, attributes: ['id', 'username', 'nombre_completo', 'estado'] }], order: [['created_at', 'DESC']] });
        res.json(negocios);
    } catch (error) { res.status(500).json({ error: error.message }); }
});

router.post('/negocios', async (req, res) => {
    const transaction = await Negocio.sequelize.transaction();
    try {
        const { nombre, ruc, admin_nombre, username, password, dias_suscripcion = 30 } = req.body;
        if (!nombre || !username || !password) {
            await transaction.rollback();
            return res.status(400).json({ error: 'Nombre, usuario y contraseña son obligatorios' });
        }
        const dias = Math.max(1, Number(dias_suscripcion) || 30);
        const inicio = new Date();
        const fin = new Date(inicio);
        fin.setDate(fin.getDate() + dias);
        const negocio = await Negocio.create({ nombre, ruc, estado: true, fecha_inicio_suscripcion: inicio.toISOString().slice(0, 10), fecha_fin_suscripcion: fin.toISOString().slice(0, 10) }, { transaction });
        await Correlativo.bulkCreate([
            { negocio_id: negocio.id, tipo_comprobante: 'FACTURA', serie: 'F001', numero_actual: 0 },
            { negocio_id: negocio.id, tipo_comprobante: 'BOLETA', serie: 'B001', numero_actual: 0 },
            { negocio_id: negocio.id, tipo_comprobante: 'TICKET', serie: 'T001', numero_actual: 0 }
        ], { transaction });
        await Usuario.create({ negocio_id: negocio.id, nombre_completo: admin_nombre || nombre, username, password: await hashPassword(password), rol: 'ADMIN', estado: true }, { transaction });
        await transaction.commit();
        res.status(201).json(negocio);
    } catch (error) {
        await transaction.rollback();
        res.status(error.name === 'SequelizeUniqueConstraintError' ? 409 : 500).json({ error: error.message });
    }
});

router.patch('/negocios/:id/estado', async (req, res) => {
    try {
        const [updated] = await Negocio.update({ estado: Boolean(req.body.estado) }, { where: { id: req.params.id } });
        if (!updated) return res.status(404).json({ error: 'Negocio no encontrado' });
        res.json({ ok: true });
    } catch (error) { res.status(500).json({ error: error.message }); }
});

router.patch('/negocios/:id/renovar', async (req, res) => {
    try {
        const dias = Math.max(1, Number(req.body.dias));
        if (!Number.isFinite(dias)) return res.status(400).json({ error: 'Ingrese una cantidad válida de días' });
        const negocio = await Negocio.findByPk(req.params.id);
        if (!negocio) return res.status(404).json({ error: 'Negocio no encontrado' });
        const hoy = new Date();
        const finActual = negocio.fecha_fin_suscripcion ? new Date(`${negocio.fecha_fin_suscripcion}T00:00:00`) : hoy;
        const base = finActual > hoy ? finActual : hoy;
        const nuevoFin = new Date(base);
        nuevoFin.setDate(nuevoFin.getDate() + dias);
        await negocio.update({ fecha_inicio_suscripcion: negocio.fecha_inicio_suscripcion || hoy.toISOString().slice(0, 10), fecha_fin_suscripcion: nuevoFin.toISOString().slice(0, 10), estado: true });
        res.json({ ok: true, fecha_fin_suscripcion: nuevoFin.toISOString().slice(0, 10) });
    } catch (error) { res.status(500).json({ error: error.message }); }
});

router.post('/negocios/:id/usuarios', async (req, res) => {
    try {
        const { nombre_completo, username, password, rol = 'VENDEDOR' } = req.body;
        if (!username || !password || !['ADMIN', 'VENDEDOR', 'ALMACENERO'].includes(rol)) return res.status(400).json({ error: 'Datos de usuario inválidos' });
        const negocio = await Negocio.findByPk(req.params.id);
        if (!negocio) return res.status(404).json({ error: 'Negocio no encontrado' });
        const user = await Usuario.create({ negocio_id: negocio.id, nombre_completo, username, password: await hashPassword(password), rol, estado: true });
        res.status(201).json({ id: user.id, username: user.username, rol: user.rol });
    } catch (error) { res.status(error.name === 'SequelizeUniqueConstraintError' ? 409 : 500).json({ error: error.message }); }
});

module.exports = router;
