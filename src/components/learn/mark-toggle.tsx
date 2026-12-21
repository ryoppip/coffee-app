"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";
import { setArticleMark } from "@/app/learn/actions";
import { Spinner } from "@/components/ui/spinner";

type MarkToggleProps = {
  kind: "favorite" | "learned";
  articleId: string;
  initial: boolean;
  signedIn: boolean;
};

const TEXT = {
  favorite: { on: "♥ お気に入り済み", off: "♡ お気に入りに追加", aria: "お気に入り" },
  learned: { on: "✓ 学習済み", off: "学習済みにする", aria: "学習済み" },
} as const;

/** 記事のお気に入り・学習済みの切り替え(未ログイン時はログインへ案内) */
export function MarkToggle({ kind, articleId, initial, signedIn }: MarkToggleProps) {
  const pathname = usePathname();
  const [saved, setSaved] = useState(initial);
  const [optimistic, setOptimistic] = useOptimistic(saved);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const text = TEXT[kind];

  if (!signedIn) {
    return (
      <Link
        href={`/login?next=${encodeURIComponent(pathname)}`}
        className="inline-flex items-center rounded-full border border-line px-4 py-2 text-xs tracking-[0.1em] text-ink-muted transition-colors hover:border-coffee hover:text-coffee"
      >
        {text.off}(ログイン)
      </Link>
    );
  }

  const toggle = () => {
    const next = !optimistic;
    setError(null);
    startTransition(async () => {
      setOptimistic(next);
      const result = await setArticleMark(kind, articleId, next);
      if (result.ok) setSaved(next);
      else setError(result.error);
    });
  };

  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        onClick={toggle}
        disabled={pending}
        aria-pressed={optimistic}
        aria-label={text.aria}
        className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs tracking-[0.1em] transition-colors duration-300 disabled:opacity-70 ${
          optimistic
            ? kind === "learned"
              ? "border-olive bg-olive text-ivory"
              : "border-coffee bg-coffee text-ivory"
            : "border-line text-ink-muted hover:border-coffee hover:text-coffee"
        }`}
      >
        {pending ? <Spinner className="h-3 w-3" /> : null}
        {optimistic ? text.on : text.off}
      </button>
      {error ? (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
