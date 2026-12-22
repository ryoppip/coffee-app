import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { MAIN_NAV } from "@/lib/navigation";

export function SiteFooter() {
  return (
    <footer className="relative mt-24 overflow-hidden bg-coffee-deep text-ivory md:mt-32">
      <div aria-hidden="true" className="bg-contour-light absolute inset-0" />
      <div className="relative mx-auto flex max-w-6xl flex-col gap-12 px-5 py-16 md:px-8 md:py-20">
        <div className="flex flex-col gap-10 md:flex-row md:items-end md:justify-between">
          <div className="flex flex-col gap-6">
            <Logo size="md" withTagline asLink inverted />
            <p className="heading-serif max-w-sm text-[0.95rem] leading-loose text-beige">一杯の珈琲が、人生を変える一瞬になる。</p>
          </div>
          <nav aria-label="フッターナビゲーション">
            <ul className="grid grid-cols-2 gap-x-10 gap-y-3 text-[0.85rem] tracking-[0.12em] sm:grid-cols-3">
              {MAIN_NAV.map((item, i) => (
                <li key={item.href}>
                  <Link href={item.href} className="group inline-flex items-baseline gap-2 text-ivory/80 transition-colors hover:text-ivory">
                    <span aria-hidden="true" className="font-mono text-[0.6rem] text-terracotta">
                      {String(i).padStart(2, "0")}
                    </span>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="flex flex-col gap-3 border-t border-ivory/15 pt-6 font-mono text-[0.62rem] tracking-[0.2em] text-beige/80 uppercase sm:flex-row sm:justify-between">
          <span>© Coffee Roads</span>
          <span>From origin to your cup</span>
        </div>
      </div>
    </footer>
  );
}
