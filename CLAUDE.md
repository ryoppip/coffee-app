# CLAUDE.md

このファイルは、このリポジトリで作業する Claude Code 向けのガイドです。

@AGENTS.md

## プロジェクト概要

COFFEE ROADS(コーヒーロード)— 珈琲の学習・記録・探求のための Web アプリ(旧称 HITOTOKI)。
ブランドコピー「一杯の珈琲が、人生を変える一瞬になる。」/ 英字サブコピー「Every cup has a road.」
デザインの方向性は「旅する地図帳」(産地から一杯までの道のり。路線図・等高線・経緯線のモチーフ)。
設計・DB・フェーズ計画は [docs/design.md](docs/design.md)、環境構築は [README.md](README.md)。

## 技術スタック

- Next.js 16.5(App Router, Cache Components 有効)/ React 19 / TypeScript strict / Tailwind CSS v4
- Supabase(PostgreSQL, Auth, Storage)/ `@supabase/ssr` / zod v4
- デプロイ先:Vercel

## 開発コマンド

- `npm run dev` / `npm run build` / `npm run lint` / `npm run typecheck`
- `npm run test:db` — マイグレーションと RLS を PGlite で検証(Supabase 不要)

## 実装ルール

- Next.js 16 は学習データと API が異なる。書く前に `node_modules/next/dist/docs/` の該当ページを読む
  (例:`middleware` → `proxy`、`error.tsx` は `{ error: unknown, retry }`)。
- `cookies()` / `searchParams` を読むコンポーネントは `<Suspense>` の内側に置く。
- 認証は `src/lib/auth/dal.ts`(`getCurrentUser` / `requireUser`)を使う。Server Action 内でも必ず本人確認する。
- DB を変更するときは `supabase/migrations/` に新しい SQL を追加し、`src/types/database.ts` と
  `supabase/tests/schema.test.mjs` も更新する。RLS は必ず設定する。
- `any` は使わない。秘密情報は環境変数のみ(`.env.local`、コミットしない)。
- デザインは `globals.css` の `@theme` のトークン(ivory / paper / cream / beige / coffee / terracotta / olive / ink / line)だけを使う。
  差し色はテラコッタ(道しるべ・現在地・強調)、オリーブは補助。書体は明朝(日本語見出し)・Barlow Condensed(英字の大見出し `.heading-display`・数字)・
  IBM Plex Mono(数字・小さなラベル `.eyebrow`)。余白を広く、影は控えめに。UI の文言はブランドの語り口(穏やかで丁寧)に揃える。
  見出し・ラベル・案内の文言は日本語で書く(英字はロゴとブランドの英字サブコピーだけ)。順番に意味のない項目に 01・02 などの番号を付けない。
- 機能しないボタンやリンクを残さない。未実装の機能は「準備中」と明示し、完成したと報告しない。
- 実在店舗の情報・営業時間を捏造しない(`cafes.source_name` に取得元を必ず記録)。

## Git 運用ルール

- **コードを変更するたびに、コミットして GitHub にプッシュすること。**
  - 1つのまとまった変更(機能追加・修正など)が終わるごとに `git add` → `git commit` → `git push` を行う。
  - この指示により、プッシュの都度ユーザーに確認を取る必要はない。
- コミットメッセージは変更内容が分かるように簡潔に書く(日本語可)。
- `.env`、認証情報、APIキーなどの機密情報はコミットしない。必要に応じて `.gitignore` に追加する。
- `git push --force` や履歴の書き換えなど破壊的な操作は、ユーザーの明示的な指示がない限り行わない。
- プッシュに失敗した場合(リモート未設定・競合など)は、勝手に解決を強行せず、状況をユーザーに報告する。

## 環境

- OS: Windows 11
- 作業ディレクトリ: `c:\dev\coffee-app`
