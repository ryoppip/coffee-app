"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentUser, isCurrentUserAdmin } from "@/lib/auth/dal";
import { CAFES_TAG } from "@/lib/cafes/cafes";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { type FieldErrors, toFieldErrors } from "@/lib/validation/auth";
import { type CafeFormField, cafeFormSchema } from "@/lib/validation/cafe";

export type CafeFormValues = Record<Exclude<CafeFormField, "shopTypes" | "roastLevels" | "brewMethods" | "services" | "isSample" | "verified">, string> & {
  shopTypes: string[];
  roastLevels: string[];
  brewMethods: string[];
  services: string[];
  isSample: boolean;
  verified: boolean;
};

export type CafeFormState = {
  error?: string;
  saved?: boolean;
  fieldErrors?: FieldErrors<CafeFormField>;
  /** 送信された値(エラー時に入力内容が消えないよう、これを初期値にする) */
  values?: CafeFormValues;
};

const TEXT_FIELDS = [
  "id",
  "name",
  "slug",
  "prefecture",
  "city",
  "address",
  "latitude",
  "longitude",
  "description",
  "features",
  "origins",
  "businessHours",
  "regularHoliday",
  "websiteUrl",
  "instagramUrl",
  "sourceName",
  "sourceUrl",
  "sourceCheckedOn",
  "status",
] as const satisfies readonly CafeFormField[];

async function adminClient() {
  // RLS でも管理者以外の書き込みは拒否されるが、画面にも明確なエラーを返すため先に確認する
  if (!(await getCurrentUser())) return { error: "ログインの有効期限が切れました。もう一度ログインしてください。" } as const;
  if (!(await isCurrentUserAdmin())) return { error: "この操作を行う権限がありません。" } as const;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Supabase の接続設定が見つかりません。" } as const;
  return { supabase } as const;
}

export async function saveCafe(_prev: CafeFormState, formData: FormData): Promise<CafeFormState> {
  const raw: CafeFormValues = {
    ...(Object.fromEntries(TEXT_FIELDS.map((f) => [f, String(formData.get(f) ?? "")])) as Record<(typeof TEXT_FIELDS)[number], string>),
    shopTypes: formData.getAll("shopTypes").map(String),
    roastLevels: formData.getAll("roastLevels").map(String),
    brewMethods: formData.getAll("brewMethods").map(String),
    services: formData.getAll("services").map(String),
    isSample: formData.get("isSample") === "on",
    verified: formData.get("verified") === "on",
  };
  const parsed = cafeFormSchema.safeParse(raw);
  if (!parsed.success) return { error: "入力内容を確認してください。", fieldErrors: toFieldErrors(parsed.error), values: raw };

  const client = await adminClient();
  if ("error" in client) return { error: client.error, values: raw };
  const { supabase } = client;
  const v = parsed.data;

  const row = {
    name: v.name,
    slug: v.slug,
    prefecture: v.prefecture,
    city: v.city,
    address: v.address,
    latitude: v.latitude,
    longitude: v.longitude,
    shop_types: v.shopTypes,
    description: v.description,
    features: v.features,
    roast_levels: v.roastLevels,
    origins: v.origins,
    brew_methods: v.brewMethods,
    services: v.services,
    business_hours: v.businessHours,
    regular_holiday: v.regularHoliday,
    website_url: v.websiteUrl,
    instagram_url: v.instagramUrl,
    source_name: v.sourceName,
    source_url: v.sourceUrl,
    source_checked_on: v.sourceCheckedOn,
    is_sample: v.isSample,
    verified: v.verified,
    status: v.status,
  };

  let id = v.id;
  if (id) {
    const { data, error } = await supabase.from("cafes").update(row).eq("id", id).select("id");
    if (error) return saveError(error.code, raw);
    if (data.length === 0) return { error: "お店が見つかりませんでした。", values: raw };
  } else {
    const { data, error } = await supabase.from("cafes").insert(row).select("id").single();
    if (error) return saveError(error.code, raw);
    id = data.id;
  }

  updateTag(CAFES_TAG);
  if (!v.id) redirect(`/admin/cafes/${id}?created=1`);
  return { saved: true, values: raw };
}

function saveError(code: string | undefined, raw: CafeFormValues): CafeFormState {
  if (code === "23505") {
    return { error: "同じスラッグのお店がすでにあります。", fieldErrors: { slug: "このスラッグは使われています" }, values: raw };
  }
  if (code === "23514") {
    return { error: "保存できませんでした。実在のお店は取得元の URL と確認日が必要です。", values: raw };
  }
  return { error: "保存できませんでした。時間をおいて再度お試しください。", values: raw };
}

export async function deleteCafe(formData: FormData): Promise<void> {
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) redirect("/admin/cafes?error=delete");
  const client = await adminClient();
  if ("error" in client) redirect("/admin/cafes?error=delete");
  const { error } = await client.supabase.from("cafes").delete().eq("id", id.data);
  if (error) redirect("/admin/cafes?error=delete");
  updateTag(CAFES_TAG);
  redirect("/admin/cafes?deleted=1");
}

export type GeocodeResult =
  | { ok: true; latitude: number; longitude: number; matched: string }
  | { ok: false; error: string };

const gsiSchema = z.array(
  z.object({
    geometry: z.object({ coordinates: z.tuple([z.number(), z.number()]) }),
    properties: z.object({ title: z.string() }),
  }),
);

/** 国土地理院の住所検索で、住所から緯度・経度の目安を求める(管理者のみ) */
export async function geocodeAddress(address: string): Promise<GeocodeResult> {
  const query = z.string().trim().min(4).max(200).safeParse(address);
  if (!query.success) return { ok: false, error: "住所を入力してから検索してください。" };
  const client = await adminClient();
  if (!("supabase" in client)) return { ok: false, error: client.error };

  try {
    const res = await fetch(`https://msearch.gsi.go.jp/address-search/AddressSearch?q=${encodeURIComponent(query.data)}`, {
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return { ok: false, error: "住所検索に接続できませんでした。時間をおいてお試しください。" };
    const parsed = gsiSchema.safeParse(await res.json());
    if (!parsed.success) return { ok: false, error: "住所検索の結果を読み取れませんでした。" };
    const hit = parsed.data[0];
    if (!hit) return { ok: false, error: "住所が見つかりませんでした。表記を確かめてください。" };
    const [longitude, latitude] = hit.geometry.coordinates;
    return { ok: true, latitude: Math.round(latitude * 1e6) / 1e6, longitude: Math.round(longitude * 1e6) / 1e6, matched: hit.properties.title };
  } catch {
    return { ok: false, error: "住所検索に接続できませんでした。時間をおいてお試しください。" };
  }
}

/**
 * お店の表示を最新にする(公開ページのキャッシュを破棄する)。
 * SQL Editor でお店のデータを直接入れたあとに使う(管理画面で保存したときは自動で破棄される)。
 */
export async function refreshCafes(): Promise<void> {
  const client = await adminClient();
  if ("error" in client) redirect("/admin/cafes?error=refresh");
  updateTag(CAFES_TAG);
  redirect("/admin/cafes?refreshed=1");
}
