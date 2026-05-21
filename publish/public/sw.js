const CACHE_NAME = 'ferreteria-pro-v2';

const getBasePath = () => {
    const scopeUrl = new URL(self.registration.scope);
    return scopeUrl.pathname.endsWith('/') ? scopeUrl.pathname.slice(0, -1) : scopeUrl.pathname;
};

const withBase = (path) => {
    const basePath = getBasePath();
    return `${basePath}${path}`;
};

const getAppShell = () => [
    withBase('/'),
    withBase('/index.html'),
    withBase('/manifest.webmanifest'),
    withBase('/app-icon.svg'),
    withBase('/app-icon-maskable.svg'),
    withBase('/offline.html')
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches
            .open(CACHE_NAME)
            .then((cache) => cache.addAll(getAppShell()))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches
            .keys()
            .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const { request } = event;

    if (request.method !== 'GET') {
        return;
    }

    const url = new URL(request.url);
    const basePath = getBasePath();
    const apiPrefix = `${basePath}/api/`;

    if (url.origin !== self.location.origin || url.pathname.startsWith(apiPrefix)) {
        return;
    }

    if (request.mode === 'navigate') {
        event.respondWith(
            fetch(request)
                .then((response) => {
                    const responseClone = response.clone();
                    caches.open(CACHE_NAME).then((cache) => cache.put(request, responseClone));
                    return response;
                })
                .catch(async () => {
                    const cachedResponse = await caches.match(request);
                    return cachedResponse || caches.match(withBase('/offline.html'));
                })
        );
        return;
    }

    event.respondWith(
        caches.match(request).then((cachedResponse) => {
            if (cachedResponse) {
                return cachedResponse;
            }

            return fetch(request).then((response) => {
                if (!response || response.status !== 200 || response.type !== 'basic') {
                    return response;
                }

                const responseClone = response.clone();
                caches.open(CACHE_NAME).then((cache) => cache.put(request, responseClone));
                return response;
            });
        })
    );
});
