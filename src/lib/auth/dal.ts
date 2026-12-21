import "server-only";

import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ProfileRow } from "@/types/database";

export type CurrentUser = {
  id: string;
  email: string | null;
};

export type CurrentProfile = Pick<ProfileRow, "display_name" | "bio" | "role" | "created_at">;

/**
 * ログイン中のユーザー(未ログイン・Supabase 未設定なら null)。
 * 1リクエスト内では React の cache で1回だけ認証サーバーに問い合わせる。
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return { id: data.user.id, email: data.user.email ?? null };
});

/** ログイン必須のページ・処理で使う。未ログインならログイン画面へ。 */
export async function requireUser(nextPath: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  return user;
}

export const getCurrentProfile = cache(async (): Promise<CurrentProfile | null> => {
  const user = await getCurrentUser();
  if (!user) return null;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("profiles")
    .select("display_name, bio, role, created_at")
    .eq("id", user.id)
    .maybeSingle();

  if (error) throw new Error(`プロフィールの取得に失敗しました: ${error.message}`);
  return data;
});

/** 管理者専用のページ・処理で使う。管理者でなければ 404(管理画面の存在を知らせない)。 */
export async function requireAdmin(nextPath: string): Promise<CurrentUser> {
  const user = await requireUser(nextPath);
  const profile = await getCurrentProfile();
  if (profile?.role !== "admin") notFound();
  return user;
}

/** Server Action 用:管理者なら true */
export async function isCurrentUserAdmin(): Promise<boolean> {
  const profile = await getCurrentProfile();
  return profile?.role === "admin";
}
