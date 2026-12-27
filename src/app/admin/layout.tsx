import Link from "next/link";
import { Container } from "@/components/ui/container";

const LINKS = [
  { href: "/admin/articles", label: "図鑑の記事" },
  { href: "/admin/cafes", label: "お店" },
  { href: "/admin/cafes/candidates", label: "お店の候補" },
] as const;

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Container className="py-12 md:py-16">
      <div className="mb-8 flex flex-wrap items-center gap-x-6 gap-y-3">
        <p className="inline-block rounded-full bg-coffee px-3 py-1 text-[0.7rem] tracking-[0.16em] text-ivory">管理画面</p>
        <nav aria-label="管理メニュー">
          <ul className="flex gap-5 text-sm">
            {LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-ink-muted underline-offset-4 hover:text-coffee hover:underline">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      {children}
    </Container>
  );
}
