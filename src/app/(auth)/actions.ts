"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { authErrorMessage } from "@/lib/auth/error-messages";
import { safeNextPath } from "@/lib/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { type FieldErrors, loginSchema, signupSchema, toFieldErrors } from "@/lib/validation/auth";

const NOT_CONFIGURED = "Supabase の接続設定が見つかりません。README の手順で環境変数を設定してください。";

export type LoginState = {
  error?: string;
  fieldErrors?: FieldErrors<"email" | "password">;
  values?: { email: string };
};

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const raw = { email: formData.get("email"), password: formData.get("password") };
  const values = { email: typeof raw.email === "string" ? raw.email : "" };
  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error), values };

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: NOT_CONFIGURED, values };

  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    return { error: authErrorMessage(error.code, "ログインできませんでした。時間をおいて再度お試しください。"), values };
  }

  redirect(safeNextPath(formData.get("next")));
}

export type SignupState = {
  error?: string;
  fieldErrors?: FieldErrors<"displayName" | "email" | "password" | "passwordConfirm">;
  values?: { displayName: string; email: string };
  /** 確認メールを送信した場合のメールアドレス */
  sentTo?: string;
};

export async function signup(_prev: SignupState, formData: FormData): Promise<SignupState> {
  const raw = {
    displayName: formData.get("displayName"),
    email: formData.get("email"),
    password: formData.get("password"),
    passwordConfirm: formData.get("passwordConfirm"),
  };
  const values = {
    displayName: typeof raw.displayName === "string" ? raw.displayName : "",
    email: typeof raw.email === "string" ? raw.email : "",
  };
  const parsed = signupSchema.safeParse(raw);
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error), values };

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: NOT_CONFIGURED, values };

  const origin = await getSiteOrigin();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { display_name: parsed.data.displayName },
      emailRedirectTo: `${origin}/auth/callback?next=/mypage`,
    },
  });

  if (error) {
    return { error: authErrorMessage(error.code, "登録できませんでした。時間をおいて再度お試しください。"), values };
  }

  // メール確認が無効なプロジェクトでは、その場でセッションが発行される
  if (data.session) redirect("/mypage");

  return { sentTo: parsed.data.email };
}

export async function logout(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  if (supabase) await supabase.auth.signOut();
  redirect("/");
}

/** 確認メールのリンク先。NEXT_PUBLIC_SITE_URL を優先し、なければリクエスト元から求める。 */
async function getSiteOrigin(): Promise<string> {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (configured) return configured.replace(/\/$/, "");

  const h = await headers();
  const origin = h.get("origin");
  if (origin) return origin;
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}
