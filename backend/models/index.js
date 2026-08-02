const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Negocio = sequelize.define('negocios', {
    nombre: { type: DataTypes.STRING, allowNull: false },
    ruc: DataTypes.STRING,
    estado: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    fecha_inicio_suscripcion: DataTypes.DATEONLY,
    fecha_fin_suscripcion: DataTypes.DATEONLY
}, { timestamps: true, createdAt: 'created_at', updatedAt: 'updated_at' });

const Usuario = sequelize.define('usuarios', {
    nombre_completo: DataTypes.STRING,
    username: { type: DataTypes.STRING, allowNull: false, unique: true },
    password: DataTypes.STRING, // hash
    rol: DataTypes.ENUM('SUPERADMIN', 'ADMIN', 'VENDEDOR', 'ALMACENERO'),
    estado: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    negocio_id: DataTypes.INTEGER
}, {
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
});

const Cliente = sequelize.define('clientes', {
    negocio_id: DataTypes.INTEGER,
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
    negocio_id: DataTypes.INTEGER,
    codigo_barras: DataTypes.STRING,
    nombre: DataTypes.STRING,
    unidad_medida: DataTypes.ENUM('UND', 'KG', 'M', 'LT', 'CAJA'),
    precio_compra: DataTypes.DECIMAL(10, 2),
    precio_venta: DataTypes.DECIMAL(10, 2),
    stock_actual: DataTypes.DECIMAL(10, 3),
    stock_minimo: DataTypes.DECIMAL(10, 3),
    estado: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    categoria_id: DataTypes.INTEGER // Added
}, {
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
});

const Correlativo = sequelize.define('correlativos', {
    negocio_id: DataTypes.INTEGER,
    tipo_comprobante: DataTypes.STRING,
    serie: DataTypes.STRING,
    numero_actual: DataTypes.INTEGER
}, {
    tableName: 'correlativos',
    timestamps: false,
    indexes: [
        { unique: true, fields: ['negocio_id', 'tipo_comprobante'], name: 'correlativos_negocio_tipo_unique' }
    ]
});

const Venta = sequelize.define('ventas', {
    negocio_id: DataTypes.INTEGER,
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
    updatedAt: false,
    indexes: [
        {
            unique: true,
            fields: ['negocio_id', 'tipo_comprobante', 'serie', 'numero'],
            name: 'ventas_negocio_comprobante_unique'
        }
    ]
});

const DetalleVenta = sequelize.define('detalle_ventas', {
    negocio_id: DataTypes.INTEGER,
    venta_id: DataTypes.INTEGER, // Added
    producto_id: DataTypes.INTEGER, // Added
    cantidad: DataTypes.DECIMAL(10, 3),
    precio_unitario: DataTypes.DECIMAL(10, 2),
    subtotal: DataTypes.DECIMAL(10, 2)
}, { timestamps: false });

const PagoVenta = sequelize.define('pagos_ventas', {
    negocio_id: DataTypes.INTEGER,
    venta_id: DataTypes.INTEGER, // Added
    usuario_id: DataTypes.INTEGER, // Added
    fecha_pago: DataTypes.DATE,
    monto: DataTypes.DECIMAL(10, 2),
    metodo_pago: DataTypes.ENUM('EFECTIVO', 'TARJETA', 'TRANSFERENCIA', 'YAPE', 'PLIN'),
    referencia: DataTypes.STRING
}, { timestamps: false });

const Categoria = sequelize.define('categorias', {
    negocio_id: DataTypes.INTEGER,
    nombre: DataTypes.STRING,
    descripcion: DataTypes.STRING,
    estado: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true }
}, {
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false
});

const Proveedor = sequelize.define('proveedores', {
    negocio_id: DataTypes.INTEGER,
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
    negocio_id: DataTypes.INTEGER,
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
    negocio_id: DataTypes.INTEGER,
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
    negocio_id: DataTypes.INTEGER,
    compra_id: DataTypes.INTEGER,
    producto_id: DataTypes.INTEGER,
    cantidad: DataTypes.DECIMAL(10, 3),
    costo_unitario: DataTypes.DECIMAL(10, 2),
    subtotal: DataTypes.DECIMAL(10, 2)
}, { timestamps: false });

// Relations
Negocio.hasMany(Usuario, { foreignKey: 'negocio_id' });
Usuario.belongsTo(Negocio, { foreignKey: 'negocio_id' });
Negocio.hasMany(Cliente, { foreignKey: 'negocio_id' });
Negocio.hasMany(Producto, { foreignKey: 'negocio_id' });
Negocio.hasMany(Categoria, { foreignKey: 'negocio_id' });
Negocio.hasMany(Proveedor, { foreignKey: 'negocio_id' });
Negocio.hasMany(Venta, { foreignKey: 'negocio_id' });
Negocio.hasMany(Compra, { foreignKey: 'negocio_id' });
Negocio.hasMany(Configuracion, { foreignKey: 'negocio_id' });
Negocio.hasMany(Correlativo, { foreignKey: 'negocio_id' });

// Ventas
Venta.belongsTo(Cliente, { foreignKey: 'cliente_id' });
Venta.belongsTo(Usuario, { foreignKey: 'usuario_id' });
Venta.hasMany(DetalleVenta, { foreignKey: 'venta_id', onDelete: 'CASCADE' });
DetalleVenta.belongsTo(Venta, { foreignKey: 'venta_id', onDelete: 'CASCADE' });
DetalleVenta.belongsTo(Producto, { foreignKey: 'producto_id', onDelete: 'CASCADE' });
Venta.hasMany(PagoVenta, { foreignKey: 'venta_id', onDelete: 'CASCADE' });
PagoVenta.belongsTo(Venta, { foreignKey: 'venta_id', onDelete: 'CASCADE' });

// Productos & Categorias
Producto.belongsTo(Categoria, { foreignKey: 'categoria_id' });
Categoria.hasMany(Producto, { foreignKey: 'categoria_id' });

// Compras
Compra.belongsTo(Proveedor, { foreignKey: 'proveedor_id' });
Compra.belongsTo(Usuario, { foreignKey: 'usuario_id' });
Compra.hasMany(DetalleCompra, { foreignKey: 'compra_id', onDelete: 'CASCADE' });
DetalleCompra.belongsTo(Compra, { foreignKey: 'compra_id', onDelete: 'CASCADE' });
DetalleCompra.belongsTo(Producto, { foreignKey: 'producto_id', onDelete: 'CASCADE' });

module.exports = {
    sequelize,
    Negocio,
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
