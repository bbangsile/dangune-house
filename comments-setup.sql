-- 💬 단구네집 소식 댓글 기능 켜기
-- Supabase → SQL Editor 에 그대로 붙여넣고 Run 을 한 번만 눌러 주세요.
-- (schema.sql 전체를 다시 실행하면 구성원 이름이 'hyungoo'/'danjeong' 으로 되돌아가니,
--  댓글만 켤 때는 이 파일만 실행하시면 됩니다.)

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

alter table family_comments enable row level security;

grant select, insert, update, delete on table family_comments to anon, authenticated;

drop policy if exists "Allow all on family_comments" on family_comments;
create policy "Allow all on family_comments" on family_comments for all using (true) with check (true);
