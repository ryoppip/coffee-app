"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/dal";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { type FieldErrors, profileSchema, toFieldErrors } from "@/lib/validation/auth";

export type ProfileState = {
  ok?: boolean;
  error?: string;
  fieldErrors?: FieldErrors<"displayName" | "bio">;
  /** 送信された値(送信後に入力欄が初期値へ戻っても、入力内容を保つため) */
  values?: { displayName: string; bio: string };
};

export async function updateProfile(_prev: ProfileState, formData: FormData): Promise<ProfileState> {
  // Server Action は外部から直接呼べるため、ここでも必ず本人確認する
  const user = await getCurrentUser();
  if (!user) return { error: "ログインの有効期限が切れました。もう一度ログインしてください。" };

  const values = {
    displayName: String(formData.get("displayName") ?? ""),
    bio: String(formData.get("bio") ?? ""),
  };
  const parsed = profileSchema.safeParse(values);
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error), values };

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Supabase の接続設定が見つかりません。", values };

  const { error } = await supabase
    .from("profiles")
    .update({ display_name: parsed.data.displayName, bio: parsed.data.bio })
    .eq("id", user.id);

  if (error) return { error: "プロフィールを保存できませんでした。時間をおいて再度お試しください。", values };

  revalidatePath("/mypage");
  return { ok: true, values: { displayName: parsed.data.displayName, bio: parsed.data.bio } };
}
