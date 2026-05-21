const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const { sequelize } = require('./models');
const ventaRoutes = require('./routes/ventaRoutes');

dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// API Routes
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

// Serve frontend static files
app.use(express.static(path.join(__dirname, 'public')));

// SPA fallback — todas las rutas no-API devuelven index.html
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 4000;

// Start Server
app.listen(PORT, async () => {
    console.log(`Server running on port ${PORT}`);
    try {
        await sequelize.authenticate();
        console.log('Database connected!');
        
        // Sync models to ensure tables exist
        await sequelize.sync();
        console.log('Database synced');
        
        // Initialize correlatives if missing
        const { initCorrelativos } = require('./controllers/correlativoController');
        await initCorrelativos();
        console.log('Correlatives checked/initialized');
    } catch (error) {
        console.error('Unable to connect to the database:', error);
    }
});
