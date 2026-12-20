"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/dal";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { type FieldErrors, profileSchema, toFieldErrors } from "@/lib/validation/auth";

export type ProfileState = {
  ok?: boolean;
  error?: string;
  fieldErrors?: FieldErrors<"displayName" | "bio">;
};

export async function updateProfile(_prev: ProfileState, formData: FormData): Promise<ProfileState> {
  // Server Action は外部から直接呼べるため、ここでも必ず本人確認する
  const user = await getCurrentUser();
  if (!user) return { error: "ログインの有効期限が切れました。もう一度ログインしてください。" };

  const parsed = profileSchema.safeParse({
    displayName: formData.get("displayName") ?? "",
    bio: formData.get("bio") ?? "",
  });
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Supabase の接続設定が見つかりません。" };

  const { error } = await supabase
    .from("profiles")
    .update({ display_name: parsed.data.displayName, bio: parsed.data.bio })
    .eq("id", user.id);

  if (error) return { error: "プロフィールを保存できませんでした。時間をおいて再度お試しください。" };

  revalidatePath("/mypage");
  return { ok: true };
}
