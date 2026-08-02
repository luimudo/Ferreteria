# Publicacion En Hosting Windows Sin npm install

Este proyecto ya puede publicarse como un unico sitio Node.js en IIS con `httpPlatformHandler`, sin ejecutar `npm install` en el servidor.

## Que genera el publish

El script `build_publish.ps1` arma una carpeta `publish/` y un `deploy.zip` con:

- backend listo para ejecutar
- `node_modules` del backend ya incluidos
- frontend ya compilado en `public/`
- `server.js` como punto de inicio para IIS + `httpPlatformHandler`
- `web.config` para servir assets y enrutar API/SPA al mismo proceso Node
- carpetas `uploads/`, `comprobantes/` y `logs/`
- archivo `.env` si le indicas uno

## Antes de ejecutar

En tu maquina local deben existir:

- `frontend/node_modules`
- `backend/node_modules`

La publicacion actual usa `backend/.env`, ya configurado para la base de datos remota. Si necesitas otro entorno, crea `backend/.env.publish` a partir de `backend/.env.production.example`.

## Comando

Desde la raiz del repo:

```powershell
powershell -ExecutionPolicy Bypass -File .\build_publish.ps1
```

Si quieres forzar otro archivo de entorno:

```powershell
powershell -ExecutionPolicy Bypass -File .\build_publish.ps1 -EnvFile .\backend\.env.publish
```

## Resultado

El script deja:

- carpeta lista para subir: `publish/`
- archivo comprimido listo para FTP: `deploy.zip`

## En el hosting

Sube el contenido de `publish/` o descomprime `deploy.zip` en la raiz del sitio.

El sitio debe tener soporte para:

- Node.js en Windows
- `httpPlatformHandler`
- URL Rewrite

No definas `PORT` en el archivo `.env` de produccion: `httpPlatformHandler`
lo inyecta automaticamente y la aplicacion escucha ese valor.

En el panel de Node.js configura el archivo de inicio como `server.js` y la
raiz de la aplicacion como la carpeta donde se subio el contenido de `publish`.

No hace falta subir `frontend/src`, ni `frontend/node_modules`, ni ejecutar `npm install`.

El proceso de IIS debe tener permiso de escritura (Modificar) sobre las carpetas `uploads`, `comprobantes` y `logs`, para adjuntos, PDFs y registros de la aplicacion.
