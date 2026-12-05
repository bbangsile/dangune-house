// 단구네집 — 새 소식 Web Push 발송 함수 (Supabase Edge Function)
//
// 배포 이름: dangune-push
// 호출 주소: https://<project>.supabase.co/functions/v1/dangune-push
// 호출 본문: { "from": "hyungoo" }   ← 글/상태/장보기/일정을 올린 사람의 member_id
//
// 하는 일: push_subscriptions 에서 '보낸 사람이 아닌' 구독을 모두 읽어
//          빈 푸시(페이로드 없음)를 보냅니다. 알림 문구는 받는 폰의 서비스워커(sw.js)가
//          Supabase 에서 최신 내용을 읽어 만듭니다.
//
// 배포 방법(대시보드, CLI 없이):
//   1. Supabase → Edge Functions → Deploy a new function → Via editor
//   2. 함수 이름: dangune-push
//   3. 기본 코드 지우고 이 파일 전체를 붙여넣기
//   4. Deploy → 배포된 함수 상세에서 "Enforce JWT verification" 을 OFF
//   (Supabase URL / 서비스 키는 함수 환경에 자동으로 들어 있어 따로 넣을 필요 없습니다)
//
// ⚠️ VAPID 개인키는 이 함수 안(과 공개 사이트 index.html)에 있습니다. 두 사람만 쓰는
//    가족 앱이라 감수한 구성입니다. 이 키로 할 수 있는 일은 이 앱 도메인으로 알림을
//    보내는 것뿐이고, 가족 데이터 접근과는 무관합니다.

const SUPABASE_URL = (Deno.env.get('SUPABASE_URL') || 'https://vjwdztacrbseppvrsgvw.supabase.co').replace(/\/$/, '');
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || Deno.env.get('SUPABASE_ANON_KEY') || '';

const VAPID_PUBLIC_KEY = 'BAzLJAaqs8j1UFX4Bo03xvBdMw4DVOlURokBcJperUbZ8lsWC1l1TOzoz_sy0NmpYeirKFk9AgfA-irE364musA';
const VAPID_SUBJECT = 'mailto:bbangsile@users.noreply.github.com';
const VAPID_PRIVATE_JWK = {
  kty: 'EC',
  crv: 'P-256',
  x: 'DMskBqqzyPVQVfgGjTfG8F0zDgNU6VRGiQFwml6tRtk',
  y: '8lsWC1l1TOzoz_sy0NmpYeirKFk9AgfA-irE364musA',
  d: 'R68Zr-npzNKovZtk_yLjIUL6ua_XIxVk07M2-LnMq4Q',
  key_ops: ['sign'],
  ext: true,
};

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const encoder = new TextEncoder();

function b64url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64urlText(text: string): string {
  return b64url(encoder.encode(text));
}

let signerPromise: Promise<CryptoKey> | null = null;
function getSigner(): Promise<CryptoKey> {
  if (!signerPromise) {
    signerPromise = crypto.subtle.importKey(
      'jwk',
      VAPID_PRIVATE_JWK as JsonWebKey,
      { name: 'ECDSA', namedCurve: 'P-256' },
      false,
      ['sign'],
    );
  }
  return signerPromise;
}

const jwtCache = new Map<string, { jwt: string; madeAt: number }>();

// VAPID 인증 JWT(ES256). 서명은 JOSE 형식(raw r||s 64바이트).
async function vapidJwt(audience: string): Promise<string> {
  const cached = jwtCache.get(audience);
  if (cached && Date.now() - cached.madeAt < 60 * 60 * 1000) return cached.jwt;

  const header = b64urlText(JSON.stringify({ typ: 'JWT', alg: 'ES256' }));
  const payload = b64urlText(JSON.stringify({
    aud: audience,
    exp: Math.floor(Date.now() / 1000) + 12 * 60 * 60,
    sub: VAPID_SUBJECT,
  }));
  const signingInput = `${header}.${payload}`;
  const key = await getSigner();
  const signature = await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' },
    key,
    encoder.encode(signingInput),
  );
  const jwt = `${signingInput}.${b64url(new Uint8Array(signature))}`;
  jwtCache.set(audience, { jwt, madeAt: Date.now() });
  return jwt;
}

function sbHeaders(): Record<string, string> {
  const headers: Record<string, string> = { apikey: SERVICE_KEY, 'Content-Type': 'application/json' };
  if (!SERVICE_KEY.startsWith('sb_')) headers.Authorization = `Bearer ${SERVICE_KEY}`;
  return headers;
}

type SubscriptionRow = {
  endpoint: string;
  member_id: string;
};

async function loadSubscriptions(fromMember: string): Promise<SubscriptionRow[]> {
  const url = `${SUPABASE_URL}/rest/v1/push_subscriptions?select=endpoint,member_id&member_id=neq.${encodeURIComponent(fromMember)}`;
  const res = await fetch(url, { headers: sbHeaders() });
  if (!res.ok) {
    console.error('push_subscriptions 조회 실패', res.status, await res.text());
    return [];
  }
  return (await res.json()) as SubscriptionRow[];
}

async function deleteSubscription(endpoint: string): Promise<void> {
  const url = `${SUPABASE_URL}/rest/v1/push_subscriptions?endpoint=eq.${encodeURIComponent(endpoint)}`;
  await fetch(url, { method: 'DELETE', headers: sbHeaders() }).catch(() => {});
}

async function sendPush(endpoint: string): Promise<number> {
  const audience = new URL(endpoint).origin;
  const jwt = await vapidJwt(audience);
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `vapid t=${jwt}, k=${VAPID_PUBLIC_KEY}`,
      TTL: '86400',
      Urgency: 'high',
    },
    signal: AbortSignal.timeout(10000),
  });
  return res.status;
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }
  if (req.method !== 'POST') {
    return json({ ok: false, error: 'method not allowed' }, 405);
  }

  let body: { from?: unknown } = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }
  const from = typeof body.from === 'string' ? body.from.trim() : '';
  if (!from) return json({ ok: false, error: 'from 이 필요합니다' }, 400);
  if (!SERVICE_KEY) return json({ ok: false, error: 'Supabase 키가 없습니다' }, 500);

  const subscriptions = await loadSubscriptions(from);
  if (!subscriptions.length) return json({ ok: true, sent: 0, removed: 0, failed: 0 });

  let sent = 0;
  let removed = 0;
  let failed = 0;

  await Promise.all(subscriptions.map(async (row) => {
    try {
      const status = await sendPush(row.endpoint);
      if (status >= 200 && status < 300) {
        sent += 1;
      } else if (status === 404 || status === 410) {
        removed += 1;
        await deleteSubscription(row.endpoint);
      } else {
        failed += 1;
        console.warn('푸시 발송 실패', status, row.endpoint.slice(0, 60));
      }
    } catch (err) {
      failed += 1;
      console.warn('푸시 발송 예외', String(err), row.endpoint.slice(0, 60));
    }
  }));

  return json({ ok: true, sent, removed, failed });
});
