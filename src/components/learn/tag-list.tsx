import Link from "next/link";

export function TagList({ tags, activeTag }: { tags: readonly string[]; activeTag?: string }) {
  if (tags.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-2" aria-label="タグ">
      {tags.map((tag) => {
        const active = tag === activeTag;
        return (
          <li key={tag}>
            <Link
              href={active ? "/learn/articles" : `/learn/articles?tag=${encodeURIComponent(tag)}`}
              aria-current={active ? "true" : undefined}
              className={`inline-block rounded-full border px-3 py-1 text-xs tracking-[0.06em] transition-colors duration-300 ${
                active
                  ? "border-coffee bg-coffee text-ivory"
                  : "border-line bg-paper text-ink-muted hover:border-beige-deep hover:text-coffee"
              }`}
            >
              #{tag}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
