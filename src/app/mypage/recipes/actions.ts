"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { checkPhoto, photoFromForm, removePhoto, uploadPhoto } from "@/lib/records/photos";
import { recordSession } from "@/lib/records/session";
import { type FieldErrors, toFieldErrors } from "@/lib/validation/auth";
import { POUR_LIMIT, type RecipeFormField, recipeFormSchema } from "@/lib/validation/records";
import type { Brewer } from "@/types/database";

export type RecipeFormValues = Record<Exclude<RecipeFormField, "pours">, string> & {
  pours: { water: string; start: string }[];
};

export type RecipeFormState = {
  error?: string;
  fieldErrors?: FieldErrors<RecipeFormField | "photo">;
  values?: RecipeFormValues;
};

const FIELDS = [
  "id",
  "name",
  "beanName",
  "brewer",
  "doseG",
  "waterG",
  "waterTempC",
  "grindSize",
  "bloomSeconds",
  "totalTimeSeconds",
  "brewMethod",
  "flavorNotes",
  "comment",
] as const satisfies readonly RecipeFormField[];

const SAVE_FAILED = "保存できませんでした。時間をおいて再度お試しください。";

export async function saveRecipe(_prev: RecipeFormState, formData: FormData): Promise<RecipeFormState> {
  const waters = formData.getAll("pourWater").map(String).slice(0, POUR_LIMIT + 5);
  const starts = formData.getAll("pourStart").map(String);
  const raw: RecipeFormValues = {
    ...(Object.fromEntries(FIELDS.map((f) => [f, String(formData.get(f) ?? "")])) as Record<(typeof FIELDS)[number], string>),
    pours: waters.map((water, i) => ({ water, start: starts[i] ?? "" })),
  };
  const parsed = recipeFormSchema.safeParse(raw);
  const photo = photoFromForm(formData);
  const photoError = photo ? checkPhoto(photo) : null;
  if (!parsed.success || photoError) {
    return {
      error: "入力内容を確認してください。",
      fieldErrors: { ...(parsed.success ? {} : toFieldErrors<RecipeFormField>(parsed.error)), ...(photoError ? { photo: photoError } : {}) },
      values: raw,
    };
  }

  const session = await recordSession();
  if (!session.ok) return { error: session.error, values: raw };
  const { supabase, userId } = session;
  const v = parsed.data;

  let oldPhoto: string | null = null;
  if (v.id) {
    const { data, error } = await supabase.from("brewing_recipes").select("photo_path").eq("id", v.id).eq("user_id", userId).maybeSingle();
    if (error || !data) return { error: "レシピが見つかりませんでした。", values: raw };
    oldPhoto = data.photo_path;
  }

  let photoPath = formData.get("removePhoto") === "on" ? null : oldPhoto;
  let uploaded: string | null = null;
  if (photo) {
    uploaded = await uploadPhoto(supabase, userId, "recipes", photo);
    if (!uploaded) return { error: "写真を保存できませんでした。別の写真でお試しください。", values: raw };
    photoPath = uploaded;
  }

  const row = {
    name: v.name,
    bean_name: v.beanName,
    brewer: v.brewer as Brewer,
    dose_g: v.doseG,
    water_g: v.waterG,
    water_temp_c: v.waterTempC,
    grind_size: v.grindSize,
    bloom_seconds: v.bloomSeconds,
    total_time_seconds: v.totalTimeSeconds,
    brew_method: v.brewMethod,
    flavor_notes: v.flavorNotes,
    comment: v.comment,
    photo_path: photoPath,
  };

  let id = v.id;
  if (id) {
    const { error } = await supabase.from("brewing_recipes").update(row).eq("id", id).eq("user_id", userId);
    if (error) {
      await removePhoto(supabase, uploaded);
      return { error: SAVE_FAILED, values: raw };
    }
  } else {
    const { data, error } = await supabase.from("brewing_recipes").insert(row).select("id").single();
    if (error) {
      await removePhoto(supabase, uploaded);
      return { error: SAVE_FAILED, values: raw };
    }
    id = data.id;
  }

  // 注湯は保存のたびに入れ替える(回数 = 行数)
  const { error: clearError } = await supabase.from("brewing_recipe_pours").delete().eq("recipe_id", id);
  if (clearError) return { error: "注湯の記録を保存できませんでした。もう一度お試しください。", values: raw };
  if (v.pours.length > 0) {
    const { error: poursError } = await supabase
      .from("brewing_recipe_pours")
      .insert(v.pours.map((p, i) => ({ recipe_id: id, pour_index: i + 1, water_g: p.waterG, start_seconds: p.startSeconds })));
    if (poursError) return { error: "注湯の記録を保存できませんでした。もう一度お試しください。", values: raw };
  }

  if (oldPhoto && oldPhoto !== photoPath) await removePhotoIfUnused(supabase, oldPhoto);
  redirect(`/mypage/recipes/${id}?saved=1`);
}

