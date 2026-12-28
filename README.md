# COFFEE ROADS

> 一杯の珈琲が、人生を変える一瞬になる。
> Every cup has a road.

(旧称 HITOTOKI)

珈琲を学び、味わいを記録し、焙煎と抽出を探求するための Web アプリケーションです。

- 技術構成:Next.js 16(App Router)/ React 19 / TypeScript / Tailwind CSS v4 / Supabase
- 設計・フェーズ計画:[docs/design.md](docs/design.md)

## できること

| 画面 | 内容 | ログイン |
| --- | --- | --- |
| ホーム | ブランドの紹介、コーヒーベルトの地図、おすすめ記事・学習コース、各機能への入口 | 不要 |
| 学ぶ | コーヒー図鑑(カテゴリ・レベル・キーワードで検索)、記事詳細、学習コースとレッスン | 不要(進捗・お気に入り・学習済みは要ログイン) |
| クイズ | 難易度・カテゴリを選んで出題、正誤と解説、結果、苦手な問題の再挑戦 | 不要(記録は要ログイン) |
| カフェ | 愛知・岐阜・三重・静岡のカフェ・ロースターの一覧と地図、エリア・店名・種類で検索、詳細、経路 | 不要(お気に入りは要ログイン) |
| マイページ | これまでの道のり(学んだレッスン・答えた問題・残した記録・お気に入り)、各記録の件数、最近の記録、プロフィール | 必要 |
| 学習の記録・クイズの記録・お気に入り | コースの達成率と履歴、正答率と苦手なカテゴリ、保存した記事とお店 | 必要 |
| テイスティングノート | 登録・編集・削除・写真、香り・酸味・苦味・甘み・コク・後味・総合の5段階評価、日付順・評価順・キーワード検索、味わいの傾向 | 必要 |
| 抽出レシピ | 登録・編集・削除・写真、注湯ごとの記録、抽出比率の自動計算、お気に入り、複製と元のレシピとの比較、器具別の絞り込み | 必要 |
| 焙煎ラボ | 登録・編集・削除・写真、重量減少率の自動計算、焙煎の時間軸、豆ごと・焙煎度別の表示、焙煎条件の比較(最大4件) | 必要 |
| 管理画面 | 図鑑記事・店舗の追加・編集・公開、OpenStreetMap からお店の候補を集める(`role = 'admin'` のユーザーだけ) | 管理者 |

個人の記録は Supabase の RLS で本人だけが読み書きできます。スマートフォンでは画面下部に固定のナビゲーションが表示されます。

## ディレクトリ構成

```
src/
  app/              画面(App Router)。learn・quiz・cafes・mypage・admin・(auth)
  components/       画面の部品(brand・layout・home・learn・quiz・cafes・records・ui)
  lib/              データの取得と計算(auth・content・learning・quiz・cafes・records・mypage・validation・supabase)
  types/database.ts DB の型
  proxy.ts          セッションの更新(Next.js 16 の proxy)
supabase/
  migrations/       テーブル・RLS・ストレージの SQL
  seeds/            図鑑・コース・クイズ・店舗の初期データ
  tests/            マイグレーションと RLS のテスト
docs/design.md      設計・DB・フェーズ計画
```

## 環境構築

### 1. 必要なもの

- Node.js 20.9 以上(開発は Node.js 24 で確認)
- Supabase のプロジェクト(無料プランで可)

### 2. 依存パッケージのインストール

```bash
npm install
```

### 3. Supabase の準備

