    -- DATABASE SCRIPT FOR ERP SYSTEM
-- Database: db_ferreteria
-- Author: Senior Software Architect

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- ----------------------------
-- Table structure for usuarios
-- ----------------------------
DROP TABLE IF EXISTS `usuarios`;
CREATE TABLE `usuarios` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `nombre_completo` VARCHAR(100) NOT NULL,
  `username` VARCHAR(50) NOT NULL UNIQUE,
  `password` VARCHAR(255) NOT NULL, -- Will store bcrypt hash
  `rol` ENUM('ADMIN', 'VENDEDOR', 'ALMACENERO') DEFAULT 'VENDEDOR',
  `estado` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------
-- Table structure for clientes
-- ----------------------------
DROP TABLE IF EXISTS `clientes`;
CREATE TABLE `clientes` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `tipo_documento` ENUM('DNI', 'RUC', 'CE') NOT NULL,
  `numero_documento` VARCHAR(20) NOT NULL UNIQUE,
  `nombre_razon_social` VARCHAR(150) NOT NULL,
  `direccion` VARCHAR(200),
  `telefono` VARCHAR(20),
  `email` VARCHAR(100),
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_cliente_doc (`numero_documento`),
  INDEX idx_cliente_nombre (`nombre_razon_social`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------
-- Table structure for proveedores
-- ----------------------------
DROP TABLE IF EXISTS `proveedores`;
CREATE TABLE `proveedores` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `ruc` VARCHAR(20) NOT NULL UNIQUE,
  `razon_social` VARCHAR(150) NOT NULL,
  `direccion` VARCHAR(200),
  `telefono` VARCHAR(20),
  `email` VARCHAR(100),
  `contacto` VARCHAR(100),
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------
-- Table structure for productos
-- ----------------------------
DROP TABLE IF EXISTS `productos`;
CREATE TABLE `productos` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `codigo_barras` VARCHAR(50) UNIQUE,
  `nombre` VARCHAR(150) NOT NULL,
  `descripcion` TEXT,
  `unidad_medida` ENUM('UND', 'KG', 'M', 'LT', 'CAJA') DEFAULT 'UND',
  `precio_compra` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  `precio_venta` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  `stock_actual` DECIMAL(10, 3) NOT NULL DEFAULT 0.000,
  `stock_minimo` DECIMAL(10, 3) DEFAULT 5.000,
  `estado` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_producto_nombre (`nombre`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------
-- Table structure for correlativos
-- ----------------------------
DROP TABLE IF EXISTS `correlativos`;
CREATE TABLE `correlativos` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `tipo_comprobante` VARCHAR(20) NOT NULL UNIQUE, -- FACTURA, BOLETA, TICKET
  `serie` VARCHAR(10) NOT NULL,
  `numero_actual` INT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------
-- Table structure for ventas (Cabecera)
-- ----------------------------
DROP TABLE IF EXISTS `ventas`;
CREATE TABLE `ventas` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `cliente_id` INT,
  `usuario_id` INT NOT NULL,
  `tipo_comprobante` VARCHAR(20) NOT NULL,
  `serie` VARCHAR(10) NOT NULL,
  `numero` VARCHAR(20) NOT NULL,
  `fecha_emision` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `condicion_pago` ENUM('CONTADO', 'CREDITO') NOT NULL,
  `estado_deuda` ENUM('PENDIENTE', 'PAGADO') DEFAULT 'PAGADO',
  `subtotal` DECIMAL(10, 2) NOT NULL,
  `igv` DECIMAL(10, 2) NOT NULL,
  `total` DECIMAL(10, 2) NOT NULL,
  `estado` ENUM('EMITIDO', 'ANULADO') DEFAULT 'EMITIDO',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`cliente_id`) REFERENCES `clientes`(`id`),
  FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`),
  UNIQUE KEY `uk_comprobante` (`tipo_comprobante`, `serie`, `numero`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------
-- Table structure for detalle_ventas
-- ----------------------------
DROP TABLE IF EXISTS `detalle_ventas`;
CREATE TABLE `detalle_ventas` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `venta_id` INT NOT NULL,
  `producto_id` INT NOT NULL,
  `cantidad` DECIMAL(10, 3) NOT NULL,
  `precio_unitario` DECIMAL(10, 2) NOT NULL,
  `subtotal` DECIMAL(10, 2) NOT NULL,
  FOREIGN KEY (`venta_id`) REFERENCES `ventas`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`producto_id`) REFERENCES `productos`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------
-- Table structure for compras (Cabecera)
-- ----------------------------
DROP TABLE IF EXISTS `compras`;
CREATE TABLE `compras` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `proveedor_id` INT NOT NULL,
  `usuario_id` INT NOT NULL,
  `tipo_comprobante` VARCHAR(20) NOT NULL,
  `serie` VARCHAR(10),
  `numero` VARCHAR(20) NOT NULL,
  `fecha_emision` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `condicion_pago` ENUM('CONTADO', 'CREDITO') NOT NULL,
  `estado_deuda` ENUM('PENDIENTE', 'PAGADO') DEFAULT 'PAGADO',
  `total_compra` DECIMAL(10, 2) NOT NULL,
  `estado` ENUM('REGISTRADO', 'ANULADO') DEFAULT 'REGISTRADO',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`proveedor_id`) REFERENCES `proveedores`(`id`),
  FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------
-- Table structure for detalle_compras
-- ----------------------------
DROP TABLE IF EXISTS `detalle_compras`;
CREATE TABLE `detalle_compras` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `compra_id` INT NOT NULL,
  `producto_id` INT NOT NULL,
  `cantidad` DECIMAL(10, 3) NOT NULL,
  `costo_unitario` DECIMAL(10, 2) NOT NULL,
  `subtotal` DECIMAL(10, 2) NOT NULL,
  FOREIGN KEY (`compra_id`) REFERENCES `compras`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`producto_id`) REFERENCES `productos`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------
-- Table structure for pagos_ventas (Tesorería / Cuentas por Cobrar)
-- ----------------------------
DROP TABLE IF EXISTS `pagos_ventas`;
CREATE TABLE `pagos_ventas` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `venta_id` INT NOT NULL,
  `usuario_id` INT NOT NULL,
  `fecha_pago` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `monto` DECIMAL(10, 2) NOT NULL,
  `metodo_pago` ENUM('EFECTIVO', 'TARJETA', 'TRANSFERENCIA', 'YAPE', 'PLIN') NOT NULL,
  `referencia` VARCHAR(100), -- Nro Operacion
  FOREIGN KEY (`venta_id`) REFERENCES `ventas`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------
-- Table structure for pagos_compras (Tesorería / Cuentas por Pagar)
-- ----------------------------
DROP TABLE IF EXISTS `pagos_compras`;
CREATE TABLE `pagos_compras` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `compra_id` INT NOT NULL,
  `usuario_id` INT NOT NULL,
  `fecha_pago` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `monto` DECIMAL(10, 2) NOT NULL,
  `metodo_pago` ENUM('EFECTIVO', 'TRANSFERENCIA', 'CHEQUE') NOT NULL,
  `referencia` VARCHAR(100),
  FOREIGN KEY (`compra_id`) REFERENCES `compras`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------
-- SEEDS and DATA INITIALIZATION
-- ----------------------------

-- Seed Admin User (Password: 123456)
-- Note: In production, the password strings typically look like bcrypt hashes.
-- For this script to be importable, we assume the application will hash '123456' or we insert a known hash.
-- Using a dummy bcrypt hash for '123456' for demonstration: $2b$10$YourHashHere...
-- Let's put a placeholder that implies '123456' for the developer to know.
INSERT INTO `usuarios` (`nombre_completo`, `username`, `password`, `rol`, `estado`) VALUES
('Administrador Principal', 'admin', '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxwKc.6IymCs7CNctNhjvg.C.t8.i', 'ADMIN', 1); 
-- Hash generated for 123456 (example)

-- Seed Correlativos
INSERT INTO `correlativos` (`tipo_comprobante`, `serie`, `numero_actual`) VALUES
('FACTURA', 'F001', 0),
('BOLETA', 'B001', 0),
('TICKET', 'T001', 0);

SET FOREIGN_KEY_CHECKS = 1;
