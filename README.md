# Guía de Inicio del Sistema ERP Ferretería

Este documento detalla los pasos para levantar el proyecto localmente.

## Requisitos Previos
1.  **MySQL Server**: Debe estar instalado y corriendo.
    *   Base de datos: `db_ferreteria`
    *   Verifique las credenciales en `backend/config/database.js` o `.env`.
2.  **Node.js**: Debe estar instalado (versión 16+ recomendada).

## Paso 1: Levantar el Backend (Servidor API)
El backend maneja la lógica de negocio, la base de datos y la generación de archivos PDF.

1.  Abrir una terminal en la carpeta `backend`.
2.  Instalar dependencias (solo la primera vez):
    ```bash
    npm install
    ```
3.  Iniciar el servidor en modo desarrollo:
    ```bash
    npm run dev
    ```
4.  El servidor iniciará en: `http://localhost:4000`

## Paso 2: Levantar el Frontend (Interfaz Web)
La interfaz de usuario construida con React y Vite.

1.  Abrir **otra** terminal en la carpeta `frontend`.
2.  Instalar dependencias (solo la primera vez):
    ```bash
    npm install
    ```
3.  Iniciar el servidor de desarrollo:
    ```bash
    npm run dev
    ```
4.  Abrir el navegador en el link que aparece (usualmente `http://localhost:5173`).

## Solución de Problemas Comunes
*   **Error de conexión a BD**: Verifique que MySQL esté corriendo y que usuario/clave coincidan en el backend.
*   **Puerto ocupado**: Si el puerto 4000 o 5173 están ocupados, modifique el puerto en `app.js` (backend) o `vite.config.js` (frontend) respectivamente.
