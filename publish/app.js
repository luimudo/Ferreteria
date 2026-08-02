const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config();

console.log('Bootstrapping application...');

process.on('uncaughtException', (error) => {
    console.error('Uncaught exception during startup/runtime:', error);
});

process.on('unhandledRejection', (error) => {
    console.error('Unhandled rejection during startup/runtime:', error);
});

let sequelize;
let ventaRoutes;

try {
    ({ sequelize } = require('./models'));
    ventaRoutes = require('./routes/ventaRoutes');
    console.log('Core modules loaded successfully.');
} catch (error) {
    console.error('Startup module load error:', error);
    throw error;
}

const app = express();

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

const { requireAuth, requireBusiness } = require('./middleware/auth');
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/admin', requireAuth, require('./routes/adminRoutes'));
app.use('/api/usuarios', requireAuth, require('./routes/usuarioRoutes'));

app.use('/api/ventas', requireAuth, requireBusiness, ventaRoutes);
app.use('/api/dashboard', requireAuth, requireBusiness, require('./routes/dashboardRoutes'));
app.use('/api/creditos', requireAuth, requireBusiness, require('./routes/creditoRoutes'));
app.use('/api/clientes', requireAuth, requireBusiness, require('./routes/clienteRoutes'));
app.use('/api/proveedores', requireAuth, requireBusiness, require('./routes/proveedorRoutes'));
app.use('/api/categorias', requireAuth, requireBusiness, require('./routes/categoriaRoutes'));
app.use('/api/productos', requireAuth, requireBusiness, require('./routes/productoRoutes'));
app.use('/api/compras', requireAuth, requireBusiness, require('./routes/compraRoutes'));
app.use('/api/correlativos', requireAuth, requireBusiness, require('./routes/correlativoRoutes'));
app.use('/api/configuracion', requireAuth, requireBusiness, require('./routes/configuracionRoutes'));
app.use('/api/caja', requireAuth, requireBusiness, require('./routes/cajaRoutes'));

app.get('/health', (_req, res) => {
    res.status(200).json({ ok: true });
});

app.use(express.static(path.join(__dirname, 'public')));

app.get('*', (req, res) => {
    if (path.extname(req.path)) {
        return res.status(404).end();
    }

    return res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 4000;

app.listen(PORT, async () => {
    console.log(`Server running on port ${PORT}`);

    try {
        await sequelize.authenticate();
        console.log('Database connected!');

        await sequelize.sync({ alter: true });
        console.log('Database synced');

        const { Negocio, Usuario, Correlativo } = require('./models');
        const { hashPassword } = require('./utils/password');
        let negocioBase = await Negocio.findOne({ order: [['id', 'ASC']] });
        if (!negocioBase) negocioBase = await Negocio.create({ nombre: 'Negocio principal', estado: true });
        const legacyModels = require('./models');
        for (const model of [legacyModels.Usuario, legacyModels.Cliente, legacyModels.Producto, legacyModels.Categoria, legacyModels.Proveedor, legacyModels.Venta, legacyModels.DetalleVenta, legacyModels.PagoVenta, legacyModels.Compra, legacyModels.DetalleCompra, legacyModels.Configuracion, legacyModels.Correlativo]) {
            if (model === Usuario) continue;
            await model.update({ negocio_id: negocioBase.id }, { where: { negocio_id: null } });
        }
        // Legacy records created before multi-business support did not always set estado.
        await legacyModels.Producto.update({ estado: true }, { where: { estado: null } });
        await legacyModels.Categoria.update({ estado: true }, { where: { estado: null } });
        await Usuario.update(
            { negocio_id: negocioBase.id },
            { where: { negocio_id: null, rol: ['ADMIN', 'VENDEDOR', 'ALMACENERO'] } }
        );
        let superadmin = await Usuario.findOne({ where: { rol: 'SUPERADMIN' } });
        if (!superadmin) {
            superadmin = await Usuario.create({ nombre_completo: 'Super Administrador', username: process.env.SUPERADMIN_USERNAME || 'superadmin', password: await hashPassword(process.env.SUPERADMIN_PASSWORD || 'Cambiar123!'), rol: 'SUPERADMIN', estado: true, negocio_id: null });
            console.log(`Superadmin inicial creado: ${superadmin.username}`);
        }

        const { initCorrelativos } = require('./controllers/correlativoController');
        const negocios = await Negocio.findAll({ attributes: ['id'] });
        for (const negocio of negocios) await initCorrelativos(negocio.id);
        console.log('Correlatives checked/initialized');
    } catch (error) {
        console.error('Unable to connect to the database:', error);
    }
});
