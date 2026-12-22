"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MAIN_NAV, isActivePath } from "@/lib/navigation";
import { NavIcon } from "./nav-icon";

/** スマートフォン用の下部固定ナビゲーション */
export function BottomNav() {
  return <BottomNavView pathname={usePathname()} />;
}

/** 現在地の強調なしでも描画できる本体(pathname が null のときは強調しない) */
export function BottomNavView({ pathname }: { pathname: string | null }) {

  return (
    <nav
      aria-label="メインナビゲーション"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/95 backdrop-blur-sm md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {MAIN_NAV.map((item) => {
          const active = pathname !== null && isActivePath(pathname, item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center gap-1 pt-2.5 pb-2 text-[0.65rem] tracking-[0.08em] transition-colors duration-300 ${
                  active ? "text-coffee" : "text-ink-muted"
                }`}
              >
                <NavIcon name={item.icon} className="h-[22px] w-[22px]" />
                <span>{item.label}</span>
                <span
                  aria-hidden="true"
                  className={`h-1 w-1 rounded-full transition-colors ${active ? "bg-terracotta" : "bg-transparent"}`}
                />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
