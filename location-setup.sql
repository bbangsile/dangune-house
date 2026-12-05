-- 📍 단구네집 프로필·전화·위치 기능 설정 SQL
-- Supabase > SQL Editor 에 그대로 붙여넣고 Run 을 눌러주세요.
-- (한 번만 실행하면 되고, 여러 번 실행해도 안전합니다.)

-- 1) 구성원 프로필에 전화번호 · 위치 공유 칸 추가
alter table family_members add column if not exists phone text;
alter table family_members add column if not exists share_location boolean default false;

-- 2) 마지막으로 공유한 위치 저장 테이블 (구성원 한 명당 한 줄)
create table if not exists family_locations (
  id text primary key,
  lat double precision,
  lng double precision,
  accuracy double precision,
  updated_at timestamptz not null default now()
);

-- 3) 기존 테이블과 같은 방식으로 접근 권한 부여
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table family_locations to anon, authenticated;

alter table family_locations enable row level security;
drop policy if exists "Allow all on family_locations" on family_locations;
create policy "Allow all on family_locations" on family_locations for all using (true) with check (true);

-- 참고: 지금 단구네집은 주소를 아는 사람이면 누구나 읽고 쓸 수 있는 방식입니다.
-- 위치는 두 사람에게 특히 민감한 정보라, 나중에는 4자리 PIN 입장 잠금이나
-- 로그인(Supabase Auth) 기반 접근 제한을 두는 것을 권합니다.
