# COFFEE ROADS 設計書(旧称 HITOTOKI)

開発指示書(2026-12-21)に基づく設計。実装の進行に合わせて更新する。

## 0. ブランドとデザイン

- 名前:COFFEE ROADS。コピー「一杯の珈琲が、人生を変える一瞬になる。」/ Every cup has a road.
- 方向性「旅する地図帳」:産地(コーヒーベルト)から一杯までの道のりを、路線図・駅・等高線・経緯線・切符のモチーフで表す。
- 色(`globals.css` の `@theme`):生成りの紙(ivory / paper / cream)、焙煎の濃い茶(coffee)、差し色のテラコッタ、補助のオリーブ。
- 書体:日本語見出しは Noto Serif JP、英字の大見出し(ロゴ・ブランドの英字サブコピー)と数字は Barlow Condensed、小さなラベルは IBM Plex Mono、本文は Noto Sans JP。
- 見出し・ラベル・案内の文言はすべて日本語にする(利用者が迷わないように)。順番に意味のない項目(メニュー・カテゴリ・カードなど)には番号を付けない。
- ロゴのマークは珈琲豆(中央の溝を、産地から一杯へ続く曲がった道に見立てる)。
- ホームの図版は「コーヒーベルト」の地図。陸地は点の並び(大まかな輪郭で、正確な海岸線ではない)、北緯25度〜南緯25度の帯、主な産地から日本への道のりを、日本語の注記と凡例つきで描く。

## 1. 技術構成

| 領域 | 採用 | 備考 |
| --- | --- | --- |
| フレームワーク | Next.js 16.5(App Router, Turbopack) | `cacheComponents` / `partialPrefetching` 有効 |
| UI | React 19.3 / Tailwind CSS v4 | デザイントークンは `src/app/globals.css` の `@theme` |
| 言語 | TypeScript(strict) | `any` 禁止。DB 型は `src/types/database.ts` |
| DB / 認証 / 画像 | Supabase(PostgreSQL, Auth, Storage) | `@supabase/ssr` で Cookie セッション |
| 入力検証 | zod v4 | サーバー側(Server Action)で必ず検証 |
| ホスティング | Vercel | 環境変数は Vercel 側で設定 |

### Next.js 16 で注意する点

- `middleware.ts` は `proxy.ts` に名称変更済み。セッション更新とログイン必須ページの振り分けは `src/proxy.ts`。
- Cache Components 有効時、`cookies()` / `searchParams` を読むコンポーネントは `<Suspense>` の内側に置く。
  ページの外枠は静的に事前描画され、ログイン状態に依存する部分だけがストリーミングされる。
- `error.tsx` の props は `{ error: unknown, retry }`。

## 2. ディレクトリ構成

```
src/
  app/
    (auth)/            ログイン・新規登録と認証 Server Action
    auth/callback/     確認メールのリンク先(コード交換)
    learn/             学ぶ(図鑑・コース)        … PHASE 2
    quiz/              クイズ                      … PHASE 3
    cafes/             カフェ・ロースター検索      … PHASE 4
    mypage/            マイページ・記録            … PHASE 5–6
      tasting/ recipes/ roasting/   (PHASE 5 で追加)
    admin/             コンテンツ管理画面(管理者のみ。PHASE 2 以降)
  components/
    ui/                再利用する UI 部品(Button, FormField, Notice など)
    layout/            ヘッダー・下部ナビ・フッター
    brand/             ロゴ
    home/ learn/ ...   機能ごとのコンポーネント
  lib/
    supabase/          クライアント生成・環境変数・proxy 用セッション更新
    auth/              DAL(getCurrentUser / requireUser)、エラーメッセージ
    validation/        zod スキーマ
    navigation.ts      ナビゲーション定義
  types/database.ts    DB 型定義
supabase/
  migrations/          スキーマ(SQL)
  seeds/               初期データ(カテゴリ・図鑑記事・コース。番号順に実行)
  tests/               PGlite によるスキーマ・RLS テスト
```

## 3. データベース設計

全テーブルを `supabase/migrations/20261221000000_initial_schema.sql` で定義済み。
全テーブルに主キー・外部キー・`created_at` / `updated_at`(更新トリガー)を設定し、RLS を有効化している。

### テーブル一覧

