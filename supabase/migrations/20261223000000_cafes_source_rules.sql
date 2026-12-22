-- =====================================================================
-- HITOTOKI PHASE 4:カフェ・ロースター情報のルールをデータベースでも守る
--
-- 1. 実在店舗(is_sample = false)は、取得元の URL と確認日を必ず記録する。
--    実在しない店舗や営業時間を載せないため、出典のない実在店舗は登録できないようにする。
-- 2. 店舗の種類は決められた値だけにする。
-- 3. 位置(緯度・経度)は両方そろっているか、両方とも空にする。
-- =====================================================================

alter table public.cafes
  add constraint cafes_real_shop_has_source
    check (is_sample or (source_url is not null and source_checked_on is not null)),
  add constraint cafes_shop_types_valid
    check (shop_types <@ array['specialty', 'roaster', 'stand', 'unique_cafe']::text[]),
  add constraint cafes_location_pair
    check ((latitude is null) = (longitude is null));

comment on column public.cafes.is_sample is '画面確認用のサンプル(実在しない)店舗なら true。実在店舗は source_url と source_checked_on が必須';
