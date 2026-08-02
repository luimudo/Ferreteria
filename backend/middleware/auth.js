const crypto = require('crypto');
const { Usuario, Negocio } = require('../models');

const secret = process.env.AUTH_SECRET || 'cambiar-esta-clave-en-produccion';

const sign = (payload) => {
    const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
    const signature = crypto.createHmac('sha256', secret).update(body).digest('base64url');
    return `${body}.${signature}`;
};

const verify = (token) => {
    const [body, signature] = String(token || '').split('.');
    if (!body || !signature) return null;
    const expected = crypto.createHmac('sha256', secret).update(body).digest('base64url');
    if (signature.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null;
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!payload.exp || payload.exp < Date.now()) return null;
    return payload;
};

const createToken = (user) => sign({ userId: user.id, exp: Date.now() + 8 * 60 * 60 * 1000 });

const requireAuth = async (req, res, next) => {
    try {
        const token = req.headers.authorization?.replace(/^Bearer\s+/i, '');
        const payload = verify(token);
        if (!payload) return res.status(401).json({ error: 'Sesión inválida o expirada' });

        const user = await Usuario.findByPk(payload.userId, { include: [{ model: Negocio, attributes: ['id', 'nombre', 'estado', 'fecha_inicio_suscripcion', 'fecha_fin_suscripcion'] }] });
        if (!user || !user.estado) return res.status(401).json({ error: 'Usuario deshabilitado' });
        if (user.rol !== 'SUPERADMIN' && (!user.negocio_id || !user.negocio || !user.negocio.estado)) {
            return res.status(403).json({ error: 'El negocio está deshabilitado' });
        }
        if (user.rol !== 'SUPERADMIN' && user.negocio.fecha_fin_suscripcion && user.negocio.fecha_fin_suscripcion < new Date().toISOString().slice(0, 10)) {
            return res.status(403).json({ error: 'Su suscripción ha caducado. Comuníquese con el administrador.' });
        }
        req.user = user;
        req.negocioId = user.negocio_id;
        next();
    } catch (error) {
        res.status(401).json({ error: 'Sesión inválida' });
    }
};

const requireRole = (...roles) => (req, res, next) => {
    if (!req.user || !roles.includes(req.user.rol)) return res.status(403).json({ error: 'No autorizado' });
    next();
};

const requireBusiness = (req, res, next) => {
    if (!req.negocioId) return res.status(403).json({ error: 'Esta operación requiere una sesión de negocio' });
    next();
};

module.exports = { createToken, requireAuth, requireRole, requireBusiness };
