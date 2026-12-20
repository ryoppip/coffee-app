-- =====================================================================
-- HITOTOKI 初期スキーマ
--
-- 全フェーズで使うテーブルをここで一括定義する(画面ごとの場当たり的な
-- テーブル追加を避けるため)。初期データは supabase/seed.sql に置く。
--
-- 構成
--   1. 共通関数
--   2. プロフィール・権限
--   3. 学習コンテンツ(図鑑・コース)と学習記録
--   4. クイズ
--   5. カフェ・ロースター
--   6. 個人記録(テイスティング・抽出・焙煎)
--   7. ストレージ(写真)
-- =====================================================================

create extension if not exists pg_trgm with schema extensions;

-- =====================================================================
-- 1. 共通関数
-- =====================================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- =====================================================================
-- 2. プロフィール・権限
-- =====================================================================

create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 40),
  bio          text not null default '' check (char_length(bio) <= 400),
  avatar_path  text,
  -- 'admin' はコンテンツ(記事・コース・クイズ・店舗)の編集権限を持つ
  role         text not null default 'user' check (role in ('user', 'admin')),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- RLS ポリシー内で使う管理者判定。profiles の RLS を再帰的に評価しないよう security definer。
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

-- サインアップ時にプロフィールを自動作成する
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(left(new.raw_user_meta_data ->> 'display_name', 40), '')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;

create policy "profiles: 本人と管理者は閲覧可"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id or (select public.is_admin()));

create policy "profiles: 本人のみ更新可"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- role を本人が書き換えられないよう、更新できる列を限定する
revoke insert, update, delete on public.profiles from anon, authenticated;
grant update (display_name, bio, avatar_path) on public.profiles to authenticated;

-- =====================================================================
-- 3. 学習コンテンツと学習記録
-- =====================================================================

