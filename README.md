# COFFEE ROADS

> 一杯の珈琲が、人生を変える一瞬になる。
> Every cup has a road.

(旧称 HITOTOKI)

珈琲を学び、味わいを記録し、焙煎と抽出を探求するための Web アプリケーションです。

- 技術構成:Next.js 16(App Router)/ React 19 / TypeScript / Tailwind CSS v4 / Supabase
- 設計・フェーズ計画:[docs/design.md](docs/design.md)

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
   - `supabase/seeds/01_categories.sql`(図鑑・クイズのカテゴリ)
   - `supabase/seeds/02_articles.sql`・`03_articles.sql`(図鑑記事33本と関連記事)
   - `supabase/seeds/04_courses.sql`(学習コース10・レッスン30。記事の後に実行)
   - `supabase/seeds/05_quiz.sql`(クイズ81問。記事の後に実行)
   - `supabase/seeds/06_cafes.sql`(店舗:サンプル8件と、取得元を確認した実在店舗8件)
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
- `is_sample = true` のお店は画面確認用の架空の店舗です(店名に「(サンプル)」、番地なし)。
- 地図は Leaflet + OpenStreetMap のタイル(API キー不要)。経路は Google マップの経路 URL を開きます(API キー不要)。
  OpenStreetMap のタイルは[利用ポリシー](https://operations.osmfoundation.org/policies/tiles/)の範囲で使います。
  利用者が増えたら、商用のタイル配信サービスへの切り替えを検討してください。
- 緯度・経度は管理画面の「住所から位置を求める」で、国土地理院の住所検索から目安を入れられます。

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
管理者になると、マイページから **コンテンツ管理**(`/admin/articles`)を開き、図鑑記事の追加・編集・公開・削除ができます。
コースとレッスンの編集画面はまだありません(SQL で編集してください)。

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

## 写真について

ホームのビジュアルは現在 SVG で描いた「コーヒーベルト」の図版です(`src/components/home/hero-visual.tsx`)。
写真素材を用意したら `public/images/` に置き、`next/image` で差し替えてください。

### 記録に添える写真

テイスティングノート・抽出レシピ・焙煎記録の写真は、Supabase Storage の非公開バケット `user-photos` に
`<ユーザーID>/<種類>/<ランダムな名前>` で保存し、本人だけが署名付き URL(1時間有効)で表示します。
ブラウザで長辺 1600px の JPEG に縮小してから送るため、通常のスマートフォンの写真でも上限内に収まります。
上限はサーバー側で 4MB(Server Action の受信上限 `next.config.ts` の `bodySizeLimit: "4.4mb"` と、
Vercel の 4.5MB の制限に合わせています)、バケット側で 5MB・JPEG/PNG/WebP のみです。
