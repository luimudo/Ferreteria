const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { sequelize } = require('./models');
const ventaRoutes = require('./routes/ventaRoutes');

dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/ventas', ventaRoutes);
app.use('/api/clientes', require('./routes/clienteRoutes'));
app.use('/api/proveedores', require('./routes/proveedorRoutes'));
app.use('/api/categorias', require('./routes/categoriaRoutes'));
app.use('/api/productos', require('./routes/productoRoutes'));
app.use('/api/compras', require('./routes/compraRoutes'));
app.use('/api/correlativos', require('./routes/correlativoRoutes'));

// Root
app.get('/', (req, res) => {
    res.send('API Ferreteria OK');
});

const PORT = process.env.PORT || 4000;

// Start Server
app.listen(PORT, async () => {
    console.log(`Server running on port ${PORT}`);
    try {
        await sequelize.authenticate();
        console.log('Database connected!');
        // await sequelize.sync(); // Optional: Sync models
    } catch (error) {
        console.error('Unable to connect to the database:', error);
    }
});
