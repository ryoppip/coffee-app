-- お店の珈琲の細かい情報(焙煎度・豆の産地・淹れ方・サービス)
--
-- 公式サイトなどの取得元に書かれていることだけを入れる(推測で埋めない)。
-- 書かれていないお店は空のままにし、画面では「掲載なし」と扱う。

alter table public.cafes
  add column roast_levels text[] not null default '{}',
  add column origins      text[] not null default '{}',
  add column brew_methods text[] not null default '{}',
  add column services     text[] not null default '{}';

alter table public.cafes
  add constraint cafes_roast_levels_check
    check (roast_levels <@ array['light', 'medium', 'medium_dark', 'dark']::text[]),
  add constraint cafes_brew_methods_check
    check (brew_methods <@ array['hand_drip', 'espresso', 'siphon', 'nel_drip', 'french_press', 'aeropress', 'cold_brew']::text[]),
  add constraint cafes_services_check
    check (services <@ array['beans', 'online_shop', 'takeout', 'eat_in', 'roast_to_order', 'drip_bag', 'equipment', 'workshop']::text[]),
  add constraint cafes_origins_check
    check (cardinality(origins) <= 30 and char_length(array_to_string(origins, '')) <= 600);

create index cafes_roast_levels_idx on public.cafes using gin (roast_levels);
create index cafes_services_idx on public.cafes using gin (services);
