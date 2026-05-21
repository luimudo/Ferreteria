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

app.use('/api/ventas', ventaRoutes);
app.use('/api/dashboard', require('./routes/dashboardRoutes'));
app.use('/api/creditos', require('./routes/creditoRoutes'));
app.use('/api/clientes', require('./routes/clienteRoutes'));
app.use('/api/proveedores', require('./routes/proveedorRoutes'));
app.use('/api/categorias', require('./routes/categoriaRoutes'));
app.use('/api/productos', require('./routes/productoRoutes'));
app.use('/api/compras', require('./routes/compraRoutes'));
app.use('/api/correlativos', require('./routes/correlativoRoutes'));
app.use('/api/configuracion', require('./routes/configuracionRoutes'));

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

        await sequelize.sync();
        console.log('Database synced');

        const { initCorrelativos } = require('./controllers/correlativoController');
        await initCorrelativos();
        console.log('Correlatives checked/initialized');
    } catch (error) {
        console.error('Unable to connect to the database:', error);
    }
});
