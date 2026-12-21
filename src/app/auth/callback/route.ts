import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@/lib/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const OTP_TYPES: readonly EmailOtpType[] = ["signup", "invite", "magiclink", "recovery", "email_change", "email"];

function isOtpType(value: string | null): value is EmailOtpType {
  return value !== null && (OTP_TYPES as readonly string[]).includes(value);
}

/**
 * 確認メールのリンク先。
 * - 既定のテンプレート(PKCE):?code=... をセッションに交換する
 * - カスタムテンプレート:?token_hash=...&type=... を検証する
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const next = safeNextPath(searchParams.get("next"));
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");

  // Supabase 側で検証に失敗した場合(期限切れ・使用済みのリンクなど)はエラー内容が付いて戻ってくる
  const upstreamError = searchParams.get("error_code");
  if (upstreamError) {
    console.warn(`[auth/callback] ${upstreamError}: ${searchParams.get("error_description") ?? ""}`);
    return redirectToLogin(origin, upstreamError === "otp_expired" ? "link_expired" : "auth_callback");
  }

  const supabase = await createSupabaseServerClient();
  if (supabase) {
    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) return NextResponse.redirect(new URL(next, origin));
      // よくある原因:登録したのとは別のブラウザ(メールアプリ内ブラウザなど)でリンクを開いた
      console.warn(`[auth/callback] exchangeCodeForSession: ${error.code ?? ""} ${error.message}`);
    } else if (tokenHash && isOtpType(type)) {
      const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
      if (!error) return NextResponse.redirect(new URL(next, origin));
      console.warn(`[auth/callback] verifyOtp: ${error.code ?? ""} ${error.message}`);
    }
  }

  return redirectToLogin(origin, "auth_callback");
}

function redirectToLogin(origin: string, reason: "auth_callback" | "link_expired") {
  return NextResponse.redirect(new URL(`/login?error=${reason}`, origin));
}
