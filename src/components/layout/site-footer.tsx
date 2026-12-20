import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { MAIN_NAV } from "@/lib/navigation";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-line bg-cream/60 md:mt-32">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-10 px-5 py-14 text-center md:px-8 md:py-16">
        <Logo size="md" withKana asLink />
        <p className="font-display text-lg italic tracking-[0.08em] text-coffee-soft">
          Coffee, a moment to remember.
        </p>
        <nav aria-label="フッターナビゲーション">
          <ul className="flex flex-wrap justify-center gap-x-8 gap-y-3 text-[0.85rem] tracking-[0.12em] text-ink-muted">
            {MAIN_NAV.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="transition-colors hover:text-coffee">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <p className="text-xs tracking-[0.16em] text-ink-muted">© HITOTOKI</p>
      </div>
    </footer>
  );
}
