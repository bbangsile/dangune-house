-- 🔔 단구네집 — 새 소식 알림(Web Push) 구독 저장용 SQL
-- Supabase 대시보드 → SQL Editor 에 붙여넣고 Run 한 번 누르면 끝입니다.
-- (schema.sql, location-setup.sql 을 이미 실행한 프로젝트에 이어서 실행하세요)

create table if not exists push_subscriptions (
  id bigserial primary key,
  member_id text not null,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table push_subscriptions to anon, authenticated;
grant usage, select on sequence push_subscriptions_id_seq to anon, authenticated;

alter table push_subscriptions enable row level security;

drop policy if exists "Allow all on push_subscriptions" on push_subscriptions;
create policy "Allow all on push_subscriptions" on push_subscriptions
  for all using (true) with check (true);

-- 구독 찾을 때 쓰는 인덱스 (member_id 로 '내 것 빼고' 조회)
create index if not exists push_subscriptions_member_idx on push_subscriptions (member_id);
