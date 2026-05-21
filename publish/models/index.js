const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Usuario = sequelize.define('usuarios', {
    nombre_completo: DataTypes.STRING,
    username: DataTypes.STRING,
    password: DataTypes.STRING, // hash
    rol: DataTypes.ENUM('ADMIN', 'VENDEDOR', 'ALMACENERO'),
    estado: DataTypes.BOOLEAN
}, {
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
});

const Cliente = sequelize.define('clientes', {
    tipo_documento: DataTypes.ENUM('DNI', 'RUC', 'CE'),
    numero_documento: DataTypes.STRING,
    nombre_razon_social: DataTypes.STRING,
    direccion: DataTypes.STRING,
    telefono: DataTypes.STRING,
    email: DataTypes.STRING
}, {
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false
});

const Producto = sequelize.define('productos', {
    codigo_barras: DataTypes.STRING,
    nombre: DataTypes.STRING,
    unidad_medida: DataTypes.ENUM('UND', 'KG', 'M', 'LT', 'CAJA'),
    precio_compra: DataTypes.DECIMAL(10, 2),
    precio_venta: DataTypes.DECIMAL(10, 2),
    stock_actual: DataTypes.DECIMAL(10, 3),
    stock_minimo: DataTypes.DECIMAL(10, 3),
    estado: DataTypes.BOOLEAN,
    categoria_id: DataTypes.INTEGER // Added
}, {
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
});

const Correlativo = sequelize.define('correlativos', {
    tipo_comprobante: DataTypes.STRING,
    serie: DataTypes.STRING,
    numero_actual: DataTypes.INTEGER
}, { 
    tableName: 'correlativos',
    timestamps: false 
});

const Venta = sequelize.define('ventas', {
    cliente_id: DataTypes.INTEGER,
    usuario_id: DataTypes.INTEGER,
    tipo_comprobante: DataTypes.STRING,
    serie: DataTypes.STRING,
    numero: DataTypes.STRING,
    fecha_emision: DataTypes.DATE,
    condicion_pago: DataTypes.ENUM('CONTADO', 'CREDITO'),
    estado_deuda: DataTypes.ENUM('PENDIENTE', 'PAGADO'),
    subtotal: DataTypes.DECIMAL(10, 2),
    igv: DataTypes.DECIMAL(10, 2),
    total: DataTypes.DECIMAL(10, 2),
    estado: DataTypes.ENUM('EMITIDO', 'ANULADO')
}, {
    tableName: 'ventas',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false
});

const DetalleVenta = sequelize.define('detalle_ventas', {
    venta_id: DataTypes.INTEGER, // Added
    producto_id: DataTypes.INTEGER, // Added
    cantidad: DataTypes.DECIMAL(10, 3),
    precio_unitario: DataTypes.DECIMAL(10, 2),
    subtotal: DataTypes.DECIMAL(10, 2)
}, { timestamps: false });

const PagoVenta = sequelize.define('pagos_ventas', {
    venta_id: DataTypes.INTEGER, // Added
    usuario_id: DataTypes.INTEGER, // Added
    fecha_pago: DataTypes.DATE,
    monto: DataTypes.DECIMAL(10, 2),
    metodo_pago: DataTypes.ENUM('EFECTIVO', 'TARJETA', 'TRANSFERENCIA', 'YAPE', 'PLIN'),
    referencia: DataTypes.STRING
}, { timestamps: false });

const Categoria = sequelize.define('categorias', {
    nombre: DataTypes.STRING,
    descripcion: DataTypes.STRING,
    estado: DataTypes.BOOLEAN
}, {
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false
});

const Proveedor = sequelize.define('proveedores', {
    ruc: DataTypes.STRING,
    razon_social: DataTypes.STRING,
    direccion: DataTypes.STRING,
    telefono: DataTypes.STRING,
    email: DataTypes.STRING,
    contacto: DataTypes.STRING
}, {
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false
});

const Compra = sequelize.define('compras', {
    proveedor_id: DataTypes.INTEGER, // Added
    usuario_id: DataTypes.INTEGER, // Added
    tipo_comprobante: DataTypes.STRING,
    serie: DataTypes.STRING,
    numero: DataTypes.STRING,
    fecha_emision: DataTypes.DATE,
    condicion_pago: DataTypes.ENUM('CONTADO', 'CREDITO'),
    estado_deuda: DataTypes.ENUM('PENDIENTE', 'PAGADO'),
    total_compra: DataTypes.DECIMAL(10, 2),
    estado: DataTypes.ENUM('REGISTRADO', 'ANULADO')
}, {
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false
});

const Configuracion = sequelize.define('configuracion', {
    nombre_empresa: DataTypes.STRING,
    direccion: DataTypes.STRING,
    telefono: DataTypes.STRING,
    logo_url: DataTypes.STRING,
    tipo_impresora: DataTypes.ENUM('ETIQUETERA', 'IMPRESORA')
}, {
    tableName: 'configuracion',
    timestamps: false
});

const DetalleCompra = sequelize.define('detalle_compras', {
    cantidad: DataTypes.DECIMAL(10, 3),
    costo_unitario: DataTypes.DECIMAL(10, 2),
    subtotal: DataTypes.DECIMAL(10, 2)
}, { timestamps: false });

// Relations
// Ventas
Venta.belongsTo(Cliente, { foreignKey: 'cliente_id' });
Venta.belongsTo(Usuario, { foreignKey: 'usuario_id' });
Venta.hasMany(DetalleVenta, { foreignKey: 'venta_id' });
DetalleVenta.belongsTo(Venta, { foreignKey: 'venta_id' });
DetalleVenta.belongsTo(Producto, { foreignKey: 'producto_id' });
Venta.hasMany(PagoVenta, { foreignKey: 'venta_id' });
PagoVenta.belongsTo(Venta, { foreignKey: 'venta_id' });

// Productos & Categorias
Producto.belongsTo(Categoria, { foreignKey: 'categoria_id' });
Categoria.hasMany(Producto, { foreignKey: 'categoria_id' });

// Compras
Compra.belongsTo(Proveedor, { foreignKey: 'proveedor_id' });
Compra.belongsTo(Usuario, { foreignKey: 'usuario_id' });
Compra.hasMany(DetalleCompra, { foreignKey: 'compra_id' });
DetalleCompra.belongsTo(Compra, { foreignKey: 'compra_id' });
DetalleCompra.belongsTo(Producto, { foreignKey: 'producto_id' });

module.exports = {
    sequelize,
    Usuario,
    Cliente,
    Proveedor,
    Categoria,
    Producto,
    Correlativo,
    Venta,
    DetalleVenta,
    PagoVenta,
    Compra,
    DetalleCompra,
    Configuracion
};
