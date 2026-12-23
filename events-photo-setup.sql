-- 📸 단구네집 일정 사진 첨부 기능 켜기
-- Supabase → SQL Editor 에 그대로 붙여넣고 Run 을 한 번만 눌러 주세요.
-- (일정 등록 폼에서 고른 사진은 긴 변 1080px JPEG 로 줄여 family_events.photo_url 에 저장됩니다.
--  이 컬럼만 추가하는 SQL 이라 기존 일정 데이터는 그대로 남습니다.)

alter table family_events add column if not exists photo_url text;
