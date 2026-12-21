import "server-only";

import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { getSupabaseEnv } from "./env";

/**
 * 公開コンテンツ(記事・コースなど)を読むための、セッションを持たないクライアント。
 * Cookie を読まないので "use cache" の内側で使える。RLS により公開済みのデータだけが返る。
 */
export function createSupabasePublicClient() {
  const env = getSupabaseEnv();
  if (!env) return null;
  return createClient<Database>(env.url, env.publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
