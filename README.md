# 🏡 단구네집 — 우리 가족 소통 웹앱 (PWA)

핸드폰 배경화면에 앱처럼 추가해서 가족끼리 실시간으로 상태를 알리고, 안부를 남기고, 장보기/부탁을 공유하는 웹앱입니다.

## 포함된 파일
- `index.html` : 단구네집 메인 화면
- `manifest.webmanifest`, `sw.js`, `icon-*.png`, `apple-touch-icon.png` : 홈 화면 추가(앱 아이콘·전체화면) 설정
- `config.js` : Supabase 연결 주소와 키를 넣는 파일
- `schema.sql` : Supabase 데이터베이스 테이블 생성용 SQL
- `location-setup.sql` : 프로필 전화번호·위치 공유·지도 위치 저장용 SQL (한 번 더 실행)

## 프로필·전화·위치 기능 켜기
`schema.sql` 을 실행한 뒤, `location-setup.sql` 도 Supabase **SQL Editor** 에 붙여넣고 **Run** 을 한 번 더 눌러 주세요.
그러면 각자 프로필에서 이름·전화번호·위치 공유를 저장할 수 있고, 📍 위치 탭에 지도가 나옵니다.
(위치 알림은 아이폰에서 앱이 켜져 있을 때만 동작합니다.)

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
