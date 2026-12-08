# 🏡 단구네집 — 우리 가족 소통 웹앱 (PWA)

핸드폰 배경화면에 앱처럼 추가해서 가족끼리 실시간으로 상태를 알리고, 안부를 남기고, 장보기/부탁을 공유하는 웹앱입니다.

## 포함된 파일
- `index.html` : 단구네집 메인 화면
- `manifest.webmanifest`, `sw.js`, `icon-*.png`, `apple-touch-icon.png` : 홈 화면 추가(앱 아이콘·전체화면) 설정
- `config.js` : Supabase 연결 주소와 키를 넣는 파일
- `schema.sql` : Supabase 데이터베이스 테이블 생성용 SQL
- `location-setup.sql` : 프로필 전화번호·위치 공유·지도 위치 저장용 SQL (한 번 더 실행)
- `push-setup.sql` : 🔔 새 소식 알림(Web Push) 구독 저장용 SQL (한 번 더 실행)
- `comments-setup.sql` : 💬 소식 댓글 저장용 SQL (한 번 더 실행)
- `supabase/functions/dangune-push/index.ts` : 알림을 대신 보내 주는 Supabase Edge Function 코드

## 프로필·전화·위치 기능 켜기
`schema.sql` 을 실행한 뒤, `location-setup.sql` 도 Supabase **SQL Editor** 에 붙여넣고 **Run** 을 한 번 더 눌러 주세요.
그러면 각자 프로필에서 이름·전화번호·위치 공유를 저장할 수 있고, 📍 위치 탭에 지도가 나옵니다.
(위치 알림은 아이폰에서 앱이 켜져 있을 때만 동작합니다.)

## 💬 소식 댓글 켜기
소식 카드마다 `💬 댓글` 버튼이 있어 답글을 달 수 있습니다. 댓글을 실제로 저장하려면 Supabase → **SQL Editor** → `comments-setup.sql` 내용을 붙여넣고 **Run** 을 한 번만 누르면 됩니다.
(SQL을 실행하기 전에도 앱은 그대로 동작하고, 댓글 창에 안내 문구만 보입니다.)

## 🔔 새 소식 알림 켜기 (앱이 닫혀 있어도 옴)
한 사람이 소식·상태·장보기·일정을 올리면 상대 폰으로 알림이 갑니다. 준비는 세 단계입니다.

1. **구독 표 만들기** — Supabase → **SQL Editor** → `push-setup.sql` 붙여넣고 **Run**
2. **보내 줄 함수 배포** (한 번만)
   - Supabase → **Edge Functions** → **Deploy a new function** → **Via editor**
   - 이름: `dangune-push`
   - 기본 코드를 지우고 `supabase/functions/dangune-push/index.ts` 내용을 그대로 붙여넣기 → **Deploy**
   - 배포된 함수에서 **Enforce JWT verification** 을 **OFF** 로 바꾸기
3. **폰에서 켜기** — 앱 → 오른쪽 위 이름(설정) → **🔔 새 소식 알림** 켜기
   - 아이폰은 **홈 화면에 추가한 앱**에서만 켤 수 있습니다(iOS 16.4 이상).
   - 두 사람 폰에서 각각 켜야 두 사람 모두 알림을 받습니다.

> 알림을 보내는 방식: 글을 쓴 기기가 Supabase 함수에 알림을 요청하고, 함수가 각 폰으로 빈 푸시를 보냅니다.
> 받는 폰의 서비스워커(`sw.js`)가 Supabase에서 최신 내용을 읽어 알림 문구를 만듭니다.
> (브라우저에서 푸시 서버로 직접 쏘는 방식은 애플·구글이 CORS로 막아 두어 아이폰에서 동작하지 않습니다)

## 무료로 인터넷에 올리고 가족과 쓰는 방법 (약 5분)

### 1단계: 가족 공용 데이터베이스 만들기 (Supabase 무료 플랜)
1. https://supabase.com 에서 로그인 후 **New Project** 생성
2. 왼쪽 메뉴 **SQL Editor** 에 들어가서 `schema.sql` 내용을 그대로 붙여넣고 **Run** 클릭
3. **Project Settings → API** 에서 아래 두 값을 복사:
   - `Project URL`
   - `anon public` key
4. `config.js` 파일의 `SUPABASE_URL` 과 `SUPABASE_ANON_KEY` 에 붙여넣기

### 2단계: 무료 웹 호스팅에 올리기
- **GitHub Pages** (GitHub 연결 시 제가 바로 올려드릴 수 있어요) 또는
- **Netlify Drop** (https://app.netlify.com/drop 에 `dangune-house` 폴더를 통째로 드래그)

### 3단계: 핸드폰 배경화면에 앱처럼 추가하기
- **아이폰 (Safari)**: 주소 접속 → 아래 **공유(⎋)** 버튼 → **홈 화면에 추가**
- **안드로이드 (Chrome)**: 주소 접속 → 오른쪽 위 **⋮** 메뉴 → **홈 화면에 추가(앱 설치)**

배경화면에 `단구네집` 아이콘이 생기며, 누르면 주소창 없이 일반 앱처럼 열립니다!
