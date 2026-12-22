-- =====================================================================
-- HITOTOKI PHASE 3:クイズの問題に識別子(slug)を追加
-- 初期データ(supabase/seeds/05_quiz.sql)を何度実行しても重複しないよう、slug で upsert できるようにする。
-- 管理画面などから作る問題では未設定(null)でもよい。
-- =====================================================================

alter table public.quiz_questions
  add column slug text unique check (slug ~ '^[a-z0-9-]+$');

comment on column public.quiz_questions.slug is '初期データの識別子(upsert 用)。null 可';
