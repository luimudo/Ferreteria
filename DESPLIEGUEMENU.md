# Despliegue de Restaurant Express

Este documento explica cómo se despliega la aplicación (frontend + backend en
un solo sitio) sobre **hosting compartido Windows con IIS + iisnode**, sin
necesidad de ejecutar `npm install` en el servidor.

## Resumen de la arquitectura de despliegue

- El **backend** (Express) sirve tanto la **API** (`/api/*`) como el
  **build estático del frontend** (React/Vite) desde el mismo proceso Node —
  un solo sitio, un solo dominio.
- La **base de datos** (MySQL) está alojada en un servidor remoto separado
  (hosting compartido tipo cPanel/DirectAdmin con MySQL), independiente del
  hosting Windows donde corre la app.
- El **correo saliente** usa SMTP (hoy Gmail con contraseña de aplicación).

```
Cliente (navegador) → IIS + iisnode → Node/Express → MySQL remoto
                                                    → SMTP remoto (Gmail)
```

## Base de datos remota

- **Servidor**: `MYSQL5036.site4now.net` — puerto `3306`
- **Base de datos**: `db_ac7c08_menu`
- **Usuario**: `ac7c08_menu` (permisos: SELECT, INSERT, UPDATE, DELETE,
  CREATE, DROP, ALTER, INDEX, REFERENCES — suficiente para operar y aplicar
  futuras migraciones, sin privilegio global de `CREATE DATABASE`)
- El esquema completo (17 tablas) y todos los datos existentes al momento de
  la migración ya fueron aplicados y verificados fila por fila contra la
  base local de desarrollo.
- Para aplicar una migración nueva en el futuro: conectar con un cliente
  MySQL (o un script Node con `mysql2`) a esas credenciales y ejecutar el
  `.sql` correspondiente de `backend/sql/migrations/`.

## Generar el paquete de publicación

El paquete se genera **en la máquina de desarrollo** (donde sí se puede
correr `npm install`), y el resultado ya compilado se sube tal cual al
hosting.

```bash
# 1. Backend: compila TypeScript -> JavaScript
cd backend
npm run build          # genera backend/dist

# 2. Frontend: build de producción
cd ../frontend
npm run build           # genera frontend/dist

# 3. Ensamblar la carpeta publicacion/ (ver estructura abajo)
#    - copiar backend/dist         -> publicacion/dist
#    - copiar backend/package.json y package-lock.json -> publicacion/
#    - copiar frontend/dist        -> publicacion/public
#    - copiar backend/sql          -> publicacion/sql (solo referencia)
#    - crear publicacion/uploads/comprobantes/ (vacia)
#    - dentro de publicacion/, instalar SOLO dependencias de produccion:
cd ../publicacion
npm install --omit=dev   # crea publicacion/node_modules (~18MB), sin devDependencies
```

> Si le pides a Claude "regenera la carpeta publicacion", repite estos pasos
> automáticamente y vuelve a dejar todo listo para subir.

## Estructura final del paquete (`publicacion/`)

```
publicacion/
├── web.config              -- configuracion de IIS + iisnode (rutas, seguridad)
├── server.js                -- punto de entrada que usa iisnode (require('./dist/server.js'))
├── dist/                    -- backend compilado (Express)
├── node_modules/            -- dependencias de PRODUCCION ya instaladas
├── public/                  -- frontend compilado (React) — index.html, assets/
├── uploads/comprobantes/    -- aqui se guardan los comprobantes de pago subidos por clientes
├── sql/                     -- schema.sql + migrations/ (solo referencia)
├── .env                     -- variables de entorno de produccion
└── LEEME-DESPLIEGUE.txt     -- instrucciones cortas, mismo contenido resumido
```

## Variables de entorno (`.env`)

```env
PORT=4000                                   # iisnode lo ignora y asigna el puerto real; solo se usa si corres node manualmente
NODE_ENV=production
FRONTEND_URL=https://tu-dominio.com         # cambiar por el dominio real (se usa para CORS)

DB_HOST=MYSQL5036.site4now.net
DB_PORT=3306
DB_USER=ac7c08_menu
DB_PASSWORD=********
DB_NAME=db_ac7c08_menu
DB_CONNECTION_LIMIT=10

JWT_SECRET=<clave aleatoria fuerte, distinta a la de desarrollo>
JWT_EXPIRES_IN=8h
JWT_REFRESH_SECRET=<clave aleatoria fuerte>
JWT_REFRESH_EXPIRES_IN=7d

SUPERADMIN_JWT_SECRET=<clave aleatoria fuerte, distinta a las anteriores>
SUPERADMIN_JWT_EXPIRES_IN=8h
TRIAL_DIAS_DEFAULT=3

SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=luimudo@gmail.com
SMTP_PASS=<contraseña de aplicacion de Gmail, no la clave normal>
SMTP_FROM=luimudo@gmail.com
RECORDATORIO_DIAS_ANTES=3
```

