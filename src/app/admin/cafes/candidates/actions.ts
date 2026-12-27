"use server";

import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentUser, isCurrentUserAdmin } from "@/lib/auth/dal";
import { CAFES_TAG } from "@/lib/cafes/cafes";
import { isPrefecture } from "@/lib/cafes/labels";
import { OSM_ATTRIBUTION, fetchOsmCandidates, mapWithLimit, osmUrl, reverseGeocode } from "@/lib/cafes/osm";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

export type ImportState = { error?: string; message?: string };

type CandidateInsert = Database["public"]["Tables"]["cafe_candidates"]["Insert"];

async function adminClient() {
  // RLS でも管理者以外は拒否されるが、画面にも明確なエラーを返すため先に確認する
  if (!(await getCurrentUser())) return { error: "ログインの有効期限が切れました。もう一度ログインしてください。" } as const;
  if (!(await isCurrentUserAdmin())) return { error: "この操作を行う権限がありません。" } as const;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Supabase の接続設定が見つかりません。" } as const;
  return { supabase } as const;
}

/** OpenStreetMap から、選んだ県のお店の候補を集めて保存する(確認の状態は変えない) */
export async function importOsmCandidates(_prev: ImportState, formData: FormData): Promise<ImportState> {
  const prefecture = formData.get("prefecture");
  if (!isPrefecture(prefecture)) return { error: "県を選んでください。" };
  const client = await adminClient();
  if ("error" in client) return { error: client.error };
  const { supabase } = client;

  let fetched;
  try {
    fetched = await fetchOsmCandidates(prefecture);
  } catch {
    return { error: "OpenStreetMap に接続できませんでした。混み合っていることがあるため、少し時間をおいてお試しください。" };
  }

  const { data: existingRows, error: readError } = await supabase
    .from("cafe_candidates")
    .select("osm_type, osm_id, city, address")
    .eq("prefecture", prefecture);
  if (readError) return { error: "候補を読み込めませんでした。時間をおいてお試しください。" };
  const existing = new Map(existingRows.map((r) => [`${r.osm_type}/${r.osm_id}`, r]));

  // すでにお店として載っている(未確認のお店を含む)OpenStreetMap の要素は候補にしない
  const listed = new Set<string>();
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase
      .from("cafes")
      .select("osm_ref")
      .eq("prefecture", prefecture)
      .not("osm_ref", "is", null)
      .order("id")
      .range(from, from + 999);
    if (error) return { error: "お店を読み込めませんでした。時間をおいてお試しください。" };
    for (const r of data) if (r.osm_ref) listed.add(r.osm_ref);
    if (data.length < 1000) break;
  }
  fetched = fetched.filter((c) => !listed.has(`${c.osm_type}/${c.osm_id}`));

  // 新しい候補だけ、位置から市区町村と町名を求める(国土地理院)
  const fresh = fetched.filter((c) => !existing.has(`${c.osm_type}/${c.osm_id}`));
  const reversed = await mapWithLimit(fresh, 6, (c) => reverseGeocode(prefecture, c.latitude, c.longitude));
  const place = new Map(fresh.map((c, i) => [`${c.osm_type}/${c.osm_id}`, reversed[i]]));

  const now = new Date().toISOString();
  const rows: CandidateInsert[] = [];
  for (const c of fetched) {
    const key = `${c.osm_type}/${c.osm_id}`;
    const old = existing.get(key);
    const rev = place.get(key);
    // 県境の外にある点は入れない
    if (rev && !rev.inPrefecture) continue;
    const city = old?.city ?? rev?.city ?? "";
    let address = old?.address ?? "";
    if (!old) {
      const number = [c.tags["addr:block_number"], c.tags["addr:housenumber"]].filter(Boolean).join("-");
      address = c.osm_address.startsWith(prefecture) ? c.osm_address : `${prefecture}${city}${rev?.town ?? ""}${number}`;
    }
    rows.push({
      osm_type: c.osm_type,
      osm_id: c.osm_id,
      name: c.name,
      prefecture,
      city,
      address,
      latitude: c.latitude,
      longitude: c.longitude,
      kind: c.kind,
      website_url: c.website_url,
      instagram_url: c.instagram_url,
      tags: c.tags,
      fetched_at: now,
    });
  }

  for (let i = 0; i < rows.length; i += 200) {
    const { error } = await supabase.from("cafe_candidates").upsert(rows.slice(i, i + 200), { onConflict: "osm_type,osm_id" });
    if (error) return { error: "候補を保存できませんでした。時間をおいてお試しください。" };
  }

  refresh();
  const added = rows.filter((r) => !existing.has(`${r.osm_type}/${r.osm_id}`)).length;
  return {
    message: `${prefecture}:まだ載っていないカフェ・コーヒー豆の店が OpenStreetMap で ${rows.length}件見つかりました。新しい候補は ${added}件です(すでに未確認のお店として載っている ${listed.size}件は除いています)。`,
  };
}

