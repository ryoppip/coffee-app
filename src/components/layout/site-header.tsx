import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/brand/logo";
import { getCurrentUser } from "@/lib/auth/dal";
import { DesktopNav, DesktopNavView } from "./desktop-nav";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-coffee/15 bg-ivory/92 backdrop-blur-sm">
      {/* 地図帳の柱のような細い帯 */}
      <div className="hidden border-b border-coffee/10 bg-coffee text-ivory/80 md:block">
        <div className="mx-auto flex h-7 max-w-6xl items-center justify-between px-8 font-mono text-[0.62rem] tracking-[0.2em] uppercase">
          <span>An atlas for coffee lovers</span>
          <span aria-hidden="true">N 35°10′ · E 136°54′ — Tokai Route</span>
        </div>
      </div>
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-5 md:h-[4.5rem] md:px-8">
        <Logo size="sm" asLink />
        {/* 文字を大きく表示している環境でも、項目が1文字ずつ折り返さないよう nowrap と狭めの間隔にする */}
        <div className="flex items-center gap-6 lg:gap-10">
          <Suspense fallback={<DesktopNavView pathname={null} />}>
            <DesktopNav />
          </Suspense>
          <Suspense fallback={<HeaderAuthFallback />}>
            <HeaderAuth />
          </Suspense>
        </div>
      </div>
    </header>
  );
}

/** ログイン状態に応じたヘッダー右側(セッションを読むため Suspense 内で描画) */
async function HeaderAuth() {
  const user = await getCurrentUser();

  if (user) {
    return (
      <Link
        href="/mypage"
        className="hidden rounded-md border border-coffee px-5 py-1.5 text-[0.85rem] whitespace-nowrap tracking-[0.12em] text-coffee transition-colors duration-300 hover:bg-coffee hover:text-ivory md:inline-block"
      >
        マイページ
      </Link>
    );
  }

  return (
    <Link
      href="/login"
      className="rounded-md border border-coffee px-4 py-1.5 text-[0.8rem] whitespace-nowrap tracking-[0.12em] text-coffee transition-colors duration-300 hover:bg-coffee hover:text-ivory md:px-5 md:text-[0.85rem]"
    >
      ログイン
    </Link>
  );
}

function HeaderAuthFallback() {
  return <span aria-hidden="true" className="inline-block h-8 w-20 rounded-md bg-cream md:w-24" />;
}
