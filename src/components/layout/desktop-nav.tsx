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
      <ul className="flex items-center gap-5 lg:gap-8">
        {items.map((item, i) => {
          const active = pathname !== null && isActivePath(pathname, item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`group relative flex items-baseline gap-1.5 py-2 text-[0.9rem] whitespace-nowrap tracking-[0.12em] transition-colors duration-300 ${
                  active ? "text-coffee" : "text-ink-muted hover:text-coffee"
                }`}
              >
                <span aria-hidden="true" className={`hidden font-mono text-[0.6rem] tracking-normal lg:inline ${active ? "text-terracotta" : "text-beige-deep"}`}>
                  {String(i).padStart(2, "0")}
                </span>
                {item.label}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 -bottom-0.5 h-0.5 origin-left bg-terracotta transition-transform duration-500 ease-calm ${
                    active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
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