const idSchema = z.uuid();

function todayInJapan(): string {
  return new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Tokyo" });
}

/** 候補から、お店の下書きを作って編集画面へ移る */
export async function createDraftFromCandidate(formData: FormData): Promise<void> {
  const id = idSchema.safeParse(formData.get("id"));
  if (!id.success) redirect("/admin/cafes/candidates?error=1");
  const client = await adminClient();
  if ("error" in client) redirect("/admin/cafes/candidates?error=1");
  const { supabase } = client;

  const { data: c } = await supabase.from("cafe_candidates").select("*").eq("id", id.data).maybeSingle();
  if (!c) redirect("/admin/cafes/candidates?error=1");

  // すでに下書きを作っていれば、それを開く
  if (c.cafe_id) redirect(`/admin/cafes/${c.cafe_id}?from=candidate`);

  const slug = `osm-${c.osm_type[0]}${c.osm_id}`;
  const { data: same } = await supabase.from("cafes").select("id").eq("slug", slug).maybeSingle();
  let cafeId = same?.id;
  if (!cafeId) {
    const { data: inserted, error } = await supabase
      .from("cafes")
      .insert({
        slug,
        name: c.name,
        prefecture: c.prefecture,
        city: c.city,
        address: c.address,
        latitude: c.latitude,
        longitude: c.longitude,
        website_url: c.website_url,
        instagram_url: c.instagram_url,
        source_name: `OpenStreetMap(${OSM_ATTRIBUTION})`,
        source_url: osmUrl(c.osm_type, c.osm_id),
        source_checked_on: todayInJapan(),
        is_sample: false,
        status: "draft",
        // 確かめるまでは未確認。編集画面で「確認済み」にする
        verified: false,
        osm_ref: `${c.osm_type}/${c.osm_id}`,
      })
      .select("id")
      .single();
    if (error) redirect("/admin/cafes/candidates?error=1");
    cafeId = inserted.id;
  }

  await supabase.from("cafe_candidates").update({ status: "drafted", cafe_id: cafeId }).eq("id", c.id);
  updateTag(CAFES_TAG);
  redirect(`/admin/cafes/${cafeId}?from=candidate`);
}

const statusSchema = z.object({ id: z.uuid(), status: z.enum(["new", "dismissed"]), back: z.string().startsWith("/admin/cafes/candidates") });

/** 候補を「対象外」にする/未確認に戻す */
export async function setCandidateStatus(formData: FormData): Promise<void> {
  const parsed = statusSchema.safeParse({ id: formData.get("id"), status: formData.get("status"), back: formData.get("back") });
  if (!parsed.success) redirect("/admin/cafes/candidates?error=1");
  const client = await adminClient();
  if ("error" in client) redirect("/admin/cafes/candidates?error=1");
  const { error } = await client.supabase.from("cafe_candidates").update({ status: parsed.data.status }).eq("id", parsed.data.id);
  if (error) redirect("/admin/cafes/candidates?error=1");
  redirect(parsed.data.back);
}
