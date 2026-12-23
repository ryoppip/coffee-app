import "server-only";

import { getCurrentUser } from "@/lib/auth/dal";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type Client = NonNullable<Awaited<ReturnType<typeof createSupabaseServerClient>>>;

/** Server Action 用:本人を確かめ、本人のセッションで動く Supabase クライアントを返す */
export async function recordSession(): Promise<{ ok: true; userId: string; supabase: Client } | { ok: false; error: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "ログインの有効期限が切れました。もう一度ログインしてください。" };
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, error: "Supabase の接続設定が見つかりません。" };
  return { ok: true, userId: user.id, supabase };
}

/** ILIKE 用に % と _ を打ち消す */
export function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (c) => `\\${c}`);
}
