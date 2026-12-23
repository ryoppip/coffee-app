import Link from "next/link";

/** 記録ページのパンくず(マイページ / 記録の種類 / 現在のページ) */
export function RecordBreadcrumb({ items }: { items: readonly { href?: string; label: string }[] }) {
  return (
    <nav aria-label="パンくずリスト" className="font-mono text-[0.65rem] tracking-[0.14em] text-ink-muted uppercase">
      <Link href="/mypage" className="hover:text-coffee">
        マイページ
      </Link>
      {items.map((item) => (
        <span key={item.label}>
          <span className="mx-2 text-beige-deep">/</span>
          {item.href ? (
            <Link href={item.href} className="hover:text-coffee">
              {item.label}
            </Link>
          ) : (
            <span className="text-coffee">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

/** 並び替え・絞り込みのチップ */
export function FilterChip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`inline-block rounded-full border px-4 py-1.5 text-xs tracking-[0.08em] whitespace-nowrap transition-colors duration-300 ${
        active ? "border-coffee bg-coffee text-ivory" : "border-line bg-paper text-ink-muted hover:border-beige-deep hover:text-coffee"
      }`}
    >
      {children}
    </Link>
  );
}