| 区分 | テーブル | 内容 |
| --- | --- | --- |
| ユーザー | `profiles` | 表示名・自己紹介・`role`(user / admin)。サインアップ時にトリガーで作成 |
| 図鑑 | `coffee_categories` | 11カテゴリ |
| | `coffee_articles` | 記事(Markdown 本文、level 1–5、tags、典拠 `sources`、`search_text` に部分一致索引) |
| | `coffee_article_relations` | 編集者が選ぶ関連記事 |
| コース | `coffee_courses` / `coffee_lessons` | テーマ・レベル・推奨順序、レッスン順序 |
| 学習記録 | `user_lesson_progress` | レッスン進捗(`last_viewed_at` で「前回の続き」) |
| | `user_learned_articles` / `user_favorite_articles` | 学習済み・お気に入り |
| クイズ | `quiz_categories` / `quiz_questions` / `quiz_options` | 4択・○×、難易度3段階 |
| | `quiz_attempts` / `quiz_answers` | 挑戦と回答(正答率・苦手分析の元データ) |
| 店舗 | `cafes` / `user_favorite_cafes` | 4県限定。取得元 `source_name` 必須、`is_sample` でサンプルを区別。実在店舗は `source_url`・`source_checked_on` も必須(制約)、種別は4種、緯度・経度は両方そろえる |
| 記録 | `tasting_notes` | 5段階評価7項目、写真、キーワード検索 |
| | `brewing_recipes` / `brewing_recipe_pours` | 抽出比率 `brew_ratio` を自動計算、注湯ごとの湯量は子テーブル |
| | `green_beans` | 豆ごとの記録管理(将来の仕入れ・在庫管理の起点) |
| | `roasting_records` / `roasting_curve_points` | 重量減少率 `weight_loss_pct` を自動計算、焙煎曲線用の時系列 |

### 自動計算(生成列)

- 抽出比率:`brew_ratio = round(water_g / dose_g, 1)`(15g・240g → 16.0 → 「1:16」と表示)
- 重量減少率:`weight_loss_pct = round((焙煎前 − 焙煎後) ÷ 焙煎前 × 100, 1)`

### セキュリティ(RLS)

- 公開コンテンツ:公開済み(`status = 'published'`)は誰でも閲覧可。追加・更新・削除は管理者のみ。
- 個人記録:本人(`auth.uid() = user_id`)のみ閲覧・操作可。匿名ロールには権限自体を付与しない。
- `profiles.role` は列権限で本人による変更を禁止。
- クイズの正解 `quiz_options.is_correct` は列権限で閲覧不可。判定と記録は
  `answer_quiz_question()`(security definer)経由のみで、回答の改ざんを防ぐ。
- 出題はアプリ側で行う:公開中の問題(正解・解説を除く)をキャッシュし、条件で絞ってランダムに選ぶ。
  4択の選択肢は毎回並べ替える。ログイン中は最初の回答で `quiz_attempts` を作り、回答ごとに記録する。
  正答率・苦手カテゴリ(3問以上回答し正答率80%未満、低い順に2つ)・再挑戦の対象(最後の回答が不正解の問題)は
  `quiz_answers` から集計する。
- 店舗:公開中の店舗をまとめてキャッシュし(タグ `cafes`)、キーワード・県・市区町村・種類の絞り込みはアプリ側で行う。
  地図は Leaflet + OpenStreetMap、経路は Google マップの経路 URL。営業時間は実在店舗では登録しない。
- ストレージ:`user-photos`(非公開、`<user_id>/` 配下のみ本人が操作)、`content-images`(公開、管理者のみ書き込み)。

検証は `npm run test:db`(PGlite 上でマイグレーションを適用し、35 項目の RLS 等を確認)。

### 将来の拡張

指示書 10 章の機能は、次のようにテーブルを追加する想定(既存テーブルの変更は最小限):

- 生豆の仕入れ・在庫:`green_bean_purchases`, `inventory_movements`(`green_beans` に紐づけ)
- 商品・販売:`products`, `market_events`(マルシェ出店), `sales`
- 焙煎グラフ:`roasting_curve_points` を描画するだけで追加可能
- AI 学習サポート・レシピ提案:記録テーブルを入力として利用(OpenAI API はサーバー側のみで呼ぶ)

## 4. フェーズ計画

| フェーズ | 内容 | 状態 |
| --- | --- | --- |
| PHASE 1 | 基盤:DB 設計、Supabase 接続、認証、共通レイアウト、ブランドデザイン、ホーム | 完了 |
| PHASE 2 | 図鑑・カテゴリ・検索・記事詳細・学習コース・進捗・管理画面(記事) | 完了(コース・レッスンの管理画面は未実装) |
| PHASE 3 | クイズ(出題・正誤判定・解説・履歴・正答率・苦手分析・再挑戦) | 完了(問題の管理画面は未実装) |
| PHASE 4 | カフェ・ロースター検索(一覧・地図・エリア/店名検索・詳細・お気に入り・経路・管理画面) | 完了(店舗の管理画面は、管理者アカウントでの画面確認待ち) |
| PHASE 5 | テイスティングノート・抽出レシピ・焙煎ラボ(登録・編集・削除・写真・並べ替え・検索・お気に入り・複製・比率計算・重量減少率・焙煎条件の比較) | 完了 |
| PHASE 6 | マイページ統合(これまでの道のり・各記録の件数・最近の記録)・全画面の動作確認・スマートフォン対応・エラー画面・ビルド確認・README | 完了(管理画面の管理者アカウントでの確認と、本番公開前の作業は README のチェックリストを参照) |
