-- PHASE 5:記録機能の入力ルール

-- 抽出器具は決まった一覧から選ぶ(器具別の検索・比較のため)
alter table public.brewing_recipes
  add constraint brewing_recipes_brewer_valid
    check (brewer in ('hario_v60', 'kalita_wave', 'origami', 'chemex', 'french_press', 'aeropress', 'clever', 'espresso', 'siphon', 'other'));

-- ハゼの時間は焙煎時間の範囲内
alter table public.roasting_records
  add constraint roasting_records_crack_within_duration
    check (
      duration_seconds is null
      or ((first_crack_seconds is null or first_crack_seconds <= duration_seconds)
        and (second_crack_seconds is null or second_crack_seconds <= duration_seconds))
    );

-- 写真のパスは「<user_id>/…」(本人のフォルダ)に限る
alter table public.tasting_notes
  add constraint tasting_notes_photo_in_own_folder check (photo_path is null or photo_path like user_id::text || '/%');
alter table public.brewing_recipes
  add constraint brewing_recipes_photo_in_own_folder check (photo_path is null or photo_path like user_id::text || '/%');
alter table public.roasting_records
  add constraint roasting_records_photo_in_own_folder check (photo_path is null or photo_path like user_id::text || '/%');

-- 同じ人の生豆は名前で1件にまとめる(焙煎記録から自動で登録するため)
create unique index green_beans_user_name_key on public.green_beans (user_id, name);

-- 個人の写真は 5MB まで、画像のみ
update storage.buckets
  set file_size_limit = 5242880,
      allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
  where id = 'user-photos';
