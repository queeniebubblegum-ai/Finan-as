const CACHE_NAME = 'nexx-fin-cache-v1';

// Ficheiros locais essenciais da sua aplicação
const LOCAL_ASSETS = [
    './',
    './index.html',
    './styles.css',
    './app.js',
    './db.js',
    './components.js',
    './utils.js',
    './charts.js',
    './notifications.js',
    './manifest.json'
];

// Origens de CDNs externos que queremos guardar em cache
const CDN_ORIGINS = [
    'https://cdn.tailwindcss.com',
    'https://cdnjs.cloudflare.com',
    'https://fonts.googleapis.com',
    'https://fonts.gstatic.com',
    'https://cdn.jsdelivr.net'
];

// INSTALAÇÃO: Guarda os ficheiros locais imediatamente
self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            console.log('Cache aberto com sucesso');
            return cache.addAll(LOCAL_ASSETS);
        })
    );
    self.skipWaiting();
});

// ATIVAÇÃO: Limpa caches antigos se você mudar a versão (v2, v3...)
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((cacheName) => {
                    if (cacheName !== CACHE_NAME) {
                        return caches.delete(cacheName);
                    }
                })
            );
        })
    );
    self.clients.claim();
});

// INTERCEPTAÇÃO: Estratégia "Cache First, Network Fallback"
self.addEventListener('fetch', (event) => {
    const url = new URL(event.request.url);

    // Verifica se o pedido é para um ficheiro local ou para um dos CDNs autorizados
    const isLocal = LOCAL_ASSETS.some(asset => url.pathname.endsWith(asset.replace('./', '')));
    const isCDN = CDN_ORIGINS.some(origin => url.origin.startsWith(origin));

    if (isLocal || isCDN || url.origin === location.origin) {
        event.respondWith(
            caches.match(event.request).then((cachedResponse) => {
                // 1. Se encontrou no cache, devolve imediatamente (Offline)
                if (cachedResponse) {
                    return cachedResponse;
                }

                // 2. Se não encontrou, tenta buscar na internet
                return fetch(event.request).then((networkResponse) => {
                    // Ignora respostas com erro ou do tipo opaco inválidas
                    if (!networkResponse || (networkResponse.status !== 200 && networkResponse.type !== 'opaque')) {
                        return networkResponse;
                    }

                    // 3. Clona a resposta recebida da internet e guarda no cache para a próxima vez
                    const responseToCache = networkResponse.clone();
                    caches.open(CACHE_NAME).then((cache) => {
                        cache.put(event.request, responseToCache);
                    });

                    return networkResponse;
                }).catch(() => {
                    // Em caso de falha na rede e sem cache, você pode retornar uma página genérica de offline se desejar
                    console.warn('Falha ao buscar recurso offline:', event.request.url);
                });
            })
        );
    }
});