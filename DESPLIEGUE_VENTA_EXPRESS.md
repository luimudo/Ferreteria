# Despliegue de Venta Express en Windows Hosting

Esta guía publica frontend y backend como **un solo sitio** en IIS para un hosting Windows que usa `httpPlatformHandler`. El servidor no requiere ejecutar `npm install`.

## Arquitectura

```text
Navegador → IIS + httpPlatformHandler → Node.js / Express → MySQL remoto
                                  └──── frontend compilado en public/
```

Express sirve la API (`/api/*`), los archivos del frontend (`public/`) y las rutas de la aplicación React.

## Requisitos del hosting

- Hosting Windows con IIS.
- Módulo **httpPlatformHandler** habilitado.
- Node.js habilitado para el sitio.
- Acceso a MySQL remoto por el puerto 3306.
- Permisos de lectura y ejecución sobre la carpeta del sitio.
- Permisos de escritura para el proceso IIS sobre la carpeta del sitio, `uploads/`, `comprobantes/` y `logs/`.

## Preparar la publicación localmente

En desarrollo deben existir las dependencias ya instaladas en:

```text
frontend/node_modules/
backend/node_modules/
```

Desde la raíz del proyecto ejecutar:

```powershell
powershell -ExecutionPolicy Bypass -File .\build_publish.ps1 -SkipArchive
```

El script compila el frontend y crea `publish/`. Se ensambla primero en una carpeta temporal y solo reemplaza `publish/` cuando valida que el paquete esté completo.

## Contenido obligatorio de `publish/`

Antes de comprimir, confirmar que están presentes como mínimo:

```text
publish/
├── app.js
├── server.js
├── web.config
├── .env
├── node_modules/express/package.json
├── models/index.js
├── controllers/
├── middleware/
├── config/
├── routes/
├── utils/
└── public/index.html
```

La dependencia `express` y las carpetas de código son obligatorias. No se debe publicar un paquete incompleto.

## Archivo `.env`

El `.env` de publicación debe contener las credenciales de la base MySQL remota.

No definas `PORT=4000` en el `.env` de producción. `httpPlatformHandler` inyecta `process.env.PORT` automáticamente y `app.js` escucha ese valor.

## Configuración Node.js del hosting

Usar estos valores en el panel del proveedor:

```text
Application root: carpeta física donde se sube el sitio
Startup file: server.js
```

El archivo `server.js` carga internamente `app.js`. No se debe configurar `app.js` como startup file en este hosting.

## Subida correcta

Sube o descomprime el **contenido interno** de `publish/` directamente en la raíz de la aplicación. Para el caso actual, la ruta esperada es:

```text
h:\root\home\powergymsystem-001\www\ventas\
```

Al terminar, debe existir:

```text
...\www\ventas\app.js
...\www\ventas\server.js
...\www\ventas\web.config
...\www\ventas\node_modules\express\package.json
...\www\ventas\models\index.js
...\www\ventas\public\index.html
```

No debe quedar una carpeta adicional `publish` dentro de `www/ventas`.

Después de subir, reinicia la aplicación Node.js desde el panel.

## Validación posterior a la subida

1. Comprobar que el dominio temporal o dominio propio resuelva en DNS.
2. Abrir `/health`. La respuesta esperada es:

```json
{"ok":true}
```

3. Abrir la raíz del dominio y verificar que aparezca la pantalla de inicio de sesión.
4. Revisar el archivo `log.txt_*.log` que `httpPlatformHandler` genera en la raíz del sitio si la aplicación no inicia.

## Diagnóstico rápido

| Mensaje en log | Causa | Acción |
| --- | --- | --- |
| `Cannot find module 'express'` | Falta o no se extrajo `node_modules`. | Subir `node_modules` completo. |
| `Cannot find module './models'` | Faltan carpetas de código del backend. | Subir `models`, `controllers`, `middleware` y `config`. |
| No aparece `log.txt_*.log` | IIS no está iniciando la aplicación, la raíz física es incorrecta o el dominio no llega al sitio. | Revisar Application root, Startup file, DNS y httpPlatformHandler. |
| `DNS_PROBE_FINISHED_NXDOMAIN` | El dominio temporal o propio no existe en DNS. | Activar/corregir el dominio en el panel del hosting. |

## Reglas importantes

- No ejecutar `npm install` en el hosting.
- No usar paquetes ZIP antiguos o incompletos.
- No mezclar `iisnode` y `httpPlatformHandler` en `web.config`.
- Mantener `server.js` como archivo de inicio.
- No exponer el archivo `.env` públicamente.
- Conservar permisos de escritura para PDFs, adjuntos y logs.
