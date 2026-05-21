# Publicacion En Hosting Windows Sin npm install

Este proyecto ya puede publicarse en un hosting Windows con `httpPlatformHandler` sin ejecutar `npm install` en el servidor.

## Que genera el publish

El script `build_publish.ps1` arma una carpeta `publish/` y un `deploy.zip` con:

- backend listo para ejecutar
- `node_modules` del backend ya incluidos
- frontend ya compilado en `public/`
- `web.config` para hosting Node en IIS con `httpPlatformHandler`
- carpetas `uploads/`, `comprobantes/` y `logs/`
- archivo `.env` si le indicas uno

## Antes de ejecutar

En tu maquina local deben existir:

- `frontend/node_modules`
- `backend/node_modules`

Si el hosting usa una base de datos distinta a tu entorno local, crea un archivo `backend/.env.publish` basado en [backend/.env.production.example](D:/Desarrollos/Ferreteria/backend/.env.production.example).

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

No hace falta subir `frontend/src`, ni `frontend/node_modules`, ni ejecutar `npm install`.