Las claves JWT de producción **deben ser distintas** a las de desarrollo
(así invalida cualquier token viejo y evita que un token de dev funcione en
producción). Se generan así:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

## `web.config` — cómo funciona el ruteo en IIS

```
Request                      → Accion
─────────────────────────────────────────────────────────────
/assets/*.js, *.css          → servido directo por IIS desde public/assets/
/favicon.svg, /icons.svg     → servido directo por IIS desde public/
/api/*                       → reescrito a server.js (Node/Express)
/socket.io/*                 → reescrito a server.js (Node/Express)
/mesas, /configuracion, etc. → reescrito a server.js, que sirve public/index.html
                                 (fallback SPA — React Router toma el control en el navegador)
```

Puntos clave del `web.config`:
- El **frontend compilado** (`public/assets/*`, `favicon.svg`, `icons.svg`)
  se sirve directo por IIS, sin pasar por Node — más rápido, y evita que un
  `.js`/`.css` caiga por error al fallback HTML del SPA (ver errata conocida
  más abajo).
- Todo lo demás pasa por `server.js`, que decide si es API o una ruta del
  SPA.
- `hiddenSegments` bloquea el acceso directo por URL a `node_modules/`,
  `dist/`, `uploads/` y `sql/` — nadie puede pedir esas rutas por HTTP
  directamente, aunque físicamente estén en el sitio. Los comprobantes de
  pago (`uploads/comprobantes/`) **solo** se descargan autenticados vía la
  API, nunca como link público.
- `.env` y `.ts` están bloqueados como extensión de archivo.

### Errata conocida (ya corregida)

La primera versión del `web.config` intentaba servir los assets bajo un
prefijo `public/` en la URL, pero Vite genera referencias absolutas desde la
raíz (`/assets/index-XXXX.js`, sin `/public`). Esto causaba el error del
navegador:

```
Refused to apply style ... MIME type ('text/html') is not a supported
stylesheet MIME type
```

porque toda petición a `/assets/*` caía al fallback de Node, que respondía
con `index.html` (HTML) en vez del archivo real. La versión actual del
`web.config` reescribe `/assets/*` → `public/assets/*` correctamente.

## Pasos para publicar en el hosting

1. **Confirmar que el hosting tenga iisnode habilitado** para el sitio
   (módulo de IIS que permite ejecutar Node.js). Si no aparece disponible,
   pedir soporte al proveedor, o preguntar si en su lugar usan un panel tipo
   Plesk con selector de Node.js (la estructura cambia un poco en ese caso).
2. **Subir todo el contenido de `publicacion/`** (incluyendo `node_modules/`)
   a la raíz del sitio vía FTP/File Manager, respetando exactamente la
   estructura de carpetas.
3. **Revisar el `.env`** antes/después de subir: como mínimo, actualizar
   `FRONTEND_URL` al dominio real.
4. **Dar permiso de escritura** a la carpeta `uploads/comprobantes/` para el
   usuario/identidad del Application Pool de IIS (normalmente `IIS_IUSRS` o
   el App Pool Identity específico del sitio) — ahí se guardan los
   comprobantes de pago que suben los clientes.
5. **Probar**:
   - `https://tu-dominio.com/` → login de restaurantes
   - `https://tu-dominio.com/admin/login` → login de superadmin
   - Revisar la consola del navegador (F12) por cualquier error de carga de
     assets o de CORS.

## Notas técnicas adicionales

- **Puerto**: iisnode inyecta `process.env.PORT` como un *named pipe* (texto,
  no un número) cuando corre detrás de IIS. El código (`backend/src/server.ts`)
  ya detecta esto y evita forzar `Number()` sobre un valor que no es
  numérico — si esta lógica se toca en el futuro, hay que preservar ese
  comportamiento o la app no arrancará bajo IIS.
- **WebSockets**: Socket.IO se usa para notificaciones y actualizaciones en
  vivo (mesas, pedidos, KDS, confirmaciones de renovación). Si el hosting no
  soporta WebSockets sobre iisnode, Socket.IO cae automáticamente a
  *long-polling* — sigue funcionando, solo un poco menos instantáneo.
- **Un solo proceso**: no hay balanceo de carga ni múltiples instancias; para
  el volumen esperado de un hosting compartido esto es adecuado. Si el
  tráfico crece significativamente, considerar migrar a un hosting con
  soporte nativo de Node (Vercel/Railway/VPS) más adelante.
- **Regenerar el paquete tras cambios de código**: repetir los pasos de
  "Generar el paquete de publicación"; no es necesario tocar `web.config`,
  `.env` ni la base de datos remota salvo que el cambio lo requiera
  explícitamente (p. ej. una migración de esquema nueva).
