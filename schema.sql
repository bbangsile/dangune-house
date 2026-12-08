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
  tag text not null default '💬 한마디',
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

-- 📅 공유 캘린더 일정 (hyungoo & danjeong)
create table if not exists family_events (
  id text primary key,
  event_date text not null,              -- 'YYYY-MM-DD'
  event_time text not null default '',   -- '19:00' 또는 빈 값
  title text not null,
  who text not null default '같이',      -- '같이' | 'hyungoo' | 'danjeong'
  author_name text not null,
  created_at timestamptz not null default now()
);

-- 💬 소식 댓글 (family_messages 카드에 달리는 답글)
-- family_messages.id 는 text 형식('1796636099120_r00y')이라 message_id 도 text 여야
-- 외래키(참조)가 만들어집니다. (uuid 로 두면 SQL 실행 시 형식 오류가 납니다)
create table if not exists family_comments (
  id uuid primary key default gen_random_uuid(),
  message_id text not null references family_messages(id) on delete cascade,
  author_id text not null,
  author_name text not null,
  content text not null,
  created_at timestamptz not null default now()
);

create index if not exists family_comments_message_id_created_at_idx
  on family_comments (message_id, created_at);

-- 기본 가족 구성원 (hyungoo & danjeong)
delete from family_members where id in ('hyeongu', 'wife', 'mom', 'dad');

insert into family_members (id, name, emoji, status)
values
  ('hyungoo', 'hyungoo', '😊', '🏠 집에 있어요'),
  ('danjeong', 'danjeong', '💕', '')
on conflict (id) do update set name = excluded.name, emoji = excluded.emoji;

-- 누구나 읽고 쓸 수 있도록 RLS 정책 설정 (가족 전용 비공개 URL 사용 시)
alter table family_members enable row level security;
alter table family_messages enable row level security;
alter table family_todos enable row level security;
alter table family_events enable row level security;
alter table family_comments enable row level security;

drop policy if exists "Allow all on family_members" on family_members;
drop policy if exists "Allow all on family_messages" on family_messages;
drop policy if exists "Allow all on family_todos" on family_todos;
drop policy if exists "Allow all on family_events" on family_events;
drop policy if exists "Allow all on family_comments" on family_comments;

-- anon / authenticated 역할에 테이블 접근 권한 부여
-- (RLS 정책만 있고 GRANT가 없으면 REST API가 401 permission denied 를 돌려줍니다)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table family_members to anon, authenticated;
grant select, insert, update, delete on table family_messages to anon, authenticated;
grant select, insert, update, delete on table family_todos to anon, authenticated;
grant select, insert, update, delete on table family_events to anon, authenticated;
grant select, insert, update, delete on table family_comments to anon, authenticated;

create policy "Allow all on family_members" on family_members for all using (true) with check (true);
create policy "Allow all on family_messages" on family_messages for all using (true) with check (true);
create policy "Allow all on family_todos" on family_todos for all using (true) with check (true);
create policy "Allow all on family_events" on family_events for all using (true) with check (true);
create policy "Allow all on family_comments" on family_comments for all using (true) with check (true);
