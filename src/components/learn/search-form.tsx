import Form from "next/form";
import type { Category } from "@/lib/content/articles";
import { LEVELS } from "@/lib/content/labels";

type SearchFormProps = {
  categories?: readonly Category[];
  defaults?: { q?: string; category?: string; level?: string; tag?: string };
  /** カテゴリ・レベルの絞り込みも表示する */
  withFilters?: boolean;
};

const SELECT =
  "w-full appearance-none rounded-lg border border-line bg-paper px-4 py-2.5 text-sm text-ink focus:border-coffee focus:outline-none";

/** 図鑑のキーワード検索(GET で /learn/articles へ) */
export function SearchForm({ categories = [], defaults = {}, withFilters = false }: SearchFormProps) {
  return (
    <Form action="/learn/articles" role="search" className="flex flex-col gap-3">
      <div className="flex gap-2">
        <label htmlFor="q" className="sr-only">
          キーワード
        </label>
        <input
          id="q"
          name="q"
          type="search"
          defaultValue={defaults.q}
          maxLength={60}
          placeholder="キーワードで探す(例:ゲイシャ、ナチュラル、抽出比率)"
          className="min-w-0 flex-1 rounded-full border border-line bg-paper px-5 py-3 text-[0.95rem] placeholder:text-ink-muted/60 focus:border-coffee focus:outline-none"
        />
        <button
          type="submit"
          className="shrink-0 rounded-full bg-coffee px-6 text-sm tracking-[0.14em] text-ivory transition-colors hover:bg-coffee-deep"
        >
          探す
        </button>
      </div>
      {withFilters ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="category" className="sr-only">
              カテゴリ
            </label>
            <select id="category" name="category" defaultValue={defaults.category ?? ""} className={SELECT}>
              <option value="">すべてのカテゴリ</option>
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="level" className="sr-only">
              レベル
            </label>
            <select id="level" name="level" defaultValue={defaults.level ?? ""} className={SELECT}>
              <option value="">すべてのレベル</option>
              {LEVELS.map((l) => (
                <option key={l.value} value={l.value}>
                  {l.en} {l.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      ) : null}
      {defaults.tag ? <input type="hidden" name="tag" value={defaults.tag} /> : null}
    </Form>
  );
}
