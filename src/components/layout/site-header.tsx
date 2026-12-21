import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/brand/logo";
import { getCurrentUser } from "@/lib/auth/dal";
import { DesktopNav, DesktopNavView } from "./desktop-nav";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-ivory/90 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 md:h-20 md:px-8">
        <Logo size="sm" asLink />
        <div className="flex items-center gap-10">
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
        className="hidden rounded-full border border-coffee/25 px-5 py-1.5 text-[0.85rem] tracking-[0.12em] text-coffee transition-colors duration-300 hover:border-coffee hover:bg-coffee hover:text-ivory md:inline-block"
      >
        マイページ
      </Link>
    );
  }

  return (
    <Link
      href="/login"
      className="rounded-full border border-coffee/25 px-4 py-1.5 text-[0.8rem] tracking-[0.12em] text-coffee transition-colors duration-300 hover:border-coffee hover:bg-coffee hover:text-ivory md:px-5 md:text-[0.85rem]"
    >
      ログイン
    </Link>
  );
}

function HeaderAuthFallback() {
  return <span aria-hidden="true" className="inline-block h-8 w-20 rounded-full bg-cream md:w-24" />;
}
