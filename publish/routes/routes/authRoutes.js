const express = require('express');
const { Usuario, Negocio } = require('../models');
const { createToken, requireAuth } = require('../middleware/auth');
const { comparePassword } = require('../utils/password');

const router = express.Router();

router.post('/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        const user = await Usuario.findOne({ where: { username }, include: [{ model: Negocio, attributes: ['id', 'nombre', 'estado', 'fecha_inicio_suscripcion', 'fecha_fin_suscripcion'] }] });
        const validPassword = user && (await comparePassword(password, user.password));
        if (!user || !validPassword) {
            // Migrate legacy plaintext passwords on the first successful login.
            if (!user || user.password !== password) return res.status(401).json({ error: 'Credenciales inválidas' });
            const { hashPassword } = require('../utils/password');
            user.password = await hashPassword(password);
            await user.save();
        }
        if (!user.estado) return res.status(403).json({ error: 'Usuario deshabilitado' });
        if (user.rol !== 'SUPERADMIN' && (!user.negocio || !user.negocio.estado)) return res.status(403).json({ error: 'El negocio está deshabilitado' });
        if (user.rol !== 'SUPERADMIN' && user.negocio.fecha_fin_suscripcion && user.negocio.fecha_fin_suscripcion < new Date().toISOString().slice(0, 10)) return res.status(403).json({ error: 'Su suscripción ha caducado. Comuníquese con el administrador.' });
        res.json({ token: createToken(user), user: { id: user.id, username: user.username, nombre_completo: user.nombre_completo, rol: user.rol, negocio: user.negocio } });
    } catch (error) { res.status(500).json({ error: error.message }); }
});

router.get('/me', requireAuth, (req, res) => res.json({ user: {
    id: req.user.id,
    username: req.user.username,
    nombre_completo: req.user.nombre_completo,
    rol: req.user.rol,
    negocio: req.user.negocio
} }));

module.exports = router;