-- 図鑑カテゴリ(基礎知識・豆の種類・品種・産地・精製・焙煎・抽出・器具・成分・歴史・用語)
create table public.coffee_categories (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name        text not null,
  description text not null default '',
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- 図鑑記事。本文は Markdown(表・画像・注記ブロックを含められる)。
create table public.coffee_articles (
  id               uuid primary key default gen_random_uuid(),
  category_id      uuid not null references public.coffee_categories (id) on delete restrict,
  slug             text not null unique check (slug ~ '^[a-z0-9-]+$'),
  title            text not null,
  summary          text not null default '',
  body             text not null default '',
  -- 1:入門 2:基礎 3:中級 4:上級 5:専門(学習コースと同じ尺度)
  level            smallint not null default 1 check (level between 1 and 5),
  reading_minutes  smallint not null default 3 check (reading_minutes > 0),
  tags             text[] not null default '{}',
  cover_image_url  text,
  cover_image_alt  text,
  -- 記事の典拠(書籍・団体・論文など)。正確性を担保するため明記する。
  sources          text[] not null default '{}',
  status           text not null default 'draft' check (status in ('draft', 'published')),
  published_at     timestamptz,
  -- キーワード検索用(トライグラム索引を張る)
  search_text      text generated always as (title || ' ' || summary || ' ' || body) stored,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index coffee_articles_category_idx on public.coffee_articles (category_id, status, level);
create index coffee_articles_tags_idx on public.coffee_articles using gin (tags);
create index coffee_articles_search_idx on public.coffee_articles
  using gin (search_text extensions.gin_trgm_ops);

-- 編集者が選ぶ関連記事(未設定時はアプリ側で同カテゴリ・同タグから補完する)
create table public.coffee_article_relations (
  article_id         uuid not null references public.coffee_articles (id) on delete cascade,
  related_article_id uuid not null references public.coffee_articles (id) on delete cascade,
  sort_order         integer not null default 0,
  created_at         timestamptz not null default now(),
  primary key (article_id, related_article_id),
  check (article_id <> related_article_id)
);

create index coffee_article_relations_related_idx
  on public.coffee_article_relations (related_article_id);

-- 学習コース
create table public.coffee_courses (
  id                uuid primary key default gen_random_uuid(),
  slug              text not null unique check (slug ~ '^[a-z0-9-]+$'),
  title             text not null,
  description       text not null default '',
  -- 歴史・豆の基礎・産地と品種・精製・焙煎理論・抽出理論・味の構成・テイスティング・焙煎技術・品質管理
  theme             text not null,
  level             smallint not null check (level between 1 and 5),
  -- 推奨学習順序(小さいほど先)
  recommended_order integer not null default 0,
  cover_image_url   text,
  status            text not null default 'draft' check (status in ('draft', 'published')),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index coffee_courses_order_idx on public.coffee_courses (status, level, recommended_order);

-- レッスン
create table public.coffee_lessons (
  id                uuid primary key default gen_random_uuid(),
  course_id         uuid not null references public.coffee_courses (id) on delete cascade,
  slug              text not null check (slug ~ '^[a-z0-9-]+$'),
  title             text not null,
  summary           text not null default '',
  body              text not null default '',
  sort_order        integer not null,
  estimated_minutes smallint not null default 5 check (estimated_minutes > 0),
  -- 図鑑記事への参照(任意)
  article_id        uuid references public.coffee_articles (id) on delete set null,
  status            text not null default 'draft' check (status in ('draft', 'published')),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  unique (course_id, slug),
  unique (course_id, sort_order)
);

create index coffee_lessons_article_idx on public.coffee_lessons (article_id);

-- レッスンの進捗(前回の続き = last_viewed_at が最新のもの)
create table public.user_lesson_progress (
  user_id        uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  lesson_id      uuid not null references public.coffee_lessons (id) on delete cascade,
  status         text not null default 'in_progress' check (status in ('in_progress', 'completed')),
  started_at     timestamptz not null default now(),
  completed_at   timestamptz,
  last_viewed_at timestamptz not null default now(),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  primary key (user_id, lesson_id),
  check ((status = 'completed') = (completed_at is not null))
);

create index user_lesson_progress_recent_idx
  on public.user_lesson_progress (user_id, last_viewed_at desc);
create index user_lesson_progress_lesson_idx on public.user_lesson_progress (lesson_id);

-- 図鑑記事の「学習済み」
create table public.user_learned_articles (
  user_id    uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  article_id uuid not null references public.coffee_articles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, article_id)
);

create index user_learned_articles_article_idx on public.user_learned_articles (article_id);

-- 図鑑記事のお気に入り
create table public.user_favorite_articles (
  user_id    uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  article_id uuid not null references public.coffee_articles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, article_id)
);

create index user_favorite_articles_article_idx on public.user_favorite_articles (article_id);

-- =====================================================================
-- 4. クイズ
-- =====================================================================

-- 出題カテゴリ(基礎知識・品種・産地・精製・焙煎・抽出・器具・成分・専門知識)
create table public.quiz_categories (
  id         uuid primary key default gen_random_uuid(),
  slug       text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name       text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.quiz_questions (
  id                 uuid primary key default gen_random_uuid(),
  category_id        uuid not null references public.quiz_categories (id) on delete restrict,
  difficulty         text not null check (difficulty in ('beginner', 'intermediate', 'advanced')),
  question_type      text not null check (question_type in ('multiple_choice', 'true_false')),
  question           text not null,
  -- 「なぜその答えになるのか」の解説
  explanation        text not null,
  related_article_id uuid references public.coffee_articles (id) on delete set null,
  status             text not null default 'draft' check (status in ('draft', 'published')),
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create index quiz_questions_filter_idx on public.quiz_questions (status, category_id, difficulty);
create index quiz_questions_article_idx on public.quiz_questions (related_article_id);

create table public.quiz_options (
  id          uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.quiz_questions (id) on delete cascade,
  label       text not null,
  is_correct  boolean not null default false,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (question_id, sort_order)
);

-- 正解は1問につき1つ
create unique index quiz_options_one_correct_idx
  on public.quiz_options (question_id) where is_correct;

-- 1回のクイズ挑戦
create table public.quiz_attempts (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  mode            text not null check (mode in ('category', 'difficulty', 'random', 'retry')),
  category_id     uuid references public.quiz_categories (id) on delete set null,
  difficulty      text check (difficulty in ('beginner', 'intermediate', 'advanced')),
  total_questions smallint not null check (total_questions between 1 and 50),
  started_at      timestamptz not null default now(),
  completed_at    timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index quiz_attempts_user_idx on public.quiz_attempts (user_id, started_at desc);

-- 回答。is_correct はサーバー側(answer_quiz_question 関数)でのみ判定・記録する。
create table public.quiz_answers (
  id                 uuid primary key default gen_random_uuid(),
  attempt_id         uuid not null references public.quiz_attempts (id) on delete cascade,
  user_id            uuid not null references public.profiles (id) on delete cascade,
  question_id        uuid not null references public.quiz_questions (id) on delete cascade,
  selected_option_id uuid references public.quiz_options (id) on delete set null,
  is_correct         boolean not null,
  answered_at        timestamptz not null default now(),
  created_at         timestamptz not null default now(),
  unique (attempt_id, question_id)
);

create index quiz_answers_user_idx on public.quiz_answers (user_id, answered_at desc);
create index quiz_answers_question_idx on public.quiz_answers (question_id);

-- 回答を判定し、ログイン中かつ attempt 指定時は記録する。
-- 正解フラグをクライアントに事前送信しないための関数。
create or replace function public.answer_quiz_question(
  p_question_id uuid,
  p_option_id   uuid,
  p_attempt_id  uuid default null
)
returns table (is_correct boolean, correct_option_id uuid, explanation text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_is_correct boolean;
begin
  if not exists (
    select 1 from public.quiz_questions q
    where q.id = p_question_id and q.status = 'published'
  ) then
    raise exception 'question not found' using errcode = 'P0002';
  end if;

  select o.is_correct into v_is_correct
  from public.quiz_options o
  where o.id = p_option_id and o.question_id = p_question_id;

  if v_is_correct is null then
    raise exception 'option does not belong to question' using errcode = '22023';
  end if;

  if p_attempt_id is not null then
    if v_uid is null or not exists (
      select 1 from public.quiz_attempts a
      where a.id = p_attempt_id and a.user_id = v_uid and a.completed_at is null
    ) then
      raise exception 'attempt not found' using errcode = '42501';
    end if;

    insert into public.quiz_answers (attempt_id, user_id, question_id, selected_option_id, is_correct)
    values (p_attempt_id, v_uid, p_question_id, p_option_id, v_is_correct)
    on conflict (attempt_id, question_id) do nothing;
  end if;

  return query
    select v_is_correct,
           (select o.id from public.quiz_options o
             where o.question_id = p_question_id and o.is_correct),
           (select q.explanation from public.quiz_questions q where q.id = p_question_id);
end;
$$;

revoke execute on function public.answer_quiz_question(uuid, uuid, uuid) from public;
grant execute on function public.answer_quiz_question(uuid, uuid, uuid) to anon, authenticated;

-- 管理画面用:正解フラグ込みで選択肢を取得する(管理者のみ)
create or replace function public.admin_get_quiz_options(p_question_id uuid)
returns setof public.quiz_options
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return query
    select * from public.quiz_options where question_id = p_question_id order by sort_order;
end;
$$;

revoke execute on function public.admin_get_quiz_options(uuid) from public;
grant execute on function public.admin_get_quiz_options(uuid) to authenticated;

-- =====================================================================
-- 5. カフェ・ロースター
-- =====================================================================

create table public.cafes (
  id                uuid primary key default gen_random_uuid(),
  slug              text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name              text not null,
  prefecture        text not null check (prefecture in ('愛知県', '岐阜県', '三重県', '静岡県')),
  city              text not null default '',
  address           text not null default '',
  latitude          double precision check (latitude between -90 and 90),
  longitude         double precision check (longitude between -180 and 180),
  -- specialty / roaster / stand / unique_cafe
  shop_types        text[] not null default '{}',
  description       text not null default '',
  features          text[] not null default '{}',
  business_hours    text,
  regular_holiday   text,
  website_url       text,
  instagram_url     text,
  google_place_id   text,
  -- 情報の取得元と確認日(捏造防止のため必須項目として扱う)
  source_name       text not null,
  source_url        text,
  source_checked_on date,
  -- 画面確認用のサンプル(実在しない)データかどうか
  is_sample         boolean not null default false,
  status            text not null default 'draft' check (status in ('draft', 'published')),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index cafes_area_idx on public.cafes (status, prefecture, city);
create index cafes_types_idx on public.cafes using gin (shop_types);
create index cafes_name_idx on public.cafes using gin (name extensions.gin_trgm_ops);

create table public.user_favorite_cafes (
  user_id    uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  cafe_id    uuid not null references public.cafes (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, cafe_id)
);

create index user_favorite_cafes_cafe_idx on public.user_favorite_cafes (cafe_id);

-- =====================================================================
-- 6. 個人記録
-- =====================================================================

-- 焙煎度(日本で一般的な8段階)
--   light / cinnamon / medium / high / city / full_city / french / italian

-- テイスティングノート
create table public.tasting_notes (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  coffee_name      text not null check (char_length(coffee_name) between 1 and 100),
  country          text,
  region           text,
  farm             text,
  variety          text,
  process          text,
  roast_level      text check (roast_level in ('light', 'cinnamon', 'medium', 'high', 'city', 'full_city', 'french', 'italian')),
  shop_name        text,
  -- 店舗検索に登録された店で買った場合の参照(任意)
  cafe_id          uuid references public.cafes (id) on delete set null,
  tasted_on        date not null default current_date,
  photo_path       text,
  aroma_score      smallint check (aroma_score between 1 and 5),
  acidity_score    smallint check (acidity_score between 1 and 5),
  bitterness_score smallint check (bitterness_score between 1 and 5),
  sweetness_score  smallint check (sweetness_score between 1 and 5),
  body_score       smallint check (body_score between 1 and 5),
  aftertaste_score smallint check (aftertaste_score between 1 and 5),
  overall_score    smallint check (overall_score between 1 and 5),
  memo             text not null default '' check (char_length(memo) <= 4000),
  search_text      text generated always as (
    coffee_name || ' ' || coalesce(country, '') || ' ' || coalesce(region, '') || ' ' ||
    coalesce(farm, '') || ' ' || coalesce(variety, '') || ' ' || coalesce(shop_name, '') || ' ' || memo
  ) stored,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index tasting_notes_user_date_idx on public.tasting_notes (user_id, tasted_on desc);
create index tasting_notes_user_overall_idx on public.tasting_notes (user_id, overall_score desc nulls last);
create index tasting_notes_cafe_idx on public.tasting_notes (cafe_id);
create index tasting_notes_search_idx on public.tasting_notes using gin (search_text extensions.gin_trgm_ops);

-- 生豆(豆ごとの焙煎記録管理、将来の仕入れ・在庫管理の起点)
create table public.green_beans (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 100),
  country    text,
  region     text,
  farm       text,
  variety    text,
  process    text,
  supplier   text,
  memo       text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index green_beans_user_idx on public.green_beans (user_id, name);

-- 抽出レシピ
create table public.brewing_recipes (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  name               text not null check (char_length(name) between 1 and 100),
  bean_name          text,
  -- hario_v60 / kalita_wave / origami / chemex / french_press / aeropress / clever / espresso / siphon / other
  brewer             text not null,
  dose_g             numeric(6, 1) not null check (dose_g > 0),
  water_g            numeric(7, 1) not null check (water_g > 0),
  water_temp_c       numeric(4, 1) check (water_temp_c between 0 and 100),
  grind_size         text,
  bloom_seconds      integer check (bloom_seconds >= 0),
  total_time_seconds integer check (total_time_seconds > 0),
  brew_method        text not null default '',
  flavor_notes       text not null default '',
  comment            text not null default '',
  photo_path         text,
  is_favorite        boolean not null default false,
  -- 複製元(レシピ比較・派生の追跡用)
  source_recipe_id   uuid references public.brewing_recipes (id) on delete set null,
  -- 抽出比率 1:N の N(例:粉15g・湯240g → 16.0)
  brew_ratio         numeric(5, 1) generated always as (round(water_g / dose_g, 1)) stored,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create index brewing_recipes_user_idx on public.brewing_recipes (user_id, created_at desc);
create index brewing_recipes_user_brewer_idx on public.brewing_recipes (user_id, brewer);
create index brewing_recipes_source_idx on public.brewing_recipes (source_recipe_id);

-- 注湯ごとの湯量(注湯回数 = 行数)
create table public.brewing_recipe_pours (
  id            uuid primary key default gen_random_uuid(),
  recipe_id     uuid not null references public.brewing_recipes (id) on delete cascade,
  pour_index    smallint not null check (pour_index >= 1),
  water_g       numeric(7, 1) not null check (water_g > 0),
  start_seconds integer check (start_seconds >= 0),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (recipe_id, pour_index)
);

-- 焙煎記録
create table public.roasting_records (
  id                   uuid primary key default gen_random_uuid(),
  user_id              uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  green_bean_id        uuid references public.green_beans (id) on delete set null,
  bean_name            text not null check (char_length(bean_name) between 1 and 100),
  country              text,
  region               text,
  variety              text,
  process              text,
  green_supplier       text,
  roasted_on           date not null default current_date,
  roaster_machine      text,
  green_weight_g       numeric(7, 1) not null check (green_weight_g > 0),
  roasted_weight_g     numeric(7, 1) not null check (roasted_weight_g > 0),
  duration_seconds     integer check (duration_seconds > 0),
  charge_temp_c        numeric(5, 1),
  drop_temp_c          numeric(5, 1),
  first_crack_seconds  integer check (first_crack_seconds >= 0),
  second_crack_seconds integer check (second_crack_seconds >= 0),
  roast_level          text check (roast_level in ('light', 'cinnamon', 'medium', 'high', 'city', 'full_city', 'french', 'italian')),
  notes                text not null default '' check (char_length(notes) <= 4000),
  rating               smallint check (rating between 1 and 5),
  photo_path           text,
  -- 重量減少率(%) = (焙煎前 − 焙煎後) ÷ 焙煎前 × 100
  weight_loss_pct      numeric(5, 1) generated always as (
    round((green_weight_g - roasted_weight_g) / green_weight_g * 100, 1)
  ) stored,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  check (roasted_weight_g <= green_weight_g),
  check (second_crack_seconds is null or first_crack_seconds is null or second_crack_seconds > first_crack_seconds)
);

create index roasting_records_user_date_idx on public.roasting_records (user_id, roasted_on desc);
create index roasting_records_user_level_idx on public.roasting_records (user_id, roast_level);
create index roasting_records_bean_idx on public.roasting_records (green_bean_id);

-- 焙煎曲線(将来のグラフ表示用。温度ログを時系列で保持)
create table public.roasting_curve_points (
  id              uuid primary key default gen_random_uuid(),
  record_id       uuid not null references public.roasting_records (id) on delete cascade,
  elapsed_seconds integer not null check (elapsed_seconds >= 0),
  bean_temp_c     numeric(5, 1),
  env_temp_c      numeric(5, 1),
  -- charge / turning_point / dry_end / first_crack / second_crack / drop など
  event           text,
  created_at      timestamptz not null default now(),
  unique (record_id, elapsed_seconds)
);

-- =====================================================================
-- updated_at トリガー
-- =====================================================================

do $$
declare
  t text;
begin
  foreach t in array array[
    'coffee_categories', 'coffee_articles', 'coffee_courses', 'coffee_lessons',
    'user_lesson_progress', 'quiz_categories', 'quiz_questions', 'quiz_options',
    'quiz_attempts', 'cafes', 'tasting_notes', 'green_beans', 'brewing_recipes',
    'brewing_recipe_pours', 'roasting_records'
  ] loop
    execute format(
      'create trigger %I before update on public.%I for each row execute function public.set_updated_at()',
      t || '_set_updated_at', t
    );
  end loop;
end;
$$;

-- =====================================================================
-- RLS:公開コンテンツ(誰でも閲覧可・管理者のみ編集可)
-- =====================================================================

do $$
declare
  t text;
begin
  -- status 列を持つコンテンツ:公開済みのみ閲覧可
  foreach t in array array['coffee_articles', 'coffee_courses', 'coffee_lessons', 'quiz_questions', 'cafes'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'create policy %I on public.%I for select to anon, authenticated using (status = ''published'' or (select public.is_admin()))',
      t || ': 公開済みは誰でも閲覧可', t
    );
  end loop;

  -- 常に公開のマスタ
  foreach t in array array['coffee_categories', 'coffee_article_relations', 'quiz_categories', 'quiz_options'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'create policy %I on public.%I for select to anon, authenticated using (true)',
      t || ': 誰でも閲覧可', t
    );
  end loop;

  -- 管理者のみ追加・更新・削除可
  foreach t in array array[
    'coffee_articles', 'coffee_courses', 'coffee_lessons', 'quiz_questions', 'cafes',
    'coffee_categories', 'coffee_article_relations', 'quiz_categories', 'quiz_options'
  ] loop
    execute format(
      'create policy %I on public.%I for insert to authenticated with check ((select public.is_admin()))',
      t || ': 管理者のみ追加可', t
    );
    execute format(
      'create policy %I on public.%I for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))',
      t || ': 管理者のみ更新可', t
    );
    execute format(
      'create policy %I on public.%I for delete to authenticated using ((select public.is_admin()))',
      t || ': 管理者のみ削除可', t
    );
  end loop;
end;
$$;

-- 正解フラグ(is_correct)は列単位で閲覧を禁止する。判定は answer_quiz_question 経由。
revoke select on public.quiz_options from anon, authenticated;
grant select (id, question_id, label, sort_order, created_at, updated_at) on public.quiz_options to anon, authenticated;

-- =====================================================================
-- RLS:個人記録(本人のみ)
-- =====================================================================

do $$
declare
  t text;
begin
  foreach t in array array[
    'user_lesson_progress', 'user_learned_articles', 'user_favorite_articles',
    'user_favorite_cafes', 'tasting_notes', 'green_beans', 'brewing_recipes', 'roasting_records'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'create policy %I on public.%I for select to authenticated using ((select auth.uid()) = user_id)',
      t || ': 本人のみ閲覧可', t
    );
    execute format(
      'create policy %I on public.%I for insert to authenticated with check ((select auth.uid()) = user_id)',
      t || ': 本人のみ追加可', t
    );
    execute format(
      'create policy %I on public.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)',
      t || ': 本人のみ更新可', t
    );
    execute format(
      'create policy %I on public.%I for delete to authenticated using ((select auth.uid()) = user_id)',
      t || ': 本人のみ削除可', t
    );
  end loop;
end;
$$;

-- 親レコードの所有者で判定する子テーブル
alter table public.brewing_recipe_pours enable row level security;

create policy "brewing_recipe_pours: レシピの持ち主のみ操作可"
  on public.brewing_recipe_pours for all to authenticated
  using (exists (
    select 1 from public.brewing_recipes r
    where r.id = recipe_id and r.user_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.brewing_recipes r
    where r.id = recipe_id and r.user_id = (select auth.uid())
  ));

alter table public.roasting_curve_points enable row level security;

create policy "roasting_curve_points: 記録の持ち主のみ操作可"
  on public.roasting_curve_points for all to authenticated
  using (exists (
    select 1 from public.roasting_records r
    where r.id = record_id and r.user_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.roasting_records r
    where r.id = record_id and r.user_id = (select auth.uid())
  ));

-- クイズ挑戦:本人のみ。完了日時以外は作成後に変更不可。
alter table public.quiz_attempts enable row level security;

create policy "quiz_attempts: 本人のみ閲覧可"
  on public.quiz_attempts for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "quiz_attempts: 本人のみ作成可"
  on public.quiz_attempts for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "quiz_attempts: 本人のみ完了可"
  on public.quiz_attempts for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "quiz_attempts: 本人のみ削除可"
  on public.quiz_attempts for delete to authenticated
  using ((select auth.uid()) = user_id);

revoke update on public.quiz_attempts from anon, authenticated;
grant update (completed_at) on public.quiz_attempts to authenticated;

-- クイズ回答:閲覧のみ本人可。書き込みは answer_quiz_question 関数のみ。
alter table public.quiz_answers enable row level security;

create policy "quiz_answers: 本人のみ閲覧可"
  on public.quiz_answers for select to authenticated
  using ((select auth.uid()) = user_id);

revoke insert, update on public.quiz_answers from anon, authenticated;

-- 匿名ユーザーは個人記録テーブルに一切アクセスしない
revoke all on
  public.user_lesson_progress, public.user_learned_articles, public.user_favorite_articles,
  public.user_favorite_cafes, public.tasting_notes, public.green_beans, public.brewing_recipes,
  public.brewing_recipe_pours, public.roasting_records, public.roasting_curve_points,
  public.quiz_attempts, public.quiz_answers, public.profiles
from anon;

-- =====================================================================
-- 7. ストレージ
-- =====================================================================

-- 個人記録の写真(非公開)。パスは「<user_id>/<ファイル名>」とする。
insert into storage.buckets (id, name, public)
values ('user-photos', 'user-photos', false)
on conflict (id) do nothing;

-- 記事・店舗などの公開画像(管理者のみアップロード)
insert into storage.buckets (id, name, public)
values ('content-images', 'content-images', true)
on conflict (id) do nothing;

create policy "user-photos: 本人のフォルダのみ閲覧可"
  on storage.objects for select to authenticated
  using (bucket_id = 'user-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "user-photos: 本人のフォルダのみ追加可"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'user-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "user-photos: 本人のフォルダのみ更新可"
  on storage.objects for update to authenticated
  using (bucket_id = 'user-photos' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'user-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "user-photos: 本人のフォルダのみ削除可"
  on storage.objects for delete to authenticated
  using (bucket_id = 'user-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "content-images: 管理者のみ追加可"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'content-images' and (select public.is_admin()));

create policy "content-images: 管理者のみ更新可"
  on storage.objects for update to authenticated
  using (bucket_id = 'content-images' and (select public.is_admin()))
  with check (bucket_id = 'content-images' and (select public.is_admin()));

create policy "content-images: 管理者のみ削除可"
  on storage.objects for delete to authenticated
  using (bucket_id = 'content-images' and (select public.is_admin()));
