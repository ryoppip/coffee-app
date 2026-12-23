import "server-only";

import type { createSupabaseServerClient } from "@/lib/supabase/server";

type Client = NonNullable<Awaited<ReturnType<typeof createSupabaseServerClient>>>;

export const PHOTO_BUCKET = "user-photos";
export const PHOTO_MAX_BYTES = 4 * 1024 * 1024;
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

export type PhotoKind = "tasting" | "recipes" | "roasting";

/** フォームから送られた写真(未選択なら null) */
export function photoFromForm(formData: FormData): File | null {
  const file = formData.get("photo");
  return file instanceof File && file.size > 0 ? file : null;
}

/** 写真の形式と大きさを確かめる。問題があればエラー文を返す */
export function checkPhoto(file: File): string | null {
  if (!TYPES[file.type]) return "写真は JPEG・PNG・WebP の画像を選んでください。";
  if (file.size > PHOTO_MAX_BYTES) return "写真が大きすぎます(4MB まで)。";
  return null;
}

/** 本人のフォルダ(<user_id>/<種類>/…)に写真を保存し、パスを返す */
export async function uploadPhoto(supabase: Client, userId: string, kind: PhotoKind, file: File): Promise<string | null> {
  const ext = TYPES[file.type];
  if (!ext) return null;
  const path = `${userId}/${kind}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(PHOTO_BUCKET).upload(path, file, { contentType: file.type, upsert: false });
  return error ? null : path;
}

/** 写真を削除する(失敗しても記録の操作は止めない) */
export async function removePhoto(supabase: Client, path: string | null | undefined): Promise<void> {
  if (!path) return;
  await supabase.storage.from(PHOTO_BUCKET).remove([path]);
}

/** 非公開の写真を表示するための、期限付き URL(1時間) */
export async function signedPhotoUrls(supabase: Client, paths: readonly (string | null)[]): Promise<Map<string, string>> {
  const list = [...new Set(paths.filter((p): p is string => Boolean(p)))];
  const result = new Map<string, string>();
  if (list.length === 0) return result;
  const { data } = await supabase.storage.from(PHOTO_BUCKET).createSignedUrls(list, 3600);
  for (const item of data ?? []) if (item.path && item.signedUrl) result.set(item.path, item.signedUrl);
  return result;
}
