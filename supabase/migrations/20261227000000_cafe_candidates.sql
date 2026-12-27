-- お店の候補(OpenStreetMap から集めたもの)
--
-- 管理画面で OpenStreetMap(Overpass API)から東海4県のカフェ・コーヒー豆の店を取り込み、
-- 管理者が公式サイトなどで確かめてから、お店(cafes)の下書きにする。
-- 候補はそのまま公開しない(閉店した店や、自家焙煎でない店も含まれるため)。
-- データは © OpenStreetMap contributors(ODbL)。画面に出典を表示する。

create table public.cafe_candidates (
  id           uuid primary key default gen_random_uuid(),
  osm_type     text not null check (osm_type in ('node', 'way', 'relation')),
  osm_id       bigint not null,
  name         text not null check (char_length(name) between 1 and 200),
  prefecture   text not null check (prefecture in ('愛知県', '岐阜県', '三重県', '静岡県')),
  city         text not null default '',
  -- OpenStreetMap に住所があればそれを、なければ位置から求めた町名までの住所
  address      text not null default '',
  latitude     double precision not null check (latitude between -90 and 90),
  longitude    double precision not null check (longitude between -180 and 180),
  -- cafe = カフェ(amenity=cafe)/ coffee_shop = コーヒー豆の店(shop=coffee)
  kind         text not null check (kind in ('cafe', 'coffee_shop')),
  website_url  text,
  instagram_url text,
  tags         jsonb not null default '{}',
  -- new = 未確認 / drafted = お店の下書きを作った / dismissed = 対象外
  status       text not null default 'new' check (status in ('new', 'drafted', 'dismissed')),
  cafe_id      uuid references public.cafes (id) on delete set null,
  fetched_at   timestamptz not null default now(),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (osm_type, osm_id)
);

create index cafe_candidates_list_idx on public.cafe_candidates (status, prefecture, name);

create trigger cafe_candidates_set_updated_at
  before update on public.cafe_candidates
  for each row execute function public.set_updated_at();

alter table public.cafe_candidates enable row level security;

-- 候補は管理者だけが読み書きできる
create policy cafe_candidates_admin_all on public.cafe_candidates
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

comment on table public.cafe_candidates is 'OpenStreetMap から集めたお店の候補(管理者のみ)。確認してから cafes の下書きにする';