type Session = Extract<Awaited<ReturnType<typeof recordSession>>, { ok: true }>;

/** 複製したレシピが同じ写真を使っていることがあるため、ほかのレシピで使われていなければ削除する */
async function removePhotoIfUnused(supabase: Session["supabase"], path: string): Promise<void> {
  const { count, error } = await supabase.from("brewing_recipes").select("id", { count: "exact", head: true }).eq("photo_path", path);
  if (!error && !count) await removePhoto(supabase, path);
}

export async function deleteRecipe(formData: FormData): Promise<void> {
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) redirect("/mypage/recipes?error=delete");
  const session = await recordSession();
  if (!session.ok) redirect("/mypage/recipes?error=delete");
  const { supabase, userId } = session;
  const { data } = await supabase.from("brewing_recipes").select("photo_path").eq("id", id.data).eq("user_id", userId).maybeSingle();
  const { error } = await supabase.from("brewing_recipes").delete().eq("id", id.data).eq("user_id", userId);
  if (error) redirect("/mypage/recipes?error=delete");
  if (data?.photo_path) await removePhotoIfUnused(supabase, data.photo_path);
  redirect("/mypage/recipes?deleted=1");
}

/** レシピを複製する(注湯も写す。写真は同じものを参照する) */
export async function duplicateRecipe(formData: FormData): Promise<void> {
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) redirect("/mypage/recipes?error=duplicate");
  const session = await recordSession();
  if (!session.ok) redirect("/mypage/recipes?error=duplicate");
  const { supabase, userId } = session;

  const { data: src } = await supabase
    .from("brewing_recipes")
    .select("name, bean_name, brewer, dose_g, water_g, water_temp_c, grind_size, bloom_seconds, total_time_seconds, brew_method, flavor_notes, comment, photo_path, pours:brewing_recipe_pours(pour_index, water_g, start_seconds)")
    .eq("id", id.data)
    .eq("user_id", userId)
    .maybeSingle();
  if (!src) redirect("/mypage/recipes?error=duplicate");

  const { pours, ...rest } = src;
  const name = `${rest.name}(コピー)`.slice(0, 100);
  const { data: copy, error } = await supabase
    .from("brewing_recipes")
    .insert({ ...rest, name, is_favorite: false, source_recipe_id: id.data })
    .select("id")
    .single();
  if (error || !copy) redirect("/mypage/recipes?error=duplicate");
  if (pours.length > 0) {
    await supabase.from("brewing_recipe_pours").insert(pours.map((p) => ({ ...p, recipe_id: copy.id })));
  }
  redirect(`/mypage/recipes/${copy.id}/edit?copied=1`);
}

export type FavoriteResult = { ok: true } | { ok: false; error: string };

/** お気に入りの切り替え */
export async function setRecipeFavorite(recipeId: string, on: boolean): Promise<FavoriteResult> {
  if (!z.uuid().safeParse(recipeId).success || typeof on !== "boolean") return { ok: false, error: "レシピが見つかりません。" };
  const session = await recordSession();
  if (!session.ok) return { ok: false, error: session.error };
  const { error } = await session.supabase.from("brewing_recipes").update({ is_favorite: on }).eq("id", recipeId).eq("user_id", session.userId);
  if (error) return { ok: false, error: "保存できませんでした。時間をおいて再度お試しください。" };
  refresh();
  return { ok: true };
}
