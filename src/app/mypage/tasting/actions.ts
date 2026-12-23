"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { checkPhoto, photoFromForm, removePhoto, uploadPhoto } from "@/lib/records/photos";
import { recordSession } from "@/lib/records/session";
import { type FieldErrors, toFieldErrors } from "@/lib/validation/auth";
import { type TastingFormField, tastingFormSchema } from "@/lib/validation/records";

export type TastingFormValues = Record<TastingFormField, string>;

export type TastingFormState = {
  error?: string;
  fieldErrors?: FieldErrors<TastingFormField | "photo">;
  /** 送信された値(エラー時に入力内容が消えないよう、これを初期値にする) */
  values?: TastingFormValues;
};

const FIELDS = [
  "id",
  "coffeeName",
  "country",
  "region",
  "farm",
  "variety",
  "process",
  "roastLevel",
  "shopName",
  "tastedOn",
  "aroma",
  "acidity",
  "bitterness",
  "sweetness",
  "body",
  "aftertaste",
  "overall",
  "memo",
] as const satisfies readonly TastingFormField[];

const SAVE_FAILED = "保存できませんでした。時間をおいて再度お試しください。";

export async function saveTasting(_prev: TastingFormState, formData: FormData): Promise<TastingFormState> {
  const raw = Object.fromEntries(FIELDS.map((f) => [f, String(formData.get(f) ?? "")])) as TastingFormValues;
  const parsed = tastingFormSchema.safeParse(raw);
  const photo = photoFromForm(formData);
  const photoError = photo ? checkPhoto(photo) : null;
  if (!parsed.success || photoError) {
    return {
      error: "入力内容を確認してください。",
      fieldErrors: { ...(parsed.success ? {} : toFieldErrors<TastingFormField>(parsed.error)), ...(photoError ? { photo: photoError } : {}) },
      values: raw,
    };
  }

  const session = await recordSession();
  if (!session.ok) return { error: session.error, values: raw };
  const { supabase, userId } = session;
  const v = parsed.data;

  let oldPhoto: string | null = null;
  if (v.id) {
    const { data, error } = await supabase.from("tasting_notes").select("photo_path").eq("id", v.id).maybeSingle();
    if (error || !data) return { error: "記録が見つかりませんでした。", values: raw };
    oldPhoto = data.photo_path;
  }

  let photoPath = formData.get("removePhoto") === "on" ? null : oldPhoto;
  let uploaded: string | null = null;
  if (photo) {
    uploaded = await uploadPhoto(supabase, userId, "tasting", photo);
    if (!uploaded) return { error: "写真を保存できませんでした。別の写真でお試しください。", values: raw };
    photoPath = uploaded;
  }

  const row = {
    coffee_name: v.coffeeName,
    country: v.country,
    region: v.region,
    farm: v.farm,
    variety: v.variety,
    process: v.process,
    roast_level: v.roastLevel,
    shop_name: v.shopName,
    tasted_on: v.tastedOn,
    photo_path: photoPath,
    aroma_score: v.aroma,
    acidity_score: v.acidity,
    bitterness_score: v.bitterness,
    sweetness_score: v.sweetness,
    body_score: v.body,
    aftertaste_score: v.aftertaste,
    overall_score: v.overall,
    memo: v.memo,
  };

  let id = v.id;
  if (id) {
    const { error } = await supabase.from("tasting_notes").update(row).eq("id", id).eq("user_id", userId);
    if (error) {
      await removePhoto(supabase, uploaded);
      return { error: SAVE_FAILED, values: raw };
    }
  } else {
    const { data, error } = await supabase.from("tasting_notes").insert(row).select("id").single();
    if (error) {
      await removePhoto(supabase, uploaded);
      return { error: SAVE_FAILED, values: raw };
    }
    id = data.id;
  }

  // 差し替え・削除した古い写真を片付ける
  if (oldPhoto && oldPhoto !== photoPath) await removePhoto(supabase, oldPhoto);
  redirect(`/mypage/tasting/${id}?saved=1`);
}

export async function deleteTasting(formData: FormData): Promise<void> {
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) redirect("/mypage/tasting?error=delete");
  const session = await recordSession();
  if (!session.ok) redirect("/mypage/tasting?error=delete");
  const { supabase, userId } = session;
  const { data } = await supabase.from("tasting_notes").select("photo_path").eq("id", id.data).maybeSingle();
  const { error } = await supabase.from("tasting_notes").delete().eq("id", id.data).eq("user_id", userId);
  if (error) redirect("/mypage/tasting?error=delete");
  await removePhoto(supabase, data?.photo_path);
  redirect("/mypage/tasting?deleted=1");
}
