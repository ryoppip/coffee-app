import type { Metadata } from "next";
import Link from "next/link";
import { Notice } from "@/components/ui/notice";
import { SectionHeading } from "@/components/ui/section-heading";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { SignupForm } from "./signup-form";

export const metadata: Metadata = { title: "新規登録" };

export default function SignupPage() {
  return (
    <div className="flex flex-col gap-10">
      <SectionHeading
        as="h1"
        eyebrow="Create account"
        title="はじめまして"
        description="登録すると、学習の進み具合や味わいの記録、抽出レシピや焙煎の記録を残せるようになります。"
      />
      {isSupabaseConfigured() ? null : (
        <Notice tone="info" title="認証は現在ご利用いただけません">
          Supabase の接続設定(環境変数)がまだありません。README の「環境構築」をご確認ください。
        </Notice>
      )}
      <SignupForm />
      <p className="text-center text-sm text-ink-muted">
        すでに登録済みの方は{" "}
        <Link href="/login" className="text-coffee underline underline-offset-4 hover:text-coffee-deep">
          ログイン
        </Link>
      </p>
    </div>
  );
}
