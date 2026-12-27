import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/ui/empty-state";
import { Notice } from "@/components/ui/notice";
import { SectionHeading } from "@/components/ui/section-heading";
import { LoadingState } from "@/components/ui/spinner";
import { SubmitButton } from "@/components/ui/submit-button";
import { requireAdmin } from "@/lib/auth/dal";
import { PREFECTURES, isPrefecture } from "@/lib/cafes/labels";
import { OSM_ATTRIBUTION, OSM_COPYRIGHT_URL, distanceMeters, normalizeShopName, osmUrl } from "@/lib/cafes/osm";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { CafeCandidateStatus } from "@/types/database";
import { createDraftFromCandidate, setCandidateStatus } from "./actions";
import { ImportForm } from "./import-form";

export const metadata: Metadata = { title: "お店の候補", robots: { index: false } };

// OpenStreetMap からの取り込み(Server Action)は時間がかかるため、長めに待つ
export const maxDuration = 120;

const PER_PAGE = 40;

const STATUS_TABS: { value: CafeCandidateStatus; label: string }[] = [
  { value: "new", label: "未確認" },
  { value: "drafted", label: "下書きにした" },
  { value: "dismissed", label: "対象外" },
];

function first(value: string | string[] | undefined): string | undefined {
  const v = Array.isArray(value) ? value[0] : value;
  return v?.trim() || undefined;
}

