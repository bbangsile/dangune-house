// Supabase 연결 설정 (가족이 함께 실시간으로 쓰려면 아래 두 값을 채워주세요)
// 비워두면 현재 기기에서만 저장되는 체험 모드로 동작합니다.
//
// 이 파일은 화면(index.html)과 서비스워커(sw.js)가 함께 읽습니다.
// 그래서 window 대신 self 에도 같은 값을 넣어 둡니다.
(function (g) {
  g.DANGUNE_CONFIG = {
    SUPABASE_URL: "https://vjwdztacrbseppvrsgvw.supabase.co",
    SUPABASE_ANON_KEY: "sb_publishable_Vf6i8wWrlJo0vxWM8SSAYw_glG6cx98",

    // 🔔 새 소식 알림(Web Push) VAPID 공개키 (개인키는 index.html 안에 있습니다)
    // 공개키는 원래 공개되는 값입니다. 바꾸면 두 사람 폰에서 알림을 다시 켜야 해요.
    VAPID_PUBLIC_KEY: "BAzLJAaqs8j1UFX4Bo03xvBdMw4DVOlURokBcJperUbZ8lsWC1l1TOzoz_sy0NmpYeirKFk9AgfA-irE364musA"
  };
})(typeof self !== "undefined" ? self : this);
