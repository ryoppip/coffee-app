"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MAIN_NAV, isActivePath } from "@/lib/navigation";

/** PC・タブレット用のヘッダーナビ(マイページはヘッダー右側の認証エリアに置く) */
export function DesktopNav() {
  return <DesktopNavView pathname={usePathname()} />;
}

/** 現在地の強調なしでも描画できる本体(pathname が null のときは強調しない) */
export function DesktopNavView({ pathname }: { pathname: string | null }) {
  const items = MAIN_NAV.filter((item) => item.href !== "/mypage");

  return (
    <nav aria-label="メインナビゲーション" className="hidden md:block">
      <ul className="flex items-center gap-9">
        {items.map((item) => {
          const active = pathname !== null && isActivePath(pathname, item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`group relative py-2 text-[0.9rem] tracking-[0.14em] transition-colors duration-300 ${
                  active ? "text-coffee" : "text-ink-muted hover:text-coffee"
                }`}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 -bottom-0.5 mx-auto h-px bg-coffee transition-all duration-500 ease-calm ${
                    active ? "w-full" : "w-0 group-hover:w-full"
                  }`}
                />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
