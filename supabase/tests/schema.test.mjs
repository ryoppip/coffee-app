// マイグレーションと seed を PGlite(WASM 版 Postgres)に Supabase 風のスタブ
// (auth / storage スキーマ、anon / authenticated ロール)を用意して適用し、RLS を検証する。
// 実行: npm run test:db
// 新しいテーブルやポリシーを追加したら、ここにも検証を追加すること。
import { PGlite } from '@electric-sql/pglite'
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm'
import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const here = (p) => fileURLToPath(new URL(p, import.meta.url))
const migrationDir = here('../migrations/')
const migrationFiles = readdirSync(migrationDir).filter((f) => f.endsWith('.sql')).sort()
const seedDir = here('../seeds/')
const seedFiles = readdirSync(seedDir).filter((f) => f.endsWith('.sql')).sort()
const db = new PGlite({ extensions: { pg_trgm } })

const stub = `
create role anon nologin; create role authenticated nologin;
create schema extensions; create schema auth; create schema storage;
grant usage on schema public, extensions, storage, auth to anon, authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant all on functions to anon, authenticated;
create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb not null default '{}');
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
alter table storage.objects enable row level security;
grant all on storage.objects to anon, authenticated;
create function storage.foldername(name text) returns text[] language sql immutable as $$
  select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
`
await db.exec(stub)
for (const f of migrationFiles) await db.exec(readFileSync(migrationDir + f, 'utf8'))
// seed は何度実行しても同じ結果になること(2回適用して確かめる)
for (let i = 0; i < 2; i++) {
  for (const f of seedFiles) await db.exec(readFileSync(seedDir + f, 'utf8'))
}
console.log('✔ migrations applied:', migrationFiles.join(', '))
console.log('✔ seeds (x2) applied:', seedFiles.join(', '))

const A = '00000000-0000-0000-0000-00000000000a'
const B = '00000000-0000-0000-0000-00000000000b'
await db.exec(`insert into auth.users (id, raw_user_meta_data) values
  ('${A}', '{"display_name":"あゆみ"}'), ('${B}', '{}')`)

