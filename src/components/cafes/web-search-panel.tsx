"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { PREFECTURES } from "@/lib/cafes/labels";
import { SEARCH_HINTS, buildHashtag, buildQuery, webSearchServices } from "@/lib/cafes/web-search";

type Props = {
  /** 最初に入れておく地域(県または市区町村)とキーワード(カフェ検索の条件から) */
  defaultArea?: string;
  defaultKeyword?: string;
  /** Google Places API のキーが設定されていれば、アプリの中で Google マップの結果を見られる */
  googleReady?: boolean;
};

const INPUT =
  "w-full rounded-lg border border-line bg-paper px-4 py-2.5 text-sm text-ink placeholder:text-ink-muted/60 focus:border-coffee focus:outline-none";

/**
 * Google・Google マップ・Instagram・X・TikTok・YouTube で、お店を探すパネル。
 * 地域とキーワードを入れ、「＋」のことばを足して、各サービスの検索を新しいタブで開く。
 */
export function WebSearchPanel({ defaultArea = "", defaultKeyword = "", googleReady = false }: Props) {
  const id = useId();
  const [area, setArea] = useState(defaultArea);
  const [keyword, setKeyword] = useState(defaultKeyword);
  const [hints, setHints] = useState<string[]>([]);

  const query = buildQuery(area, keyword, hints);
  const hashtag = buildHashtag(area, keyword, hints);
  const services = webSearchServices(query, hashtag);

  const toggle = (hint: string) => setHints((h) => (h.includes(hint) ? h.filter((x) => x !== hint) : [...h, hint]));

  return (
    <section aria-labelledby={`${id}-title`} className="flex flex-col gap-6 rounded-card border border-line bg-paper px-5 py-6 md:px-8 md:py-8">
      <div className="flex flex-col gap-2">
        <h2 id={`${id}-title`} className="heading-serif text-xl text-coffee">
          ウェブと SNS で探す
        </h2>
        <p className="text-sm leading-relaxed text-ink-muted">
          地域と気になることばを選ぶと、Google や Instagram などでそのまま探せます。新しいお店や、まだ載せていないお店も見つかります。
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-area`} className="text-xs tracking-[0.08em] text-ink-muted">
            地域(県・市区町村・駅など)
          </label>
          <input
            id={`${id}-area`}
            list={`${id}-areas`}
            value={area}
            onChange={(e) => setArea(e.target.value)}
            maxLength={40}
            placeholder="例:名古屋、岐阜駅、伊勢"
            className={INPUT}
          />
          <datalist id={`${id}-areas`}>
            {PREFECTURES.map((p) => (
              <option key={p} value={p} />
            ))}
          </datalist>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-keyword`} className="text-xs tracking-[0.08em] text-ink-muted">
            キーワード(店名・好みなど)
          </label>
          <input
            id={`${id}-keyword`}
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            maxLength={40}
            placeholder="例:エチオピア、カフェラテ"
            className={INPUT}
          />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <p className="text-xs tracking-[0.08em] text-ink-muted">ことばを足す</p>
        <ul className="flex flex-wrap gap-2">
          {SEARCH_HINTS.map((hint) => {
            const on = hints.includes(hint);
            return (
              <li key={hint}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggle(hint)}
                  className={`rounded-full border px-3 py-1.5 text-xs tracking-[0.04em] transition-colors ${
                    on ? "border-terracotta bg-terracotta text-ivory" : "border-line bg-ivory text-ink hover:border-beige-deep"
                  }`}
                >
                  <span aria-hidden="true" className="mr-1">
                    {on ? "✓" : "＋"}
                  </span>
                  {hint}
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="flex flex-col gap-3 border-t border-line pt-5">
        <p className="text-sm text-ink">
          <span className="text-xs tracking-[0.08em] text-ink-muted">検索することば:</span>
          <span className="ml-1 break-all text-coffee" aria-live="polite">
            {query}
          </span>
        </p>
        {googleReady ? (
          <Link
            href={`/cafes?${new URLSearchParams({ g: query })}#google-results`}
            className="self-start rounded-full bg-coffee px-6 py-2.5 text-sm tracking-[0.08em] text-ivory transition-colors hover:bg-coffee-deep"
          >
            Google マップの結果をここで見る
          </Link>
        ) : (
          <p className="self-start rounded-full border border-dashed border-line px-5 py-2 text-xs text-ink-muted">
            Google マップの結果をアプリの中で見る機能は準備中です
          </p>
        )}
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {services.map((s) => (
            <li key={s.id}>
              <a
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-full flex-col gap-0.5 rounded-lg border border-line bg-ivory px-4 py-3 transition-colors hover:border-coffee hover:bg-cream"
              >
                <span className="text-sm text-coffee">
                  {s.label}で探す<span className="sr-only">(新しいタブで開きます)</span>
                  <span aria-hidden="true" className="ml-1 text-xs text-ink-muted">
                    ↗
                  </span>
                </span>
                <span className="break-all text-[0.7rem] text-ink-muted">{s.note}</span>
              </a>
            </li>
          ))}
        </ul>
        <p className="text-xs leading-relaxed text-ink-muted">
          各サービスのページが新しいタブで開きます。Instagram・X・TikTok は、ログインが必要なことがあります。営業時間などは、お店の公式の情報でご確認ください。
        </p>
      </div>
    </section>
  );
}
