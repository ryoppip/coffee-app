-- 掲載店の珈琲の細かい情報(焙煎度・豆の産地・淹れ方・サービス)
--
-- 2026-12-27 に、各店の source_url / website_url のページ(公式サイト・公式オンラインショップ・掲載記事)を読み、
-- そこに書かれていたことだけを入れている。書かれていないことは入れていない(空のまま)。
--   - 豆の産地は、そのとき販売・紹介されていた豆の産地。季節で入れ替わるため、画面では「確認した時点」と添える。
--   - Instagram のプロフィールしか確かめられないお店(栗屋珈琲・kino coffee・K COFFEE ROASTER)は、
--     プロフィールに書かれていたことだけ(栗屋珈琲のオーダー焙煎)を入れている。
--   - 行末のコメントは、根拠にした記述の要約。
--
-- 08 は 06・07 の後に実行する。何度実行しても同じ結果になる。

update public.cafes as c set
  roast_levels = v.roast_levels::text[],
  origins      = v.origins::text[],
  brew_methods = v.brew_methods::text[],
  services     = v.services::text[]
from (values
  -- 愛知県
  ('coffee-kajita',                   '{}', '{}', '{hand_drip}', '{beans,takeout,eat_in,drip_bag}'), -- ハンドドリップで1杯ずつ・イートイン＆テイクアウト・ドリップバッグ
  ('trunk-coffee-takaoka',            '{}', '{}', '{}', '{online_shop}'),                                -- 公式サイトの ONLINE SHOP
  ('imom-coffee-roasters',            '{light,medium,dark}', '{}', '{}', '{beans}'),                      -- 「浅煎りから深煎り、中煎りまで幅広い焙煎度」
  ('imom-coffee-nagoya-sta',          '{light,medium,dark}', '{}', '{}', '{beans}'),                      -- 同上(店舗一覧のページ)
  ('buttery-meieki-sakuradori',       '{}', '{}', '{hand_drip}', '{beans,online_shop,eat_in}'),          -- 「ハンドドリップで丁寧にご提供」・イートイン・オンラインショップ
  ('coffee-urara',                    '{}', '{コロンビア,コスタリカ}', '{}', '{beans,online_shop,drip_bag}'), -- 焙煎豆・ドリップバッグの通信販売、新入荷の豆
  ('mamekobo-coffee-roast-okazaki',   '{}', '{}', '{}', '{beans,online_shop,roast_to_order}'),           -- 「好みの生豆をお選びください」・オンラインショップ
  ('twist-and-coffee',                '{}', '{}', '{}', '{beans}'),                                       -- 自社工場で焙煎したコーヒー豆
  ('green-hills-coffee-roasters-lab', '{}', '{}', '{hand_drip,espresso}', '{beans,online_shop}'),        -- 「ハンドドリップやカフェラテ」「豆の販売」・通販
  ('kuriya-coffee-nishio',            '{}', '{}', '{}', '{roast_to_order}'),                              -- Instagram のプロフィール「オーダー焙煎」
  -- 岐阜県
  ('meets-coffee-roasters',           '{dark}', '{ブラジル,グアテマラ}', '{espresso}', '{beans,online_shop,takeout}'), -- 深煎りの豆・カフェラテ・テイクアウトドリンク・オンラインストア
  ('tastory-coffee-and-roaster',      '{}', '{}', '{}', '{beans}'),                                       -- 掲載記事「スペシャルティコーヒー豆専門店」
  ('hanakirin-coffee-roaster',        '{medium_dark,dark}', '{エチオピア,ブラジル,コロンビア,タンザニア,インドネシア}', '{hand_drip}', '{beans,online_shop,takeout}'), -- 公式ショップの中深煎り・深煎りの豆、掲載記事「一杯ずつ丁寧にハンドドリップ」
  ('sherpa-coffee-roasters',          '{}', '{}', '{}', '{beans}'),                                       -- 掲載記事「豆の専門店」
  ('one-roaster-kakamigahara',        '{}', '{}', '{hand_drip,siphon,cold_brew}', '{beans,takeout,eat_in}'), -- 「サイフォンまたはハンドドリップ」・水出しコーヒー・テイクアウト、イートイン
  ('mameya-tajimi',                   '{medium}', '{}', '{cold_brew}', '{beans,online_shop,eat_in}'),    -- ミディアムローストのブレンド・水出しコーヒー・ネット通販
  ('yuuki-coffee-kobo',               '{}', '{}', '{}', '{beans,eat_in}'),                                -- 店内での喫茶・豆の販売
  -- 三重県
  ('nakamura-coffee-ise',             '{light}', '{エチオピア}', '{hand_drip}', '{beans,online_shop,takeout,eat_in,drip_bag}'), -- 浅煎りのコーヒー・ハンドドリップ・オンラインショップ・ドリップバッグ
  ('bikou-coffee',                    '{}', '{}', '{}', '{beans,online_shop}'),                           -- 商品・販売のご案内、オンラインショップ
  ('mameichi-coffee',                 '{}', '{}', '{}', '{beans}'),                                       -- 自家焙煎の豆の販売
  ('home-coffee-roaster-tsu',         '{}', '{}', '{}', '{beans,takeout}'),                               -- 「豆の販売・卸しとコーヒーとスコーンのテイクアウト専門店」
  ('fukui-coffee-watarai',            '{medium_dark}', '{エチオピア,ブラジル,グアテマラ,インドネシア}', '{hand_drip,espresso}', '{beans,drip_bag}'), -- 「中深煎りをベースに」・ハンドドリップ・エスプレッソ・ドリップバッグ
  -- 静岡県
  ('ichi-coffee-roastery',            '{light,medium,medium_dark,dark}', '{エチオピア,ブラジル,ルワンダ,タンザニア,インドネシア,ニカラグア}', '{}', '{beans,online_shop,eat_in,drip_bag}'), -- 「浅煎りから深煎りまで」・豆の発送・ドリップバッグ
  ('qol-coffee-honten',               '{light,medium_dark}', '{エチオピア,ブラジル,コスタリカ,ブルンジ,ペルー,エルサルバドル,ニカラグア}', '{cold_brew}', '{beans,online_shop,takeout,eat_in,drip_bag,workshop}'), -- 通販の浅煎り・中深煎りの豆・水出しコーヒーパック・コーヒーセミナー
  ('mameiribito-hamamatsu',           '{}', '{エチオピア,ケニア,ブラジル,コロンビア,グアテマラ,パナマ,メキシコ}', '{}', '{beans,online_shop,equipment}'), -- オンラインショップの豆・器具
  ('keigan-coffee-roasters',          '{}', '{エチオピア,ケニア,コロンビア,グアテマラ,コスタリカ,ブルンジ,ペルー}', '{}', '{beans}'), -- シングルオリジンの豆
  ('kino-coffee-hamamatsu',           '{}', '{}', '{}', '{}'),
  ('k-coffee-roaster-kannami',        '{}', '{}', '{}', '{}')
) as v(slug, roast_levels, origins, brew_methods, services)
where c.slug = v.slug;
