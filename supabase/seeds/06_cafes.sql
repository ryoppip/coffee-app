-- カフェ・ロースター検索の初期データ
--
-- 1. サンプル店舗(is_sample = true)
--    画面確認用の「架空の店舗」。店名に「サンプル」と入れ、住所は市区町村まで、
--    地図の位置は市区町村の代表点(国土地理院 住所検索)にしている。
--
-- 2. 実在店舗(is_sample = false)
--    2026-12-23 に、各店の公式サイト、または県の観光連盟が公開している記事で
--    店名・住所を確認したものだけを登録している(source_name / source_url / source_checked_on)。
--    - 営業時間・定休日は変わりやすいため登録しない(画面では公式サイト・SNS を案内する)。
--    - 説明文は取得元に書かれている事実だけを短くまとめたもの。
--    - 緯度・経度は、国土地理院の住所検索(https://msearch.gsi.go.jp/address-search/AddressSearch)で
--      住所から求めた目安。fukui coffee は番地まで一致しなかったため、大字(大野木)の代表点。
--    華きりんコーヒーロースターは 2026-12-27 に公式オンラインショップで住所を確認し直した(07_cafes_more.sql)。
--    掲載内容は公開前に運営者が最終確認すること。閉店・移転がわかったら status を draft にする。

insert into public.cafes (
  slug, name, prefecture, city, address, latitude, longitude, shop_types, description, features,
  business_hours, regular_holiday, website_url, instagram_url,
  source_name, source_url, source_checked_on, is_sample, status
) values
-- ---------------------------------------------------------------- サンプル(架空)
('sample-komorebi-stand', '(サンプル)木漏れ日コーヒースタンド', '愛知県', '名古屋市', '愛知県名古屋市(架空の店舗のため番地はありません)',
  35.181438, 136.90657, '{stand}',
  '画面確認用の架空の店舗です。駅前の小さなスタンドを想定しています。', '{テイクアウト,ハンドドリップ}',
  '(サンプル)8:00〜17:00', '(サンプル)水曜日', null, null,
  'COFFEE ROADS サンプルデータ(架空の店舗)', null, null, true, 'published'),
('sample-yahagi-roaster', '(サンプル)矢作川ロースタリー', '愛知県', '岡崎市', '愛知県岡崎市(架空の店舗のため番地はありません)',
  34.954803, 137.173065, '{roaster}',
  '画面確認用の架空の店舗です。豆の販売が中心のロースターを想定しています。', '{自家焙煎,豆の販売}',
  '(サンプル)11:00〜18:00', '(サンプル)月曜日・火曜日', null, null,
  'COFFEE ROADS サンプルデータ(架空の店舗)', null, null, true, 'published'),
('sample-nagara-specialty', '(サンプル)長良スペシャルティ珈琲', '岐阜県', '岐阜市', '岐阜県岐阜市(架空の店舗のため番地はありません)',
  35.426201, 136.759933, '{specialty}',
  '画面確認用の架空の店舗です。シングルオリジンを飲み比べられる喫茶を想定しています。', '{店内席あり,飲み比べ}',
  '(サンプル)10:00〜19:00', '(サンプル)木曜日', null, null,
  'COFFEE ROADS サンプルデータ(架空の店舗)', null, null, true, 'published'),
('sample-hida-kominka', '(サンプル)古民家喫茶 ひだまり', '岐阜県', '高山市', '岐阜県高山市(架空の店舗のため番地はありません)',
  36.146049, 137.252243, '{unique_cafe}',
  '画面確認用の架空の店舗です。古い町家を改装した喫茶を想定しています。', '{古民家,店内席あり}',
  '(サンプル)9:30〜16:30', '(サンプル)不定休', null, null,
  'COFFEE ROADS サンプルデータ(架空の店舗)', null, null, true, 'published'),
('sample-tsu-roastworks', '(サンプル)津ロースト工房', '三重県', '津市', '三重県津市(架空の店舗のため番地はありません)',
  34.718613, 136.505676, '{roaster,specialty}',
  '画面確認用の架空の店舗です。焙煎機の見えるカウンターのある店を想定しています。', '{自家焙煎,カウンター席}',
  '(サンプル)10:00〜18:00', '(サンプル)日曜日', null, null,
  'COFFEE ROADS サンプルデータ(架空の店舗)', null, null, true, 'published'),
('sample-ise-sando', '(サンプル)参道の珈琲舎', '三重県', '伊勢市', '三重県伊勢市(架空の店舗のため番地はありません)',
  34.487492, 136.709335, '{unique_cafe}',
  '画面確認用の架空の店舗です。散策の途中に立ち寄れる喫茶を想定しています。', '{店内席あり,テイクアウト}',
  '(サンプル)8:30〜17:00', '(サンプル)なし', null, null,
  'COFFEE ROADS サンプルデータ(架空の店舗)', null, null, true, 'published'),
('sample-sunpu-specialty', '(サンプル)駿府スペシャルティコーヒー', '静岡県', '静岡市葵区', '静岡県静岡市葵区(架空の店舗のため番地はありません)',
  34.975185, 138.383286, '{specialty}',
  '画面確認用の架空の店舗です。浅煎りを中心に扱う店を想定しています。', '{浅煎り,店内席あり}',
  '(サンプル)10:00〜20:00', '(サンプル)火曜日', null, null,
  'COFFEE ROADS サンプルデータ(架空の店舗)', null, null, true, 'published'),
('sample-hamamatsu-stand', '(サンプル)浜松ロースター&スタンド', '静岡県', '浜松市中央区', '静岡県浜松市中央区(架空の店舗のため番地はありません)',
  34.710808, 137.726303, '{stand,roaster}',
  '画面確認用の架空の店舗です。焙煎所に小さなスタンドを併設した店を想定しています。', '{自家焙煎,テイクアウト}',
  '(サンプル)9:00〜17:00', '(サンプル)水曜日', null, null,
  'COFFEE ROADS サンプルデータ(架空の店舗)', null, null, true, 'published'),
-- ---------------------------------------------------------------- 実在店舗(2026-12-23 確認)
('trunk-coffee-takaoka', 'TRUNK COFFEE 高岳本店', '愛知県', '名古屋市東区', '愛知県名古屋市東区泉2-28-24 東和高岳ビル1F',
  35.174416, 136.91539, '{}',
  '名古屋・高岳にある TRUNK COFFEE の本店です。', '{}',
  null, null, 'https://www.trunkcoffee.com/', 'https://www.instagram.com/trunkcoffee/',
  'TRUNK COFFEE 公式サイト', 'https://www.trunkcoffee.com/', '2026-12-23', false, 'published'),
('coffee-kajita', 'coffee Kajita(コーヒーカジタ)', '愛知県', '名古屋市名東区', '愛知県名古屋市名東区高社1-229',
  35.169418, 136.994507, '{roaster}',
  '2004年開業の自家焙煎店。カフェで出すコーヒーは、ハンドドリップで1杯ずつ淹れています。カフェの営業日は限られることがあるため、公式サイトでご確認ください。', '{自家焙煎,ハンドドリップ,駐車場あり}',
  null, null, 'https://www.coffeekajita.com/', null,
  'coffee Kajita 公式サイト(店舗情報)/焙煎・抽出は東海ウォーカー 2022年12月21日掲載記事', 'https://www.coffeekajita.com/info.html', '2026-12-23', false, 'published'),
('qol-coffee-honten', 'Q.O.L.COFFEE 本店', '愛知県', '名古屋市中区', '愛知県名古屋市中区丸の内3-5-1 マジマビル1階',
  35.177959, 136.906128, '{specialty,roaster}',
  '自家焙煎のスペシャルティコーヒー専門店。ロースタリーとカフェ、ギャラリーがひとつになった空間です。', '{自家焙煎,店内席あり}',
  null, null, 'https://qolcoffee.com/', 'https://www.instagram.com/q.o.l.coffee',
  'Q.O.L.COFFEE 公式サイト(店舗概要)', 'https://qolcoffee.com/about/', '2026-12-23', false, 'published'),
('imom-coffee-roasters', 'IMOM COFFEE ROASTERS', '愛知県', '長久手市', '愛知県長久手市蟹原907',
  35.17009, 137.031067, '{roaster}',
  'ドイツ製の焙煎機「PROBAT」で自社焙煎しているロースターです。', '{自家焙煎}',
  null, null, 'https://imom.co.jp/service/coffee.html', 'https://www.instagram.com/imom_coffee_roasters/',
  'IMOM COFFEE ROASTERS 公式サイト', 'https://imom.co.jp/service/coffee.html', '2026-12-23', false, 'published'),
('tastory-coffee-and-roaster', 'TASTORY COFFEE AND ROASTER', '岐阜県', '大垣市', '岐阜県大垣市鶴見町288 栄光ビル1F',
  35.360058, 136.63504, '{specialty,roaster}',
  '2015年開業のスペシャルティコーヒー豆の専門店。豆はこまめに焙煎し、店内では注文ごとに淹れています(掲載記事による)。', '{自家焙煎,豆の販売}',
  null, null, null, 'https://www.instagram.com/tastory_coffee/',
  '岐阜県観光連盟 公式ブログ(2024年3月1日掲載)', 'https://www.kankou-gifu.jp/blog/detail_327.html', '2026-12-23', false, 'published'),
('hanakirin-coffee-roaster', 'HANAKIRIN COFFEE ROASTER(華きりんコーヒーロースター)', '岐阜県', '大垣市', '岐阜県大垣市昼飯町411',
  35.382729, 136.569687, '{specialty,roaster}',
  '大垣の自家焙煎珈琲豆の専門店。スペシャルティコーヒーの豆を直火で焙煎しています。', '{自家焙煎,豆の販売}',
  null, null, 'https://hanakirin.base.shop/', 'https://www.instagram.com/hanakirin_coffee/',
  '華きりんコーヒーロースター 公式オンラインショップ(ABOUT)', 'https://hanakirin.base.shop/about', '2026-12-27', false, 'published'),
('fukui-coffee-watarai', '小さな珈琲店 fukui coffee', '三重県', '度会郡度会町', '三重県度会郡度会町大野木1371',
  34.442307, 136.635895, '{specialty,roaster}',
  'スペシャルティコーヒーの豆を使う自家焙煎のコーヒー店。豆やドリップバッグも販売しています(掲載記事による)。地図の位置は大野木地区の代表点です。', '{自家焙煎,豆の販売}',
  null, null, null, 'https://www.instagram.com/fukui_coffee_watarai/',
  '三重県観光連盟「観光三重」(2024年2月19日掲載)', 'https://www.kankomie.or.jp/topic/473', '2026-12-23', false, 'published'),
('ichi-coffee-roastery', 'ICHI COFFEE ROASTERY', '静岡県', '掛川市', '静岡県掛川市掛川1068-4',
  34.775002, 138.01712, '{specialty,roaster}',
  '掛川にある小さなスペシャルティコーヒーのロースタリー。店内で淹れたコーヒーを味わえます。', '{自家焙煎,駐車場あり}',
  null, null, 'https://www.ichicoffee.jp/', 'https://www.instagram.com/ichi_coffee_roastery/',
  'ICHI COFFEE ROASTERY 公式サイト(アクセス)', 'https://www.ichicoffee.jp/p/00008', '2026-12-23', false, 'published')
on conflict (slug) do update set
  name = excluded.name,
  prefecture = excluded.prefecture,
  city = excluded.city,
  address = excluded.address,
  latitude = excluded.latitude,
  longitude = excluded.longitude,
  shop_types = excluded.shop_types,
  description = excluded.description,
  features = excluded.features,
  business_hours = excluded.business_hours,
  regular_holiday = excluded.regular_holiday,
  website_url = excluded.website_url,
  instagram_url = excluded.instagram_url,
  source_name = excluded.source_name,
  source_url = excluded.source_url,
  source_checked_on = excluded.source_checked_on,
  is_sample = excluded.is_sample,
  status = excluded.status,
  updated_at = now();
