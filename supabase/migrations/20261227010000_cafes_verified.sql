-- お店に「確認済みかどうか」を加える
--
-- verified = true  : 運営者が公式サイトなどで店名・住所を確かめたお店(これまでのお店はすべてこちら)
-- verified = false : OpenStreetMap の登録をもとに掲載している、まだ確かめていないお店。
--                    画面では「未確認」と表示し、出典(OpenStreetMap)と取得日を示す。
-- osm_ref          : OpenStreetMap の要素(例: node/123456)。同じ店を二重に登録しないために使う。

alter table public.cafes
  add column verified boolean not null default true,
  add column osm_ref text unique check (osm_ref is null or osm_ref ~ '^(node|way|relation)/[0-9]+$');

-- 未確認として載せられるのは実在のお店だけ(サンプルは対象外)
alter table public.cafes
  add constraint cafes_unverified_is_real check (verified or not is_sample);

create index cafes_verified_idx on public.cafes (verified);

comment on column public.cafes.verified is '運営者が店名・住所を確かめたら true。OpenStreetMap の登録だけをもとにしたお店は false(画面で「未確認」と表示)';
comment on column public.cafes.osm_ref is 'OpenStreetMap の要素(node/123 など)。OpenStreetMap から登録したお店のみ';
