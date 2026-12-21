import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Notice } from "@/components/ui/notice";
import { SectionHeading } from "@/components/ui/section-heading";
import { safeNextPath } from "@/lib/navigation";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "ログイン" };

const CALLBACK_ERRORS: Record<string, string> = {
  auth_callback:
    "メール確認を完了できませんでした。登録したときと同じブラウザでリンクを開いたかご確認のうえ、ログインをお試しください。",
  link_expired:
    "確認リンクの有効期限が切れているか、すでに使われています。メールアドレスの確認が済んでいれば、そのままログインできます。",
};

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <div className="flex flex-col gap-10">
      <SectionHeading
        as="h1"
        eyebrow="Sign in"
        title="おかえりなさい"
        description="学びの続きや、これまでの記録はログイン後にご覧いただけます。"
      />
      {isSupabaseConfigured() ? null : (
        <Notice tone="info" title="認証は現在ご利用いただけません">
          Supabase の接続設定(環境変数)がまだありません。README の「環境構築」をご確認ください。
        </Notice>
      )}
      <Suspense fallback={<LoginForm next="/mypage" />}>
        <LoginFormWithParams searchParams={searchParams} />
      </Suspense>
      <p className="text-center text-sm text-ink-muted">
        はじめての方は{" "}
        <Link href="/signup" className="text-coffee underline underline-offset-4 hover:text-coffee-deep">
          新規登録
        </Link>
      </p>
    </div>
  );
}

async function LoginFormWithParams({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const params = await searchParams;
  const next = safeNextPath(params.next);
  const errorKey = typeof params.error === "string" ? params.error : undefined;
  const callbackError = errorKey ? CALLBACK_ERRORS[errorKey] : undefined;

  return (
    <div className="flex flex-col gap-6">
      {callbackError ? <Notice tone="error">{callbackError}</Notice> : null}
      <LoginForm next={next} />
    </div>
  );
}