1. [Supabase](https://supabase.com/dashboard) でプロジェクトを作成します。
2. **SQL Editor** で次のファイルを順に実行します(シードは何度実行しても同じ結果になります)。
   - `supabase/migrations/` のファイルを、ファイル名の順にすべて(テーブル・RLS・ストレージ)
     - `20261221000000_initial_schema.sql`
     - `20261222000000_quiz_question_slug.sql`(クイズの問題の識別子)
     - `20261223000000_cafes_source_rules.sql`(店舗:実在店舗は取得元必須などの制約)
     - `20261224000000_rename_brand_coffee_roads.sql`(記事などの旧アプリ名を COFFEE ROADS に置き換え)
     - `20261225000000_records_rules.sql`(記録:抽出器具の一覧・ハゼの時間・写真の保存先と容量・生豆名の重複防止)
     - `20261227000000_cafe_candidates.sql`(店舗:OpenStreetMap から集めたお店の候補。管理者だけが読み書きできる)
     - `20261227010000_cafes_verified.sql`(店舗:確認済みかどうか・OpenStreetMap の要素)
     - `20261228000000_remove_unverified_and_sample_cafes.sql`(店舗:未確認のお店とサンプルを削除)
     - `20261228010000_cafes_coffee_details.sql`(店舗:焙煎度・豆の産地・淹れ方・サービス)
   - `supabase/seeds/01_categories.sql`(図鑑・クイズのカテゴリ)
   - `supabase/seeds/02_articles.sql`・`03_articles.sql`(図鑑記事33本と関連記事)
   - `supabase/seeds/04_courses.sql`(学習コース10・レッスン30。記事の後に実行)
   - `supabase/seeds/05_quiz.sql`(クイズ81問。記事の後に実行)
   - `supabase/seeds/06_cafes.sql`(店舗:取得元を確認した実在店舗8件)
   - `supabase/seeds/07_cafes_more.sql`(店舗:取得元を確認した実在店舗の追加20件。06 の後に実行)
   - `supabase/seeds/08_cafes_coffee_details.sql`(店舗:取得元に書かれていた焙煎度・豆の産地・淹れ方・サービス。07 の後に実行)
   - Supabase CLI を使う場合は `supabase link` のあと `supabase db push` でも適用できます。
3. **Authentication > URL Configuration** で次を設定します。
   - Site URL:`http://localhost:3000`(本番では Vercel の URL)
   - Redirect URLs:`http://localhost:3000/auth/callback` と、本番の `https://<ドメイン>/auth/callback`
4. **Project Settings > API Keys** から Project URL と Publishable key を控えます。
5. (開発中のみ)Supabase の標準メール送信は1時間に数通までで、届かないこともあります。
   開発中は **Authentication > Sign In / Providers > Email** の **Confirm email** をオフにすると、
   登録後すぐにログインできます。

> **本番公開前に必ず:** Confirm email をオンに戻し、**Authentication > Emails > SMTP Settings** で
> Resend などの独自 SMTP を設定してください(標準の送信は本番利用を想定していません)。

### 店舗データと地図について

- 実在のお店は、各店の公式サイト、または県の観光連盟の記事で店名・住所を確かめたものだけを登録し、
  `source_name`・`source_url`・`source_checked_on` に取得元と確認日を残します(DB の制約で必須)。
  営業時間・定休日は変わりやすいため登録せず、画面では公式サイト・SNS を案内します。
- 地図は Leaflet + OpenStreetMap のタイル(API キー不要)。経路は Google マップの経路 URL を開きます(API キー不要)。
  OpenStreetMap のタイルは[利用ポリシー](https://operations.osmfoundation.org/policies/tiles/)の範囲で使います。
  利用者が増えたら、商用のタイル配信サービスへの切り替えを検討してください。
- カフェ検索に載せるのは、運営者が店名・住所を確かめたお店(`verified = true`)だけです。
  管理画面の「お店の候補」から作った下書きは「未確認」から始まり、確かめてから「確認済み」にして公開します。
- **ウェブと SNS で探す**:カフェのページで地域とことば(「＋自家焙煎」など)を選ぶと、Google・Google マップ・
  Instagram(ハッシュタグ/Google 経由)・X・TikTok・YouTube の検索ページを新しいタブで開きます(API キー不要)。
  お店の詳細ページにも、そのお店を Google・Google マップ・Instagram・X で調べるリンクがあります。
- **珈琲の細かい情報**:お店ごとの焙煎度・豆の産地・淹れ方・サービス(`roast_levels` などの列)。お店のページと、おすすめ・Google マップの結果に表示します。
  公式サイトなどの取得元に書かれていることだけを入れます(管理画面のお店の編集「珈琲の細かい情報」)。
- **あなたに合いそうなお店**:ログイン中の利用者のテイスティング記録から、総合評価の高い焙煎度・産地を読み取り、
  それを扱う確認済みのお店をおすすめします(記録はその利用者の画面でだけ使い、保存はしません)。
- **Google マップの結果**:環境変数 `GOOGLE_MAPS_API_KEY` を設定すると、「ウェブと SNS で探す」のことばで
  Google Places API (New) の Text Search を呼び、結果をアプリの中に表示します(ログインした利用者だけ)。
  Google の評価・コーヒーショップの分類・営業中で絞ったり、評価や口コミの多い順に並べたりでき、
  COFFEE ROADS に載せているお店には焙煎度などを重ねて表示します。未設定のあいだは「準備中」と表示します。
  利用規約により、Google の情報は保存もキャッシュもせず、Google 以外の地図には載せません。キーの作り方:
  1. [Google Cloud Console](https://console.cloud.google.com/) でプロジェクトを作り、請求先アカウントを設定する
  2. 「API とサービス」で **Places API (New)** を有効にする
  3. 「認証情報」で API キーを作り、「API の制限」で Places API (New) だけに絞る
  4. 「割り当て」で1日のリクエスト数の上限を決めておく(使いすぎの防止。1回の検索・ページ送りごとに1リクエスト)
  5. `.env.local` と Vercel の環境変数に `GOOGLE_MAPS_API_KEY` として設定する(`NEXT_PUBLIC_` は付けない)
- SQL Editor でお店のデータを直接変えたあとは、管理画面のお店の一覧で「お店の表示を最新にする」を押すと、すぐに反映されます。
- 緯度・経度は管理画面の「住所から位置を求める」で、国土地理院の住所検索から目安を入れられます。
- **お店の候補を集める**:管理画面の「お店の候補」(`/admin/cafes/candidates`)で県を選んで「候補を集める」を押すと、
  OpenStreetMap(Overpass API、キー不要)からカフェとコーヒー豆の店を取り込みます(チェーン店は除く)。
  住所は位置から国土地理院のデータで町名まで補います。候補は公開されません。公式サイトや SNS で確かめてから
  「下書きを作る」でお店の下書きにし、取得元を確かめたページに書き換えてから公開してください。
  データは © OpenStreetMap contributors(ODbL)です。

### 4. 環境変数

`.env.example` をコピーして `.env.local` を作り、値を設定します(`.env.local` はコミットされません)。

```bash
cp .env.example .env.local
```

| 変数 | 内容 |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase の Project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key(旧形式の anon key なら `NEXT_PUBLIC_SUPABASE_ANON_KEY`) |
| `NEXT_PUBLIC_SITE_URL` | サイトの URL(確認メールのリンク先に使用) |

環境変数が未設定でも公開ページは表示できます(ログイン・登録画面に案内が表示されます)。

### 5. 起動

```bash
npm run dev
```

http://localhost:3000 を開きます。

### 管理者にする

記事などのコンテンツ編集は `role = 'admin'` のユーザーだけが行えます。SQL Editor で設定します。
管理者になると、マイページの **管理画面** から図鑑記事(`/admin/articles`)と店舗(`/admin/cafes`)の追加・編集・公開・削除ができます。
コース・レッスン・クイズの問題の編集画面はまだありません(SQL で編集してください)。

```sql
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = 'you@example.com');
```

## コマンド

| コマンド | 内容 |
| --- | --- |
| `npm run dev` | 開発サーバー |
| `npm run build` | 本番ビルド |
| `npm run start` | 本番サーバー(ビルド後) |
| `npm run lint` | ESLint |
| `npm run typecheck` | ルート型生成 + TypeScript の型チェック |
| `npm run test:db` | マイグレーションと RLS のテスト(PGlite 上で実行。Supabase 不要) |

## デプロイ(Vercel)

1. Vercel で GitHub リポジトリをインポートします。
2. 上記の環境変数を Vercel の Environment Variables に設定します(`NEXT_PUBLIC_SITE_URL` は本番 URL)。
3. Supabase の Redirect URLs に本番の `/auth/callback` を追加します。

### 本番公開前のチェックリスト

- [ ] Supabase の **Confirm email** をオンに戻す
- [ ] **SMTP Settings** で独自 SMTP(Resend など)を設定する
- [ ] 動作確認用のテストアカウントを削除する(**Authentication > Users**)
- [ ] 管理者アカウントで、記事・店舗の管理画面を確認する
- [ ] 実在店舗の情報(店名・住所・取得元)を最終確認する
- [ ] Vercel の環境変数と、Supabase の Site URL・Redirect URLs を本番の URL にする
- [ ] `npm run build` が通ることを確認する

## まだできていないこと

- コース・レッスン・クイズの問題の管理画面(SQL で編集)
- 焙煎の温度変化のグラフ(`roasting_curve_points` テーブルは用意済み)
- 好みに合う豆の提案、生豆・在庫・販売の管理、出店記録などの将来機能(設計書の「将来の拡張」を参照)

## 写真について

ホームのビジュアルは現在 SVG で描いた「コーヒーベルト」の図版です(`src/components/home/hero-visual.tsx`)。
写真素材を用意したら `public/images/` に置き、`next/image` で差し替えてください。

### 記録に添える写真

テイスティングノート・抽出レシピ・焙煎記録の写真は、Supabase Storage の非公開バケット `user-photos` に
`<ユーザーID>/<種類>/<ランダムな名前>` で保存し、本人だけが署名付き URL(1時間有効)で表示します。
ブラウザで長辺 1600px の JPEG に縮小してから送るため、通常のスマートフォンの写真でも上限内に収まります。
上限はサーバー側で 4MB(Server Action の受信上限 `next.config.ts` の `bodySizeLimit: "4.4mb"` と、
Vercel の 4.5MB の制限に合わせています)、バケット側で 5MB・JPEG/PNG/WebP のみです。
