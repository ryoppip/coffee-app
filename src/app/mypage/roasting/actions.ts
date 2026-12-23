"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { checkPhoto, photoFromForm, removePhoto, uploadPhoto } from "@/lib/records/photos";
import { recordSession } from "@/lib/records/session";
import { type FieldErrors, toFieldErrors } from "@/lib/validation/auth";
import { type RoastFormField, roastFormSchema } from "@/lib/validation/records";

export type RoastFormValues = Record<RoastFormField, string>;

export type RoastFormState = {
  error?: string;
  fieldErrors?: FieldErrors<RoastFormField | "photo">;
  values?: RoastFormValues;
};

const FIELDS = [
  "id",
  "beanName",
  "country",
  "region",
  "variety",
  "process",
  "greenSupplier",
  "roastedOn",
  "roasterMachine",
  "greenWeightG",
  "roastedWeightG",
  "durationSeconds",
  "chargeTempC",
  "dropTempC",
  "firstCrackSeconds",
  "secondCrackSeconds",
  "roastLevel",
  "notes",
  "rating",
] as const satisfies readonly RoastFormField[];

const SAVE_FAILED = "保存できませんでした。時間をおいて再度お試しください。";

type Session = Extract<Awaited<ReturnType<typeof recordSession>>, { ok: true }>;

/** 豆の名前で生豆を探し、なければ登録する(豆ごとの記録管理のため) */
async function ensureGreenBean(
  { supabase, userId }: Session,
  bean: { name: string; country: string | null; region: string | null; variety: string | null; process: string | null; supplier: string | null },
): Promise<string | null> {
  const { data: found } = await supabase.from("green_beans").select("id").eq("user_id", userId).eq("name", bean.name).maybeSingle();
  if (found) return found.id;
  const { data: created } = await supabase.from("green_beans").insert(bean).select("id").single();
  if (created) return created.id;
  // 同時に登録された場合に備えて、もう一度探す
  const { data: again } = await supabase.from("green_beans").select("id").eq("user_id", userId).eq("name", bean.name).maybeSingle();
  return again?.id ?? null;
}

export async function saveRoast(_prev: RoastFormState, formData: FormData): Promise<RoastFormState> {
  const raw = Object.fromEntries(FIELDS.map((f) => [f, String(formData.get(f) ?? "")])) as RoastFormValues;
  const parsed = roastFormSchema.safeParse(raw);
  const photo = photoFromForm(formData);
  const photoError = photo ? checkPhoto(photo) : null;
  if (!parsed.success || photoError) {
    return {
      error: "入力内容を確認してください。",
      fieldErrors: { ...(parsed.success ? {} : toFieldErrors<RoastFormField>(parsed.error)), ...(photoError ? { photo: photoError } : {}) },
      values: raw,
    };
  }

  const session = await recordSession();
  if (!session.ok) return { error: session.error, values: raw };
  const { supabase, userId } = session;
  const v = parsed.data;

  let oldPhoto: string | null = null;
  if (v.id) {
    const { data, error } = await supabase.from("roasting_records").select("photo_path").eq("id", v.id).eq("user_id", userId).maybeSingle();
    if (error || !data) return { error: "焙煎記録が見つかりませんでした。", values: raw };
    oldPhoto = data.photo_path;
  }

  let photoPath = formData.get("removePhoto") === "on" ? null : oldPhoto;
  let uploaded: string | null = null;
  if (photo) {
    uploaded = await uploadPhoto(supabase, userId, "roasting", photo);
    if (!uploaded) return { error: "写真を保存できませんでした。別の写真でお試しください。", values: raw };
    photoPath = uploaded;
  }

  const greenBeanId = await ensureGreenBean(session, {
    name: v.beanName,
    country: v.country,
    region: v.region,
    variety: v.variety,
    process: v.process,
    supplier: v.greenSupplier,
  });

  const row = {
    green_bean_id: greenBeanId,
    bean_name: v.beanName,
    country: v.country,
    region: v.region,
    variety: v.variety,
    process: v.process,
    green_supplier: v.greenSupplier,
    roasted_on: v.roastedOn,
    roaster_machine: v.roasterMachine,
    green_weight_g: v.greenWeightG,
    roasted_weight_g: v.roastedWeightG,
    duration_seconds: v.durationSeconds,
    charge_temp_c: v.chargeTempC,
    drop_temp_c: v.dropTempC,
    first_crack_seconds: v.firstCrackSeconds,
    second_crack_seconds: v.secondCrackSeconds,
    roast_level: v.roastLevel,
    notes: v.notes,
    rating: v.rating,
    photo_path: photoPath,
  };

  let id = v.id;
  if (id) {
    const { error } = await supabase.from("roasting_records").update(row).eq("id", id).eq("user_id", userId);
    if (error) {
      await removePhoto(supabase, uploaded);
      return { error: SAVE_FAILED, values: raw };
    }
  } else {
    const { data, error } = await supabase.from("roasting_records").insert(row).select("id").single();
    if (error) {
      await removePhoto(supabase, uploaded);
      return { error: SAVE_FAILED, values: raw };
    }
    id = data.id;
  }

  if (oldPhoto && oldPhoto !== photoPath) await removePhoto(supabase, oldPhoto);
  redirect(`/mypage/roasting/${id}?saved=1`);
}

export async function deleteRoast(formData: FormData): Promise<void> {
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) redirect("/mypage/roasting?error=delete");
  const session = await recordSession();
  if (!session.ok) redirect("/mypage/roasting?error=delete");
  const { supabase, userId } = session;
  const { data } = await supabase.from("roasting_records").select("photo_path").eq("id", id.data).eq("user_id", userId).maybeSingle();
  const { error } = await supabase.from("roasting_records").delete().eq("id", id.data).eq("user_id", userId);
  if (error) redirect("/mypage/roasting?error=delete");
  await removePhoto(supabase, data?.photo_path);
  redirect("/mypage/roasting?deleted=1");
}
