import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";
import type { Database } from "@/types/database";
import { getSupabaseEnv } from "./env";

export type ServerSupabaseClient = ReturnType<typeof createServerClient<Database>>;

/**
 * Server Component / Server Action / Route Handler 用の Supabase クライアント。
 * cookies() を読むため、Server Component では <Suspense> の内側で呼ぶこと。
 * Supabase が未設定の場合は null。
 */
export async function createSupabaseServerClient(): Promise<ServerSupabaseClient | null> {
  // 環境変数の有無にかかわらず先に Cookie を読み、常にリクエスト時に描画されるようにする
  // (ビルド時に未ログイン状態が静的に焼き込まれるのを防ぐ)
  const cookieStore = await cookies();
  // Supabase Auth はセッションの有効期限確認で Date.now() を読む。Partial Prefetching では
  // cookies() だけでは先読み時に実行されうるため、connection() で「リクエスト時のみ」と明示する。
  await connection();
  const env = getSupabaseEnv();
  if (!env) return null;

  return createServerClient<Database>(env.url, env.publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Server Component からは Cookie を書き込めない。
          // セッションの更新は proxy.ts が担うため、ここでは無視してよい。
        }
      },
    },
  });
}
