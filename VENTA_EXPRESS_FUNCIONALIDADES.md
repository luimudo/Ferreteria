# Venta Express — Guía funcional

Venta Express es una aplicación web responsive para administrar las operaciones de venta, compra, inventario, crédito y caja de un negocio. Se utiliza desde computadora, tablet o celular y trabaja con usuarios, negocios y suscripciones independientes.

## Perfiles de acceso

- **Superadmin:** administra los negocios registrados, sus suscripciones y renovaciones.
- **Administrador:** administra la operación completa de su negocio, incluyendo usuarios, configuración, inventario, compras, ventas, anulaciones y caja.
- **Vendedor / Almacenero:** acceden únicamente a las opciones habilitadas para su rol dentro de su negocio.

Los datos de cada negocio se encuentran aislados: usuarios, productos, clientes, documentos, compras y reportes pertenecen exclusivamente a su negocio.

## Operación comercial

### Punto de venta

- Búsqueda de productos y selección rápida de ítems.
- La cantidad inicial de cada producto es **1** y puede editarse antes de confirmar la venta.
- Venta al contado y venta al crédito.
- Selección o registro de cliente.
- Validación de stock disponible.
- Generación de comprobantes: ticket, boleta y factura.
- Numeración por negocio y por tipo de comprobante.
- Descarga del comprobante generado al finalizar la venta, incluso cuando la venta es al crédito.

### Comprobantes de venta

- Ticket con datos del negocio, cliente, detalle de productos y total.
- Boleta y factura con serie, número, datos comerciales del negocio y detalle de la operación.
- En tickets no se considera IGV: el total se registra como importe final.
- Las boletas y facturas pueden considerar los datos de subtotal e IGV configurados para el negocio.
- Los PDF se guardan para consulta y descarga posterior.

### Anulación de ventas

- Un administrador puede anular un documento de venta.
- La anulación restaura el stock de los productos involucrados.
- La venta queda identificada como anulada y deja de afectar los totales operativos.
- Se genera un documento PDF de sustento de la anulación.

### Créditos

- Registro de ventas al crédito.
- Consulta de saldos pendientes por cliente.
- Registro de pagos de crédito y actualización automática del saldo.

## Inventario y compras

### Productos y categorías

- Registro y edición de productos.
- Control de código, descripción, categoría, precios y stock.
- Activación o desactivación de productos y categorías.
- Organización del catálogo por categorías.

### Compras y proveedores

- Registro de proveedores.
- Registro de compras y detalle de productos adquiridos.
- Actualización del stock al registrar una compra.
- Consulta de movimientos de compras y pagos relacionados.

## Clientes, usuarios y configuración

- Registro y mantenimiento de clientes.
- Gestión de usuarios por negocio y asignación de roles.
- Configuración de los datos comerciales del negocio: nombre, RUC, dirección, teléfono y logo.
- Configuración de correlativos para ticket, boleta y factura.
- Los negocios nuevos reciben correlativos iniciales para los tres tipos de documento.

## Reportes y caja

- Dashboard de ventas y actividad del negocio.
- Consulta de documentos de venta, descarga de PDF y anulación cuando corresponda.
- Módulo de caja para administradores.
- Resumen de ingresos por ventas al contado y cobros de crédito.
- Resumen de egresos por compras pagadas en efectivo.
- Saldo de caja para facilitar el cuadre operativo.

## Suscripciones y soporte

- Cada negocio puede tener fecha de inicio y vencimiento de suscripción.
- Cuando una suscripción vence, los usuarios de ese negocio no pueden iniciar sesión.
- El superadmin puede renovar una suscripción por días mediante un modal.
- La fecha de vencimiento se muestra dentro de la aplicación para los usuarios del negocio.
- Soporte y renovaciones:
  - WhatsApp: **+51 947 558 061**
  - Correo: **luimudo@gmail.com**

## Experiencia de uso

- Diseño adaptable a celular, tablet y computadora.
- Menú lateral en escritorio y menú móvil en pantallas pequeñas.
- Nombre del sistema: **Venta Express**.
- Nombre del negocio visible en la parte superior izquierda.
- Accesos de soporte mediante WhatsApp y correo dentro de la aplicación.
