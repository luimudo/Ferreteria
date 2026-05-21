export function registerServiceWorker() {
    if (!('serviceWorker' in navigator) || !import.meta.env.PROD) {
        return;
    }

    window.addEventListener('load', () => {
        navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch((error) => {
            console.error('No se pudo registrar el service worker:', error);
        });
    });
}
