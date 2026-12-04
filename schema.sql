-- 단구네집 가족 소통 앱 데이터베이스 테이블 생성 SQL
-- Supabase > SQL Editor 에 그대로 붙여넣고 Run 을 눌러주세요.

create table if not exists family_members (
  id text primary key,
  name text not null,
  emoji text not null default '😊',
  status text not null default '',
  status_updated_at timestamptz default now()
);

create table if not exists family_messages (
  id text primary key,
  author_id text not null,
  author_name text not null,
  author_emoji text not null default '😊',
  tag text not null default '💬 안부',
  body text not null,
  likes jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists family_todos (
  id text primary key,
  text text not null,
  author_name text not null,
  done boolean not null default false,
  created_at timestamptz not null default now()
);

-- 기본 가족 구성원 (원하는 대로 수정 가능)
insert into family_members (id, name, emoji, status)
values
  ('hyeongu', '현구', '😊', '🏠 집에 있어요'),
  ('mom', '엄마', '👩', ''),
  ('dad', '아빠', '👨', '')
on conflict (id) do nothing;

-- 누구나 읽고 쓸 수 있도록 RLS 정책 설정 (가족 전용 비공개 URL 사용 시)
alter table family_members enable row level security;
alter table family_messages enable row level security;
alter table family_todos enable row level security;

create policy "Allow all on family_members" on family_members for all using (true) with check (true);
create policy "Allow all on family_messages" on family_messages for all using (true) with check (true);
create policy "Allow all on family_todos" on family_todos for all using (true) with check (true);
