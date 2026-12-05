const CACHE_NAME = 'dangune-house-v13';

// config.js 를 그대로 읽어서 Supabase 주소/키를 앱과 똑같이 씁니다.
// (config.js 는 window 대신 self 에도 값을 넣어 두기 때문에 워커에서도 읽힙니다)
try {
  importScripts('./config.js');
} catch (err) {
  // config.js 를 못 읽어도 서비스워커는 살아 있어야 합니다. (알림 내용만 기본 문구로)
}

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
  // 한 파일만 실패해도 설치 전체가 실패하면, 캐시 없는 워커가 남아 하얀 화면이 될 수 있습니다.
  // 파일별로 따로 받아 두고, 실패한 파일은 다음 요청 때 네트워크로 채웁니다.
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.all(ASSETS.map((path) => cache.add(path).catch(() => null))))
      .catch(() => null)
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
const NETWORK_TIMEOUT_MS = 7000;

function networkTimeout(ms) {
  return new Promise((resolve) => setTimeout(() => resolve(null), ms));
}

// 네트워크가 느리거나 끊겨서 영원히 기다리면 앱이 하얀 화면으로 남습니다.
// 그래서 일정 시간 안에 답이 없으면 캐시로 대신 답합니다.
async function networkFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = () => cache.match(request, { ignoreSearch: true });
  try {
    const response = await Promise.race([
      fetch(request, { cache: 'no-cache' }),
      networkTimeout(NETWORK_TIMEOUT_MS)
    ]);
    if (!response) {
      const fromCache = await cached();
      if (fromCache) return fromCache;
      throw new Error('network timeout');
    }
    if (response && response.ok && response.type !== 'opaque') {
      // 새로고침 버튼이 붙이는 ?v=... 주소는 캐시에 쌓지 않습니다. (같은 파일이 계속 늘어남)
      if (!new URL(request.url).search) cache.put(request, response.clone()).catch(() => {});
    }
    return response;
  } catch (err) {
    const fromCache = await cached();
    if (fromCache) return fromCache;
    if (request.mode === 'navigate') {
      const shell = (await cache.match('./index.html', { ignoreSearch: true })) ||
        (await cache.match('./', { ignoreSearch: true }));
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

/* ================== 🔔 새 소식 알림 (Web Push) ==================
   보내는 쪽은 페이로드를 비워서 보냅니다(빈 푸시).
   애플·구글 모두 빈 푸시를 허용하고, 받는 쪽에서 Supabase 에서 최신 내용을
   읽어 알림 문구를 만듭니다. 네트워크가 느리면 기본 문구로 바로 띄웁니다.
   (사파리는 알림을 늦게 띄우면 푸시 권한을 회수하므로 시간 제한을 둡니다) */

const NOTIFY_LOOKBACK_MS = 15 * 60 * 1000;
const NOTIFY_FETCH_TIMEOUT_MS = 5000;

function sbConfig() {
  const cfg = self.DANGUNE_CONFIG || {};
  return {
    base: String(cfg.SUPABASE_URL || '').replace(/\/$/, ''),
    key: String(cfg.SUPABASE_ANON_KEY || '')
  };
}

function sbHeaders(key) {
  const headers = { apikey: key };
  if (!key.startsWith('sb_')) headers.Authorization = 'Bearer ' + key;
  return headers;
}

function clipText(value, max) {
  const text = String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
  if (text.length <= max) return text;
  return text.slice(0, Math.max(1, max - 1)) + '…';
}

function timeOf(value) {
  const t = new Date(value || 0).getTime();
  return isNaN(t) ? 0 : t;
}

function shortDate(dateKey, timeText) {
  const parts = String(dateKey || '').split('-');
  const md = parts.length >= 3 ? Number(parts[1]) + '/' + Number(parts[2]) : '';
  const hm = String(timeText || '').trim();
  if (md && hm) return md + ' ' + hm;
  if (md) return md + ' 종일';
  return hm;
}

// 조회 결과만 받아서 알림 문구를 만드는 순수 함수.
// 가장 최근에 올라온 것 하나를 골라 문구로 만들고, 최근 15분 안의 것이 없으면 null.
function buildPushSummary(data, nowMs) {
  const now = typeof nowMs === 'number' ? nowMs : Date.now();
  const messages = (data && data.messages) || [];
  const todos = (data && data.todos) || [];
  const events = (data && data.events) || [];
  const members = (data && data.members) || [];

  const candidates = [];

  messages.forEach((m) => {
    candidates.push({
      at: timeOf(m.created_at),
      title: ((m.author_emoji || '😊') + ' ' + (m.author_name || '가족')).trim(),
      body: clipText(m.body, 90)
    });
  });

  todos.forEach((t) => {
    if (t.done) return;
    candidates.push({
      at: timeOf(t.created_at),
      title: '🛒 장보기 · 부탁',
      body: clipText(t.text, 90) + (t.author_name ? ' (' + t.author_name + ')' : '')
    });
  });

  events.forEach((ev) => {
    candidates.push({
      at: timeOf(ev.created_at),
      title: '📅 새 일정',
      body: clipText(ev.title, 50) + ' · ' + shortDate(ev.event_date, ev.event_time)
    });
  });

  members.forEach((mem) => {
    if (!mem.status) return;
    candidates.push({
      at: timeOf(mem.status_updated_at),
      title: ((mem.emoji || '😊') + ' ' + (mem.name || '가족') + '님 상태').trim(),
      body: clipText(mem.status, 60)
    });
  });

  const newest = candidates
    .filter((c) => c.at > 0 && c.body)
    .sort((a, b) => b.at - a.at)[0];

  if (!newest) return null;
  if (now - newest.at > NOTIFY_LOOKBACK_MS) return null;
  if (now - newest.at < -2 * 60 * 1000) return null; // 시계가 어긋난 미래 값은 무시
  return { title: newest.title, body: newest.body };
}

async function fetchPushSummary() {
  const { base, key } = sbConfig();
  if (!base || !key) return null;
  const headers = sbHeaders(key);
  const get = (path) =>
    fetch(base + '/rest/v1/' + path, { headers, cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .catch(() => null);

  const [messages, todos, events, members] = await Promise.all([
    get('family_messages?select=author_name,author_emoji,body,tag,created_at&order=created_at.desc&limit=1'),
    get('family_todos?select=text,author_name,done,created_at&order=created_at.desc&limit=2'),
    get('family_events?select=title,event_date,event_time,author_name,created_at&order=created_at.desc&limit=1'),
    get('family_members?select=name,emoji,status,status_updated_at')
  ]);

  return buildPushSummary({ messages, todos, events, members }, Date.now());
}

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((resolve) => setTimeout(() => resolve(null), ms))
  ]);
}

// 사파리는 push 이벤트마다 반드시 눈에 보이는 알림을 띄워야 합니다.
// (안 띄우면 푸시 권한을 회수함) 그래서 실패해도 기본 문구로 한 번은 띄웁니다.
async function showPushNotification() {
  let title = '단구네집';
  let body = '단구네집에 새 소식이 있어요';

  try {
    const summary = await withTimeout(fetchPushSummary(), NOTIFY_FETCH_TIMEOUT_MS);
    if (summary && summary.title && summary.body) {
      title = summary.title;
      body = summary.body;
    }
  } catch (err) {
    // 조회 실패 → 기본 문구
  }

  const options = {
    body,
    icon: './icon-192.png',
    badge: './icon-192.png',
    tag: 'family',
    lang: 'ko',
    data: { url: './' }
  };

  try {
    await self.registration.showNotification(title, options);
  } catch (err) {
    try {
      await self.registration.showNotification('단구네집', {
        body: '새 소식이 있어요',
        icon: './icon-192.png',
        tag: 'family'
      });
    } catch (_) {}
  }
}

self.addEventListener('push', (event) => {
  event.waitUntil(showPushNotification());
});
