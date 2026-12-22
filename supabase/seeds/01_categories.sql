-- =====================================================================
-- COFFEE ROADS 初期データ
-- PHASE 1:カテゴリ(マスタ)のみ。記事・コース・クイズ・店舗は各フェーズで追加する。
-- 何度実行しても同じ結果になるよう、slug で upsert する。
-- =====================================================================

insert into public.coffee_categories (slug, name, description, sort_order) values
  ('basics',      'コーヒーの基礎知識', 'コーヒーとは何か。植物としてのコーヒーから、一杯になるまでの流れを知る。', 10),
  ('species',     'コーヒー豆の種類',   'アラビカ種・カネフォラ種(ロブスタ)など、コーヒーの「種」の違いを知る。', 20),
  ('varieties',   'コーヒーの品種',     'ティピカ、ブルボン、ゲイシャ。品種が味わいと栽培にもたらすもの。', 30),
  ('origins',     'コーヒーの産地',     '生産国・地域ごとの気候や標高、栽培と流通の特徴を知る。', 40),
  ('processing',  '精製方法',           'ウォッシュト、ナチュラル、ハニー。果実から生豆を取り出す工程と味への影響。', 50),
  ('roasting',    '焙煎',               '生豆に熱を加え、香りと味を引き出す。焙煎度と化学変化の基本。', 60),
  ('brewing',     '抽出方法',           'ハンドドリップからエスプレッソまで。粉と湯から一杯を引き出す方法。', 70),
  ('equipment',   'コーヒー器具',       'ドリッパー、ミル、ケトル、スケール。道具の役割と選び方。', 80),
  ('components',  'コーヒーの成分',     'カフェイン、クロロゲン酸、有機酸。味と香りをつくる成分を知る。', 90),
  ('history',     'コーヒーの歴史',     'エチオピアの伝説から日本の喫茶文化まで、コーヒーが歩んできた道のり。', 100),
  ('glossary',    '専門用語',           'カッピング、アシディティ、TDS。コーヒーの言葉をひとつずつ。', 110)
on conflict (slug) do update set
  name = excluded.name,
  description = excluded.description,
  sort_order = excluded.sort_order;

insert into public.quiz_categories (slug, name, sort_order) values
  ('basics',     '基礎知識', 10),
  ('varieties',  '品種',     20),
  ('origins',    '産地',     30),
  ('processing', '精製',     40),
  ('roasting',   '焙煎',     50),
  ('brewing',    '抽出',     60),
  ('equipment',  '器具',     70),
  ('components', '成分',     80),
  ('expert',     '専門知識', 90)
on conflict (slug) do update set
  name = excluded.name,
  sort_order = excluded.sort_order;
