-- 未確認のお店(OpenStreetMap から入れたもの)と、サンプル(架空の店舗)を消す
--
-- カフェ検索には、運営者が公式サイトなどで確かめたお店(verified = true かつ is_sample = false)だけを載せる。
-- もっと多くのお店は、カフェのページの「ウェブと SNS で探す」から Google・Instagram などで探してもらう。
-- 消したお店のお気に入りも消える(user_favorite_cafes は on delete cascade)。
-- テイスティングノートに結び付けていた場合は、結び付けだけ外れる(on delete set null)。

delete from public.cafes where not verified or is_sample;
