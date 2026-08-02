const tenantWhere = (req, where = {}) => {
    if (!req.negocioId) throw new Error('Esta operación requiere un negocio');
    return { ...where, negocio_id: req.negocioId };
};

const tenantData = (req, data = {}) => {
    const clean = { ...data };
    delete clean.negocio_id;
    if (!req.negocioId) throw new Error('Esta operación requiere un negocio');
    return { ...clean, negocio_id: req.negocioId };
};

module.exports = { tenantWhere, tenantData };
