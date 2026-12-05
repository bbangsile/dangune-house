const CACHE_NAME = 'dangune-house-v9';
const ASSETS = [
  './',
  './index.html',
  './config.js',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// GitHub Pages 는 Cache-Control: max-age=600 을 내려주기 때문에
// 그냥 fetch(request) 하면 iOS PWA 에서 최대 10분 동안 예전 index.html 이 그대로 나옵니다.
// 같은 출처(앱 셸) 요청은 cache: 'no-cache' 로 서버에 매번 새로 물어보고,
// 성공한 응답으로 캐시를 갱신한 뒤, 오프라인일 때만 캐시로 대신 답합니다.
async function networkFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const response = await fetch(request, { cache: 'no-cache' });
    if (response && response.ok && response.type !== 'opaque') {
      cache.put(request, response.clone()).catch(() => {});
    }
    return response;
  } catch (err) {
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) return cached;
    if (request.mode === 'navigate') {
      const shell = (await cache.match('./index.html')) || (await cache.match('./'));
      if (shell) return shell;
    }
    throw err;
  }
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);

  // Never touch Supabase API calls
  if (url.hostname.includes('supabase.co')) {
    return;
  }
  if (request.method !== 'GET') {
    return;
  }

  if (url.origin === self.location.origin) {
    event.respondWith(networkFirst(request));
    return;
  }

  // 그 밖의 외부 리소스: 네트워크 우선, 실패하면 캐시
  event.respondWith(
    fetch(request).catch(() => caches.match(request))
  );
});

// index.html 의 새로고침 버튼이 보내는 메시지 (대기 중인 워커 즉시 활성화)
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// 🔔 '근처에 있어요' 기기 알림을 누르면 앱을 엽니다.
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if ('focus' in client) return client.focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow('./');
      return null;
    })
  );
});