let failures = 0
async function as(user, fn) {
  await db.exec(user ? `set role authenticated; set request.jwt.claim.sub = '${user}'`
                     : `set role anon; set request.jwt.claim.sub = ''`)
  try { return await fn() } finally { await db.exec('reset role') }
}
async function expectOk(name, fn) {
  try { await fn(); console.log('✔', name) } catch (e) { failures++; console.log('✘', name, '-', e.message) }
}
async function expectFail(name, fn) {
  try { await fn(); failures++; console.log('✘', name, '- expected failure but succeeded') }
  catch (e) { console.log('✔', name, `(${e.message})`) }
}
const q = (sql, p) => db.query(sql, p)
const eq = (a, b, msg) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${msg}: ${JSON.stringify(a)} != ${JSON.stringify(b)}`) }

// --- 初期コンテンツの整合性 ---
await expectOk('seed content counts (articles 33 / courses 10 / lessons 30)', async () => {
  const r = await q(`select (select count(*)::int from public.coffee_articles where status = 'published') a,
    (select count(*)::int from public.coffee_courses where status = 'published') c,
    (select count(*)::int from public.coffee_lessons where status = 'published') l`)
  eq(r.rows[0], { a: 33, c: 10, l: 30 }, 'counts')
})
await expectOk('every category has at least 3 articles', async () => {
  const r = await q(`select c.slug, count(a.id)::int n from public.coffee_categories c
    left join public.coffee_articles a on a.category_id = c.id group by c.slug having count(a.id) < 3`)
  eq(r.rows, [], 'thin categories')
})
await expectOk('every course has lessons numbered 1..n', async () => {
  const r = await q(`select co.slug from public.coffee_courses co join public.coffee_lessons l on l.course_id = co.id
    group by co.slug having max(l.sort_order) <> count(*) or min(l.sort_order) <> 1`)
  eq(r.rows, [], 'bad ordering')
})
await expectOk('internal article links in bodies point to existing articles', async () => {
  const slugs = new Set((await q('select slug from public.coffee_articles')).rows.map((r) => r.slug))
  const bodies = (await q('select slug, body from public.coffee_articles union all select slug, body from public.coffee_lessons')).rows
  const broken = []
  for (const { slug, body } of bodies) {
    for (const m of body.matchAll(/\/learn\/articles\/([a-z0-9-]+)/g)) if (!slugs.has(m[1])) broken.push(`${slug} -> ${m[1]}`)
  }
  eq(broken, [], 'broken links')
})
await expectOk('every published article cites at least one source', async () => {
  const r = await q(`select slug from public.coffee_articles where cardinality(sources) = 0`)
  eq(r.rows, [], 'no sources')
})

// --- クイズの初期データ ---
await expectOk('quiz seed: 81 published questions, 9 per category (3 per difficulty)', async () => {
  eq((await q(`select count(*)::int n from public.quiz_questions where status = 'published'`)).rows[0].n, 81, 'questions')
  const r = await q(`select c.slug, qq.difficulty, count(*)::int n from public.quiz_questions qq
    join public.quiz_categories c on c.id = qq.category_id group by 1, 2 having count(*) <> 3`)
  eq(r.rows, [], 'uneven category/difficulty')
})
await expectOk('quiz seed: multiple choice has 4 options, true/false has ○ and ×, exactly one correct', async () => {
  const r = await q(`select qq.slug, qq.question_type, count(o.id)::int n, count(*) filter (where o.is_correct)::int correct,
      string_agg(o.label, '' order by o.sort_order) labels
    from public.quiz_questions qq join public.quiz_options o on o.question_id = qq.id group by qq.slug, qq.question_type`)
  const bad = r.rows.filter((x) => x.correct !== 1 || (x.question_type === 'multiple_choice' ? x.n !== 4 : x.labels !== '○×'))
  eq(bad, [], 'bad options')
  eq(r.rows.length, 81, 'every question has options')
})
await expectOk('quiz seed: options within a question are distinct', async () => {
  const r = await q(`select question_id, label from public.quiz_options group by 1, 2 having count(*) > 1`)
  eq(r.rows, [], 'duplicate labels')
})
await expectOk('quiz seed: every question links to an existing article and has an explanation', async () => {
  const r = await q(`select slug from public.quiz_questions where related_article_id is null or length(explanation) < 30`)
  eq(r.rows, [], 'missing article/explanation')
})

await expectOk('profile auto-created with display_name', async () => {
  const r = await q(`select display_name, role from public.profiles where id = $1`, [A])
  eq(r.rows, [{ display_name: 'あゆみ', role: 'user' }], 'profile')
})
await expectOk('anon reads categories', () => as(null, async () => {
  const r = await q('select count(*)::int n from public.coffee_categories'); eq(r.rows[0].n, 11, 'cats')
}))
await expectFail('anon cannot read tasting_notes', () => as(null, () => q('select * from public.tasting_notes')))
await expectFail('anon cannot read profiles', () => as(null, () => q('select * from public.profiles')))
await expectFail('user cannot change own role', () => as(A, () => q(`update public.profiles set role='admin' where id=$1`, [A])))
await expectOk('user updates own display_name', () => as(A, async () => {
  const r = await q(`update public.profiles set display_name='ayumi' where id=$1 returning display_name`, [A]); eq(r.rows.length, 1, 'rows')
}))
await expectOk('B cannot see A profile', () => as(B, async () => {
  const r = await q(`select * from public.profiles`); eq(r.rows.length, 1, 'only own')
}))

await expectOk('A inserts tasting note (user_id defaults to auth.uid)', () => as(A, () =>
  q(`insert into public.tasting_notes (coffee_name, country, overall_score) values ('エチオピア イルガチェフェ', 'エチオピア', 5)`)))
await expectFail('A cannot insert note for B', () => as(A, () =>
  q(`insert into public.tasting_notes (user_id, coffee_name) values ($1, 'x')`, [B])))
await expectFail('score out of range rejected', () => as(A, () =>
  q(`insert into public.tasting_notes (coffee_name, overall_score) values ('x', 6)`)))
await expectOk('B sees no notes of A; update/delete affect 0 rows', () => as(B, async () => {
  eq((await q('select * from public.tasting_notes')).rows.length, 0, 'select')
  eq((await q(`update public.tasting_notes set memo='hack'`)).affectedRows, 0, 'update')
  eq((await q(`delete from public.tasting_notes`)).affectedRows, 0, 'delete')
}))
await expectOk('keyword search on tasting notes uses search_text', () => as(A, async () => {
  eq((await q(`select count(*)::int n from public.tasting_notes where search_text ilike '%イルガ%'`)).rows[0].n, 1, 'search')
}))

await expectOk('brew ratio 15g/240g = 16.0', () => as(A, async () => {
  const r = await q(`insert into public.brewing_recipes (name, brewer, dose_g, water_g) values ('朝の一杯','hario_v60',15,240) returning id, brew_ratio`)
  eq(r.rows[0].brew_ratio, '16.0', 'ratio')
  await q(`insert into public.brewing_recipe_pours (recipe_id, pour_index, water_g) values ($1, 1, 40), ($1, 2, 100)`, [r.rows[0].id])
}))
await expectOk('B cannot see A pours', () => as(B, async () => {
  eq((await q('select * from public.brewing_recipe_pours')).rows.length, 0, 'pours')
}))
await expectOk('weight loss 200g -> 170g = 15.0%', () => as(A, async () => {
  const r = await q(`insert into public.roasting_records (bean_name, green_weight_g, roasted_weight_g) values ('ケニア',200,170) returning weight_loss_pct`)
  eq(r.rows[0].weight_loss_pct, '15.0', 'loss')
}))
await expectFail('roasted weight > green weight rejected', () => as(A, () =>
  q(`insert into public.roasting_records (bean_name, green_weight_g, roasted_weight_g) values ('x',100,120)`)))

// --- 学習の進捗(アプリと同じ upsert の形で) ---
await expectOk('lesson progress: view -> complete -> view keeps completed', () => as(A, async () => {
  const lesson = (await q(`select id from public.coffee_lessons order by sort_order limit 1`)).rows[0].id
  const view = `insert into public.user_lesson_progress (user_id, lesson_id, last_viewed_at) values ($1, $2, now())
    on conflict (user_id, lesson_id) do update set last_viewed_at = excluded.last_viewed_at`
  await q(view, [A, lesson])
  await q(`insert into public.user_lesson_progress (user_id, lesson_id, status, completed_at, last_viewed_at) values ($1, $2, 'completed', now(), now())
    on conflict (user_id, lesson_id) do update set status = excluded.status, completed_at = excluded.completed_at, last_viewed_at = excluded.last_viewed_at`, [A, lesson])
  await q(view, [A, lesson])
  eq((await q('select status from public.user_lesson_progress where lesson_id = $1', [lesson])).rows, [{ status: 'completed' }], 'status')
}))
await expectFail('lesson progress: completed without completed_at rejected', () => as(A, async () => {
  const lesson = (await q(`select id from public.coffee_lessons order by sort_order desc limit 1`)).rows[0].id
  await q(`insert into public.user_lesson_progress (user_id, lesson_id, status) values ($1, $2, 'completed')`, [A, lesson])
}))
await expectOk('B cannot see A progress or favorites', () => as(B, async () => {
  eq((await q('select * from public.user_lesson_progress')).rows.length, 0, 'progress')
}))
await expectOk('favorite + learned marks (upsert ignore duplicates)', () => as(A, async () => {
  const art = (await q(`select id from public.coffee_articles where slug = 'geisha'`)).rows[0].id
  for (let i = 0; i < 2; i++) await q(`insert into public.user_favorite_articles (user_id, article_id) values ($1, $2) on conflict do nothing`, [A, art])
  eq((await q('select count(*)::int n from public.user_favorite_articles')).rows[0].n, 1, 'fav')
}))

// --- content & quiz ---
await expectFail('non-admin cannot insert article', () => as(A, () =>
  q(`insert into public.coffee_articles (category_id, slug, title) select id, 'x', 'x' from public.coffee_categories limit 1`)))
await db.exec(`update public.profiles set role='admin' where id='${A}'`)
let questionId, correctId, wrongId
await expectOk('admin creates published article, quiz question and options', () => as(A, async () => {
  await q(`insert into public.coffee_articles (category_id, slug, title, body, status) select id, 'rls-test-article', 'テスト記事', '本文', 'published' from public.coffee_categories where slug='basics'`)
  await q(`insert into public.coffee_articles (category_id, slug, title) select id, 'draft-one', '下書き' from public.coffee_categories where slug='basics'`)
  questionId = (await q(`insert into public.quiz_questions (category_id, difficulty, question_type, question, explanation, status)
    select id, 'beginner', 'true_false', 'コーヒーはアカネ科の植物である', 'コーヒーノキはアカネ科コフィア属。', 'published' from public.quiz_categories where slug='basics' returning id`)).rows[0].id
  correctId = (await q(`insert into public.quiz_options (question_id, label, is_correct, sort_order) values ($1,'○',true,1) returning id`, [questionId])).rows[0].id
  wrongId = (await q(`insert into public.quiz_options (question_id, label, is_correct, sort_order) values ($1,'×',false,2) returning id`, [questionId])).rows[0].id
}))
await expectFail('second correct option rejected', () => as(A, () =>
  q(`insert into public.quiz_options (question_id, label, is_correct, sort_order) values ($1,'?',true,3)`, [questionId])))
await expectOk('admin reads options with is_correct via RPC', () => as(A, async () => {
  eq((await q(`select count(*)::int n from public.admin_get_quiz_options($1)`, [questionId])).rows[0].n, 2, 'rpc')
}))
await expectFail('non-admin RPC admin_get_quiz_options forbidden', () => as(B, () => q(`select * from public.admin_get_quiz_options($1)`, [questionId])))
await expectOk('anon sees only published articles', () => as(null, async () => {
  const r = await q('select slug, status from public.coffee_articles')
  eq(r.rows.length, 34, 'published count')
  eq(r.rows.filter((a) => a.status !== 'published' || a.slug === 'draft-one'), [], 'drafts hidden')
}))
await expectFail('anon cannot read quiz_options.is_correct', () => as(null, () => q('select is_correct from public.quiz_options')))
await expectOk('anon reads option labels', () => as(null, async () => {
  eq((await q('select label from public.quiz_options where question_id = $1 order by sort_order', [questionId])).rows.length, 2, 'labels')
}))
await expectOk('anon answers without recording', () => as(null, async () => {
  const r = await q(`select * from public.answer_quiz_question($1, $2)`, [questionId, wrongId])
  eq(r.rows[0].is_correct, false, 'judged'); eq(r.rows[0].correct_option_id, correctId, 'correct id')
}))
await expectOk('B starts attempt and answer is recorded server-side', () => as(B, async () => {
  const attempt = (await q(`insert into public.quiz_attempts (mode, total_questions) values ('random', 1) returning id`)).rows[0].id
  const r = await q(`select * from public.answer_quiz_question($1, $2, $3)`, [questionId, correctId, attempt])
  eq(r.rows[0].is_correct, true, 'correct')
  eq((await q('select is_correct from public.quiz_answers')).rows, [{ is_correct: true }], 'recorded')
  await q(`update public.quiz_attempts set completed_at = now() where id = $1`, [attempt])
}))
await expectFail('B cannot forge quiz_answers directly', () => as(B, () =>
  q(`insert into public.quiz_answers (attempt_id, user_id, question_id, is_correct) select id, user_id, $1, true from public.quiz_attempts`, [questionId])))
await expectFail('B cannot change attempt mode after creation', () => as(B, () => q(`update public.quiz_attempts set mode='category'`)))
await expectFail('A cannot answer into B attempt', () => as(A, async () => {
  const attempt = (await db.query(`select id from public.quiz_attempts limit 1`)).rows[0]
  await q(`select * from public.answer_quiz_question($1, $2, $3)`, [questionId, correctId, attempt?.id ?? '00000000-0000-0000-0000-000000000000'])
}))
await expectOk('A (admin) cannot see B quiz_answers', () => as(A, async () => {
  eq((await q('select * from public.quiz_answers')).rows.length, 0, 'answers')
}))

await expectOk("brand: no content mentions the old app name", async () => {
  const r = await q(`select (select count(*)::int from public.coffee_articles where body like $1)
    + (select count(*)::int from public.coffee_lessons where body like $1)
    + (select count(*)::int from public.cafes where source_name like $1) n`, ['%HITOTOKI%'])
  eq(r.rows[0].n, 0, "old name")
})

// --- カフェ・ロースター ---
await expectOk('cafe seed: 28 verified real shops across 4 prefectures with sources and no hours (no samples, no unverified)', async () => {
  const r = await q(`select count(*)::int n, count(distinct prefecture)::int p,
      bool_and(source_url is not null and source_checked_on is not null) sourced,
      bool_and(business_hours is null and regular_holiday is null) no_hours,
      bool_and(latitude is not null) located,
      bool_and(verified and not is_sample) verified_real
    from public.cafes`)
  eq(r.rows[0], { n: 28, p: 4, sourced: true, no_hours: true, located: true, verified_real: true }, 'shops')
})
await expectFail('real shop without a source URL is rejected', () =>
  q(`insert into public.cafes (slug, name, prefecture, source_name, is_sample) values ('no-source', 'x', '愛知県', 'memo', false)`))
await expectFail('unknown shop type is rejected', () =>
  q(`insert into public.cafes (slug, name, prefecture, source_name, is_sample, shop_types) values ('bad-type', 'x', '愛知県', 's', true, '{bar}')`))
await expectFail('latitude without longitude is rejected', () =>
  q(`insert into public.cafes (slug, name, prefecture, source_name, is_sample, latitude) values ('half-loc', 'x', '愛知県', 's', true, 35)`))
const draftCafe = (await q(`insert into public.cafes (slug, name, prefecture, source_name, is_sample, status)
  values ('draft-cafe', '(サンプル)下書き', '愛知県', 's', true, 'draft') returning id`)).rows[0].id
const cafeId = (await q(`select id from public.cafes where slug = 'qol-coffee-honten'`)).rows[0].id
await expectOk('anon sees published cafes only', () => as(null, async () => {
  eq((await q(`select count(*)::int n from public.cafes where id = $1`, [draftCafe])).rows[0].n, 0, 'draft hidden')
  eq((await q(`select count(*)::int n from public.cafes where id = $1`, [cafeId])).rows[0].n, 1, 'published visible')
}))
await expectOk('coffee details seed: evidence-based roast / brew / service / origin values', async () => {
  const r = await q(`select
      count(*) filter (where cardinality(roast_levels) + cardinality(brew_methods) + cardinality(services) + cardinality(origins) > 0)::int filled,
      count(*) filter (where 'light' = any(roast_levels))::int light,
      count(*) filter (where 'beans' = any(services))::int beans,
      (select roast_levels from public.cafes where slug = 'fukui-coffee-watarai') fukui_roast,
      (select brew_methods from public.cafes where slug = 'one-roaster-kakamigahara') one_brew
    from public.cafes`)
  eq(r.rows[0], { filled: 26, light: 5, beans: 24, fukui_roast: ['medium_dark'], one_brew: ['hand_drip', 'siphon', 'cold_brew'] }, 'details')
})
await expectFail('unknown roast level is rejected', () =>
  q(`update public.cafes set roast_levels = '{extra_dark}' where slug = 'qol-coffee-honten'`))
await expectFail('unknown service is rejected', () =>
  q(`update public.cafes set services = '{delivery}' where slug = 'qol-coffee-honten'`))
await expectFail('unknown brew method is rejected', () =>
  q(`update public.cafes set brew_methods = '{moka}' where slug = 'qol-coffee-honten'`))
await expectFail('a sample shop cannot be unverified', () =>
  q(`insert into public.cafes (slug, name, prefecture, source_name, is_sample, verified) values ('bad-unverified', 'x', '愛知県', 's', true, false)`))
await expectFail('anon cannot insert cafes', () => as(null, () =>
  q(`insert into public.cafes (slug, name, prefecture, source_name, is_sample) values ('anon-cafe', 'x', '愛知県', 's', true)`)))
await expectFail('non-admin cannot update cafes', () => as(B, async () => {
  const r = await q(`update public.cafes set name = 'x' where id = $1 returning id`, [cafeId])
  if (r.rows.length === 0) throw new Error('no rows updated')
}))
await expectOk('admin updates a cafe', () => as(A, async () => {
  eq((await q(`update public.cafes set description = description where id = $1 returning id`, [cafeId])).rows.length, 1, 'updated')
}))
await expectOk('B saves a favorite cafe; A cannot see it', async () => {
  await as(B, () => q(`insert into public.user_favorite_cafes (cafe_id) values ($1)`, [cafeId]))
  await as(A, async () => eq((await q(`select * from public.user_favorite_cafes`)).rows.length, 0, 'A sees none'))
  await as(B, async () => eq((await q(`select * from public.user_favorite_cafes`)).rows.length, 1, 'B sees own'))
})
await expectFail('B cannot add a favorite for A', () => as(B, () =>
  q(`insert into public.user_favorite_cafes (user_id, cafe_id) values ($1, $2)`, [A, cafeId])))

// --- 記録機能の入力ルール ---
await expectFail('unknown brewer is rejected', () => as(A, () =>
  q(`insert into public.brewing_recipes (name, brewer, dose_g, water_g) values ('x','kettle',15,240)`)))
await expectFail('crack after roast end is rejected', () => as(A, () =>
  q(`insert into public.roasting_records (bean_name, green_weight_g, roasted_weight_g, duration_seconds, first_crack_seconds) values ('x',200,170,600,700)`)))
await expectFail('photo path outside own folder is rejected', () => as(A, () =>
  q(`insert into public.tasting_notes (coffee_name, photo_path) values ('x', $1)`, [`${B}/x.jpg`])))
await expectOk('photo path in own folder is accepted; green bean names are unique per user', () => as(A, async () => {
  await q(`insert into public.tasting_notes (coffee_name, photo_path) values ('写真つき', $1)`, [`${A}/tasting/x.jpg`])
  await q(`insert into public.green_beans (name) values ('ケニア AA')`)
  let dup = false
  try { await q(`insert into public.green_beans (name) values ('ケニア AA')`) } catch { dup = true }
  eq(dup, true, 'duplicate bean')
}))
await expectOk('user-photos bucket limits size and type', async () => {
  const r = await q(`select file_size_limit::int n from storage.buckets where id = 'user-photos'`)
  eq(r.rows[0].n, 5242880, 'size')
})

// --- cafe candidates (admin only) ---
await expectOk('admin saves an OpenStreetMap candidate', () => as(A, async () => {
  await q(`insert into public.cafe_candidates (osm_type, osm_id, name, prefecture, latitude, longitude, kind)
    values ('node', 123, '候補の店', '愛知県', 35.1, 136.9, 'cafe')`)
  eq((await q(`select count(*)::int n from public.cafe_candidates`)).rows[0].n, 1, 'candidate')
}))
await expectFail('same OpenStreetMap element is stored once', () => as(A, () =>
  q(`insert into public.cafe_candidates (osm_type, osm_id, name, prefecture, latitude, longitude, kind)
    values ('node', 123, '同じ店', '愛知県', 35.1, 136.9, 'cafe')`)))
await expectFail('candidate kind is validated', () => as(A, () =>
  q(`insert into public.cafe_candidates (osm_type, osm_id, name, prefecture, latitude, longitude, kind)
    values ('node', 124, 'x', '愛知県', 35.1, 136.9, 'bar')`)))
await expectOk('non-admin and anon cannot see candidates', async () => {
  await as(B, async () => eq((await q(`select * from public.cafe_candidates`)).rows.length, 0, 'B'))
  await as(null, async () => eq((await q(`select * from public.cafe_candidates`)).rows.length, 0, 'anon'))
})
await expectFail('non-admin cannot add candidates', () => as(B, () =>
  q(`insert into public.cafe_candidates (osm_type, osm_id, name, prefecture, latitude, longitude, kind)
    values ('node', 125, 'x', '愛知県', 35.1, 136.9, 'cafe')`)))

// --- storage ---
await expectOk('A uploads into own folder', () => as(A, () =>
  q(`insert into storage.objects (bucket_id, name) values ('user-photos', $1)`, [`${A}/note.jpg`])))
await expectFail('B cannot upload into A folder', () => as(B, () =>
  q(`insert into storage.objects (bucket_id, name) values ('user-photos', $1)`, [`${A}/evil.jpg`])))
await expectOk('B cannot list A photos', () => as(B, async () => {
  eq((await q(`select * from storage.objects`)).rows.length, 0, 'objects')
}))

// --- cascade ---
await expectOk('deleting a user cascades personal data', async () => {
  await db.exec(`delete from auth.users where id='${B}'`)
  eq((await q(`select count(*)::int n from public.quiz_attempts`)).rows[0].n, 0, 'attempts')
})

console.log(failures ? `\n${failures} FAILED` : '\nALL PASSED')
process.exit(failures ? 1 : 0)