export default function CafeCandidatesPage({ searchParams }: PageProps<"/admin/cafes/candidates">) {
  return (
    <div className="flex flex-col gap-10">
      <Link href="/admin/cafes" className="text-xs tracking-[0.1em] text-ink-muted hover:text-coffee">
        ← お店の一覧へ
      </Link>
      <Suspense fallback={<LoadingState />}>
        <Candidates searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Candidates({ searchParams }: Pick<PageProps<"/admin/cafes/candidates">, "searchParams">) {
  await requireAdmin("/admin/cafes/candidates");
  const params = await searchParams;
  const prefParam = first(params.prefecture);
  const prefecture = isPrefecture(prefParam) ? prefParam : undefined;
  const statusParam = first(params.status);
  const status = STATUS_TABS.find((t) => t.value === statusParam)?.value ?? "new";
  const q = first(params.q)?.slice(0, 50);
  const page = Math.max(1, Number.parseInt(first(params.page) ?? "1", 10) || 1);

  const supabase = await createSupabaseServerClient();
  if (!supabase) return <Notice tone="error">Supabase の接続設定が見つかりません。</Notice>;

  const hrefWith = (next: Record<string, string | undefined>) => {
    const sp = new URLSearchParams();
    const merged = { prefecture, status, q, ...next };
    for (const [k, v] of Object.entries(merged)) if (v) sp.set(k, v);
    return `/admin/cafes/candidates?${sp.toString()}`;
  };
  const back = hrefWith({ page: page > 1 ? String(page) : undefined });

  let listQuery = supabase
    .from("cafe_candidates")
    .select("id, osm_type, osm_id, name, prefecture, city, address, latitude, longitude, kind, website_url, instagram_url, status, cafe_id", {
      count: "exact",
    })
    .eq("status", status)
    // コーヒー豆の店(shop=coffee)を先に並べる
    .order("kind", { ascending: false })
    .order("prefecture")
    .order("city")
    .order("name")
    .range((page - 1) * PER_PAGE, page * PER_PAGE - 1);
  if (prefecture) listQuery = listQuery.eq("prefecture", prefecture);
  if (q) listQuery = listQuery.ilike("name", `%${q.replace(/[%_\\]/g, (m) => `\\${m}`)}%`);

  const countFor = (s: CafeCandidateStatus) => {
    let c = supabase.from("cafe_candidates").select("id", { count: "exact", head: true }).eq("status", s);
    if (prefecture) c = c.eq("prefecture", prefecture);
    return c;
  };

  const [list, ...counts] = await Promise.all([listQuery, ...STATUS_TABS.map((t) => countFor(t.value))]);
  if (list.error) throw new Error(`候補の取得に失敗しました: ${list.error.message}`);
  const candidates = list.data;
  const total = list.count ?? 0;
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));

  // 登録済みのお店と同じかもしれない候補に印を付ける(近い位置、または同じ店名)
  const cafes: { id: string; name: string; latitude: number | null; longitude: number | null }[] = [];
  for (let from = 0; ; from += 1000) {
    const { data } = await supabase.from("cafes").select("id, name, latitude, longitude").eq("is_sample", false).order("id").range(from, from + 999);
    cafes.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }
  const known = cafes.map((c) => ({ ...c, key: normalizeShopName(c.name) }));
  const similar = (c: (typeof candidates)[number]) => {
    const key = normalizeShopName(c.name);
    return known.find(
      (k) =>
        (key.length >= 2 && k.key === key) ||
        (k.latitude !== null && k.longitude !== null && distanceMeters(c, { latitude: k.latitude, longitude: k.longitude }) < 60),
    );
  };

  return (
    <div className="flex flex-col gap-8">
      <SectionHeading
        as="h1"
        eyebrow="カフェ"
        title="お店の候補"
        description="OpenStreetMap から集めたお店の候補です。候補はそのまま公開されません。公式サイトや SNS で営業していること・住所を確かめてから、お店の下書きにしてください。"
      />

      <ImportForm defaultPrefecture={prefecture ?? "愛知県"} />

      {params.error ? <Notice tone="error">操作を完了できませんでした。もう一度お試しください。</Notice> : null}

      <div className="flex flex-col gap-4">
        <nav aria-label="確認の状態" className="flex flex-wrap gap-2">
          {STATUS_TABS.map((t, i) => (
            <Link
              key={t.value}
              href={hrefWith({ status: t.value, page: undefined })}
              aria-current={t.value === status ? "page" : undefined}
              className={`rounded-full border px-4 py-1.5 text-sm ${
                t.value === status ? "border-coffee bg-coffee text-ivory" : "border-line bg-paper text-ink-muted hover:text-coffee"
              }`}
            >
              {t.label}
              <span className="ml-1.5 font-mono text-xs">{counts[i].count ?? 0}</span>
            </Link>
          ))}
        </nav>
        <form action="/admin/cafes/candidates" className="flex flex-wrap items-end gap-3">
          <input type="hidden" name="status" value={status} />
          <label className="flex flex-col gap-1">
            <span className="text-xs text-ink-muted">県</span>
            <select
              name="prefecture"
              defaultValue={prefecture ?? ""}
              className="rounded-lg border border-line bg-paper px-3 py-2 text-sm text-ink focus:border-coffee focus:outline-none"
            >
              <option value="">すべて</option>
              {PREFECTURES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs text-ink-muted">店名</span>
            <input
              type="search"
              name="q"
              defaultValue={q ?? ""}
              className="w-52 rounded-lg border border-line bg-paper px-3 py-2 text-sm text-ink focus:border-coffee focus:outline-none"
            />
          </label>
          <button type="submit" className="rounded-full border border-coffee px-4 py-2 text-sm text-coffee hover:bg-cream">
            絞り込む
          </button>
        </form>
      </div>

      {candidates.length === 0 ? (
        <EmptyState title={total === 0 && status === "new" && !q ? "未確認の候補はありません" : "条件に合う候補はありません"}>
          {status === "new" ? "上の「候補を集める」から、県を選んで OpenStreetMap の情報を取り込めます。" : null}
        </EmptyState>
      ) : (
        <ul className="flex flex-col gap-3">
          {candidates.map((c) => {
            const dup = similar(c);
            const searchText = `${c.name} ${c.city}`;
            return (
              <li key={c.id} className="flex flex-col gap-3 rounded-card border border-line bg-paper px-5 py-4 md:flex-row md:items-start md:justify-between">
                <div className="flex min-w-0 flex-col gap-1.5">
                  <p className="flex flex-wrap items-center gap-2">
                    <span className="heading-serif text-coffee">{c.name}</span>
                    <span className="rounded-full bg-cream px-2 py-0.5 text-[0.7rem] text-ink-muted">
                      {c.kind === "coffee_shop" ? "コーヒー豆の店" : "カフェ"}
                    </span>
                  </p>
                  <p className="text-xs text-ink-muted">{c.address || `${c.prefecture}${c.city}`}</p>
                  {dup ? (
                    <p className="text-xs text-terracotta">
                      登録済みの「
                      <Link href={`/admin/cafes/${dup.id}`} className="underline underline-offset-4">
                        {dup.name}
                      </Link>
                      」と同じお店かもしれません
                    </p>
                  ) : null}
                  <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
                    <ExternalLink href={osmUrl(c.osm_type, c.osm_id)}>OpenStreetMap で見る</ExternalLink>
                    {c.website_url ? <ExternalLink href={c.website_url}>公式サイト</ExternalLink> : null}
                    {c.instagram_url ? <ExternalLink href={c.instagram_url}>Instagram</ExternalLink> : null}
                    <ExternalLink href={`https://www.google.com/search?q=${encodeURIComponent(searchText)}`}>Google で調べる</ExternalLink>
                    <ExternalLink href={`https://www.google.com/search?q=${encodeURIComponent(`${searchText} instagram`)}`}>
                      Instagram を探す
                    </ExternalLink>
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {c.status === "drafted" && c.cafe_id ? (
                    <Link href={`/admin/cafes/${c.cafe_id}`} className="rounded-full border border-coffee px-4 py-1.5 text-sm text-coffee hover:bg-cream">
                      下書きを開く
                    </Link>
                  ) : null}
                  {c.status === "new" ? (
                    <>
                      <form action={createDraftFromCandidate}>
                        <input type="hidden" name="id" value={c.id} />
                        <SubmitButton pendingLabel="作成中" size="md" className="!px-4 !py-1.5 text-sm">
                          下書きを作る
                        </SubmitButton>
                      </form>
                      <form action={setCandidateStatus}>
                        <input type="hidden" name="id" value={c.id} />
                        <input type="hidden" name="status" value="dismissed" />
                        <input type="hidden" name="back" value={back} />
                        <button type="submit" className="rounded-full px-3 py-1.5 text-sm text-ink-muted hover:text-coffee">
                          対象外にする
                        </button>
                      </form>
                    </>
                  ) : null}
                  {c.status === "dismissed" ? (
                    <form action={setCandidateStatus}>
                      <input type="hidden" name="id" value={c.id} />
                      <input type="hidden" name="status" value="new" />
                      <input type="hidden" name="back" value={back} />
                      <button type="submit" className="rounded-full border border-line px-4 py-1.5 text-sm text-ink-muted hover:text-coffee">
                        未確認に戻す
                      </button>
                    </form>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {pages > 1 ? (
        <nav aria-label="ページ" className="flex items-center justify-center gap-4 text-sm">
          {page > 1 ? (
            <Link href={hrefWith({ page: String(page - 1) })} className="text-coffee underline underline-offset-4">
              前へ
            </Link>
          ) : null}
          <span className="font-mono text-xs text-ink-muted">
            {page} / {pages}
          </span>
          {page < pages ? (
            <Link href={hrefWith({ page: String(page + 1) })} className="text-coffee underline underline-offset-4">
              次へ
            </Link>
          ) : null}
        </nav>
      ) : null}

      <p className="text-xs leading-relaxed text-ink-muted">
        候補のデータ:
        <a href={OSM_COPYRIGHT_URL} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
          {OSM_ATTRIBUTION}
        </a>
        。住所は位置から国土地理院のデータで求めた目安で、多くは町名までです。
      </p>
    </div>
  );
}

function ExternalLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="text-coffee underline decoration-beige-deep underline-offset-4 hover:decoration-coffee">
      {children}
    </a>
  );
}
