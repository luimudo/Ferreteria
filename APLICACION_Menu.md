# Restaurant Express

**Restaurant Express** es un SaaS multi-tenant de gestión de restaurantes: cada
negocio (empresa) tiene su propio espacio aislado con mesas, carta, pedidos,
cocina, despacho, usuarios y menú público, sobre una plataforma administrada
por un superadministrador que controla las suscripciones y el ciclo de pago
de cada cliente.

## Índice

1. [Visión general y arquitectura](#visión-general-y-arquitectura)
2. [Modelo multi-tenant y aislamiento de datos](#modelo-multi-tenant-y-aislamiento-de-datos)
3. [Funcionalidad por módulo](#funcionalidad-por-módulo)
4. [Roles y permisos](#roles-y-permisos)
5. [Tiempo real (Socket.IO)](#tiempo-real-socketio)
6. [Correo saliente](#correo-saliente)
7. [Modelo de datos](#modelo-de-datos)
8. [Consideraciones técnicas y de seguridad](#consideraciones-técnicas-y-de-seguridad)
9. [Responsividad](#responsividad)
10. [Estructura de carpetas](#estructura-de-carpetas)

---

## Visión general y arquitectura

| Capa | Tecnología |
|---|---|
| Frontend | React 19 + Vite + TypeScript, React Router, TanStack Query, Zustand, Axios, Socket.IO client |
| Backend | Node.js + Express + TypeScript, arquitectura en capas (routes → controller → service → repository) |
| Base de datos | MySQL (mysql2/promise, sin ORM, SQL directo) |
| Tiempo real | Socket.IO (salas por empresa) |
| Correo | Nodemailer sobre SMTP (Gmail u otro proveedor) |
| Autenticación | JWT (access + refresh token), dos esquemas de login independientes (tenant y superadmin) |
| Subida de archivos | Multer (comprobantes de pago) |
| Programación de tareas | node-cron (recordatorios de vencimiento) |

El backend expone una API REST bajo `/api`, y en producción el mismo proceso
Express también sirve el build estático del frontend (un solo sitio, ver
`DESPLIEGUE.md`). En desarrollo, Vite corre en un puerto aparte (`5173`) y
proxya `/api` y `/socket.io` hacia el backend (`4000`).

---

## Modelo multi-tenant y aislamiento de datos

- Cada restaurante es una fila en la tabla `empresas` (el "tenant").
- Todas las tablas operativas (`usuarios`, `categorias`, `productos`, `mesas`,
  `pedidos`, `metodos_pago`, etc.) tienen una columna `empresa_id`.
- El JWT de cada usuario lleva el `empresaId` embebido y firmado; nunca se
  envía ni se confía en un `empresaId` que venga del cliente (body/query).
- **Todas** las queries de cada módulo filtran explícitamente por
  `WHERE empresa_id = ?`, tanto en `SELECT` como en `UPDATE`/`DELETE`. Un
  usuario de la empresa A nunca puede leer ni modificar un recurso
  (`id` correcto pero de otra empresa) — la consulta simplemente no
  encuentra la fila y responde 404.
- El email de los usuarios (`usuarios.email`) es **único globalmente** (no
  por empresa), para que el login por email nunca sea ambiguo entre
  distintos restaurantes.
- El único punto de disciplina manual: cualquier query nueva que se agregue
  a futuro debe incluir el filtro `empresa_id`; no hay una capa automática
  (RLS de MySQL) que lo fuerce.

---

## Funcionalidad por módulo

### Autenticación (tenant)
- `POST /api/auth/login` — login con email global + password (bcrypt), devuelve access token (8h) y refresh token (7d).
- `POST /api/auth/refresh` — renueva el access token a partir del refresh token.
- El login se bloquea (403) si la suscripción de la empresa está vencida o suspendida.

### Empresas (onboarding y configuración)
- `POST /api/empresas/registro` — alta pública de un nuevo restaurante: crea la empresa, su primer usuario `admin`, un método de pago "Efectivo" por defecto, calcula automáticamente el período de prueba (3 días por defecto) y devuelve sesión ya autenticada.
- `GET/PATCH /api/empresas/me` — datos generales del restaurante (nombre comercial, razón social, RUC, WhatsApp, logo, moneda, zona horaria), con `dias_restantes` y `estado_acceso` calculados.
- `GET/POST/PATCH /api/empresas/me/metodos-pago` — métodos de pago propios de cada restaurante (activar/desactivar).
- Slug único autogenerado a partir del nombre comercial (usado en el menú público `/m/:slug`).

### Usuarios (staff)
- Cada empresa administra su propio staff: roles `admin`, `caja`, `mozo`, `cocina`, `despacho`, `repartidor`.
- Solo un `admin` puede crear usuarios nuevos dentro de su empresa.

### Carta (categorías y productos)
- CRUD de categorías (con orden y activo/inactivo).
- CRUD de productos (nombre, descripción, precio, imagen, disponibilidad, soporte para combos vía `producto_combo_items`).
- Menú del día (`menu_dia`, `menu_dia_items`) con tipos (entrada, segundo, refresco, postre, combo) y clonación de un día a otro.

### Mesas
- CRUD de mesas (número, zona, capacidad).
- Estados: `libre`, `ocupada`, `por_cobrar`. Cambia automáticamente a `por_cobrar` cuando se genera la precuenta de un pedido de esa mesa.

### Pedidos
- Canales: salón, WhatsApp, teléfono, web. Modalidades: mesa, para llevar, delivery.
- Máquina de estados validada en el backend (por modalidad): `registrado → en_cocina → listo → (en_despacho) → entregado → pagado`, con `cancelado` disponible en los primeros pasos.
- **Precuenta / nota de venta**: `GET /api/pedidos/:id/precuenta` genera un ticket imprimible (datos de la empresa, ítems, totales, método de pago) sin valor tributario, y marca la mesa como "por cobrar".
- Historial de cambios de estado (`pedido_estado_historial`) para trazabilidad.

### Cocina (KDS) y Despacho
- KDS: tablero kanban en tiempo real con los pedidos agrupados por estado.
- Despacho: gestión de pedidos para llevar/delivery, asignación de repartidor, registro de hora de salida y entrega (`deliveries`).

### Menú público (cara al cliente final)
- `GET /public/:slug/empresa` y `GET /public/:slug/menu` — sin autenticación, pensado para que el cliente escanee un QR en la mesa o reciba el link.
- El cliente arma su pedido y lo envía por WhatsApp con el mensaje pre-armado (no crea el pedido directamente en el sistema, lo dispara vía WhatsApp al número configurado por el restaurante).
- Se desactiva automáticamente si la suscripción del restaurante está vencida o suspendida.

### Panel Superadmin (`/admin`, login independiente)
- Login propio (`POST /api/superadmin/login`), JWT con secreto y expiración independientes del login de los restaurantes.
- Listado de todas las empresas con estado de suscripción (`prueba`, `activa`, `vencida`, `suspendida`) y días restantes.
- Registrar pago manual (días + monto + notas) — extiende la fecha de vencimiento.
- Suspender / reactivar una empresa manualmente, en cualquier momento, independiente de las fechas.
- Historial de pagos por empresa.
- Bandeja de **solicitudes de renovación** (ver siguiente sección).

### Suscripciones y renovación de pago
- Cada empresa nace con `trial_dias` (3 por defecto) y `fecha_vencimiento` calculada automáticamente.
- **Bloqueo real**: si la suscripción está vencida o suspendida, se bloquea el login del tenant, todas las rutas autenticadas (vía `authMiddleware`, que consulta el estado en cada request) y el menú público.
- **Planes de renovación fijos** (el cliente no puede alterar el precio, se calcula en el servidor):

  | Plan | Días | Precio |
  |---|---|---|
  | 1 mes | 30 | S/ 120 |
  | 2 meses | 60 | S/ 210 |
  | 6 meses | 180 | S/ 680 |
  | 1 año | 360 | S/ 1200 |

- **Flujo de renovación**:
  1. El cliente (rol admin) va a Configuración → Renovación de suscripción, ve los datos de pago (Yape/Plin al 947558061, transferencia/CCI a cuenta Interbank), elige plan y método, y sube la constancia de pago (imagen o PDF, máx. 5MB).
  2. Se envía un correo al/los superadmin(es) con los detalles y el comprobante adjunto.
  3. El superadmin revisa la solicitud en `/admin` (puede ver el comprobante en una pestaña nueva), y **Aprueba** (días prellenados según el plan, editable) o **Rechaza** (con motivo opcional).
  4. Al aprobar: se extiende `fecha_vencimiento`, se registra el pago, se envía correo de confirmación al cliente, y llega una **notificación en vivo dentro de la app** (toast, vía Socket.IO) sin necesidad de recargar la página.
  5. Al rechazar: se envía correo con el motivo y notificación en vivo equivalente.
- El comprobante de pago se guarda con nombre de archivo aleatorio (UUID) y solo se puede descargar autenticado (dueño de la empresa o superadmin) — nunca es un archivo público accesible por URL directa.

### Recordatorios automáticos de vencimiento
- Job diario (cron, 8:00am) que revisa qué empresas vencen en `RECORDATORIO_DIAS_ANTES` días (3 por defecto) y aún no fueron notificadas para esa fecha de vencimiento (evita duplicados vía tabla `recordatorios_suscripcion`).
- Envía correo tanto al/los admin(es) del restaurante como a los superadmin(es) activos.
- Disparo manual disponible: `POST /api/superadmin/recordatorios/ejecutar`.

### Notificación de alta de nueva empresa
- Cada vez que se registra un restaurante nuevo, todos los superadmin activos reciben un correo con el nombre, slug y datos del admin creado.

---

## Roles y permisos

| Rol | Alcance |
|---|---|
| `admin` (por empresa) | Todo dentro de su empresa: configuración, usuarios, métodos de pago, renovación de suscripción |
| `caja`, `mozo`, `cocina`, `despacho`, `repartidor` | Operación diaria (pedidos, mesas, KDS, despacho) según su función; no pueden crear usuarios ni tocar configuración/facturación |
| Superadmin (global, tabla `superadmins`) | Administra todas las empresas de la plataforma: suscripciones, pagos, suspensión, aprobación de renovaciones. No pertenece a ninguna empresa ni ve datos operativos (pedidos, carta, etc.) de los restaurantes |

---

## Tiempo real (Socket.IO)

Cada cliente autenticado se conecta a una sala `empresa:<id>` (autenticación
vía JWT en el handshake). Eventos actuales:

- `pedido:creado`, `pedido:estado_cambiado` — refrescan Pedidos, KDS, Despacho, Mesas.
- `mesa:estado_cambiado` — refresca la grilla de Mesas (incluye el paso automático a "por cobrar" al generar una precuenta).
- `suscripcion:renovada`, `suscripcion:renovacion_rechazada` — disparan la notificación en vivo (toast) y refrescan el badge de vencimiento sin recargar la página.

---

## Correo saliente

Todos los correos se envían vía `nodemailer` sobre SMTP (configurado hoy con
Gmail + contraseña de aplicación). Si el SMTP no está configurado
(`SMTP_HOST`/`SMTP_USER`/`SMTP_PASS` vacíos), el sistema **no falla**: registra
un aviso en el log del servidor y continúa funcionando con normalidad.

Correos que se envían:
- Confirmación de renovación aprobada / rechazada (al cliente).
- Nueva solicitud de renovación, con el comprobante adjunto (al superadmin).
- Recordatorio de vencimiento próximo (al cliente y al superadmin).
- Nueva empresa registrada en la plataforma (al superadmin).

---

## Modelo de datos

Tablas principales (MySQL, InnoDB, `utf8mb4`):

```
empresas            -- tenant: datos generales + estado de suscripcion
superadmins         -- administradores de la plataforma (login independiente)
usuarios            -- staff por empresa (email global unico)
metodos_pago        -- metodos de pago propios de cada empresa
categorias / productos / producto_combo_items
menus_dia / menu_dia_items
mesas
pedidos / pedido_items / pedido_estado_historial
deliveries

pagos_suscripcion         -- historico de pagos confirmados por el superadmin
solicitudes_renovacion    -- solicitudes de renovacion enviadas por el cliente
recordatorios_suscripcion -- control para no duplicar el recordatorio por correo
```

Ver `backend/sql/schema.sql` para el DDL completo y `backend/sql/migrations/`
para el historial incremental de cambios.

---

## Consideraciones técnicas y de seguridad

- **Contraseñas**: hasheadas con bcrypt (`bcryptjs`), nunca en texto plano.
- **JWT**: dos secretos independientes (tenant vs. superadmin) para que un
  token de un esquema nunca sea válido en el otro.
- **Subida de archivos**: solo imágenes (jpg/png/webp) o PDF, máx. 5MB,
  nombre de archivo aleatorio (UUID), fuera del directorio público servido
  por el frontend.
- **Aislamiento de datos**: ver sección de multi-tenant.
- **Validación de entrada**: Zod en todos los endpoints que reciben body/query.
- **Manejo de errores**: clases de error tipadas (`NotFoundError`,
  `UnauthorizedError`, `ForbiddenError`, `BadRequestError`, `ConflictError`)
  con middleware central que traduce a códigos HTTP.
- **Transacciones**: operaciones multi-tabla (crear pedido, registrar pago,
  aprobar renovación, registrar empresa) usan transacciones MySQL explícitas
  para evitar estados inconsistentes.

---

## Responsividad

La aplicación está construida para adaptarse a cualquier tamaño de
pantalla (celular, tablet, laptop, monitor grande):

- Navegación con scroll horizontal / wrap en pantallas angostas.
- Layouts de dos columnas colapsan a una sola columna por debajo de 860px.
- Tablas con scroll horizontal contenido (nunca rompen el layout de la página).
- Formularios con envoltura (`flex-wrap`) en vez de comprimirse.
- El menú público (cara al cliente, pensado para celulares vía QR) es
  mobile-first desde su diseño original.

---

## Estructura de carpetas

```
menu/
├── backend/
│   ├── src/
│   │   ├── modules/       -- un folder por dominio (routes/controller/service/repository/schema)
│   │   ├── middlewares/   -- auth, superadmin, manejo de errores
│   │   ├── jobs/          -- tareas programadas (recordatorios)
│   │   ├── realtime/      -- Socket.IO
│   │   ├── shared/        -- utilidades, constantes, tipos compartidos
│   │   └── config/        -- env, conexion a BD, scripts de seed
│   ├── sql/                -- schema.sql + migrations/
│   └── uploads/comprobantes/
├── frontend/
│   └── src/
│       ├── features/       -- una carpeta por pantalla/dominio
│       ├── layouts/        -- AppLayout (header, nav, footer, notificaciones)
│       ├── components/     -- Logo, Footer
│       ├── store/          -- Zustand (sesion tenant y superadmin, por separado)
│       └── api/            -- cliente Axios + Socket.IO
├── publicacion/             -- paquete de despliegue (ver DESPLIEGUE.md)
└── docs/                    -- esta documentacion
```
