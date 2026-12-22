"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/dal";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type FavoriteResult = { ok: true } | { ok: false; error: string; needsLogin?: boolean };

/** 店舗のお気に入りを切り替える */
export async function setCafeFavorite(cafeId: string, on: boolean): Promise<FavoriteResult> {
  if (!z.uuid().safeParse(cafeId).success || typeof on !== "boolean") return { ok: false, error: "お店が見つかりません。" };
  const user = await getCurrentUser();
  if (!user) return { ok: false, needsLogin: true, error: "ログインするとお気に入りを保存できます。" };
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, error: "Supabase の接続設定が見つかりません。" };

  const { error } = on
    ? await supabase
        .from("user_favorite_cafes")
        .upsert({ user_id: user.id, cafe_id: cafeId }, { onConflict: "user_id,cafe_id", ignoreDuplicates: true })
    : await supabase.from("user_favorite_cafes").delete().eq("user_id", user.id).eq("cafe_id", cafeId);

  if (error) return { ok: false, error: "保存できませんでした。時間をおいて再度お試しください。" };
  refresh();
  return { ok: true };
}
