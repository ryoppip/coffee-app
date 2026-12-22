"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";
import { setCafeFavorite } from "@/app/cafes/actions";
import { Spinner } from "@/components/ui/spinner";

type Props = {
  cafeId: string;
  cafeName: string;
  initial: boolean;
  signedIn: boolean;
  /** 一覧のカード用の小さなハートボタン */
  compact?: boolean;
};

/** 店舗のお気に入りの切り替え(未ログイン時はログインへ案内) */
export function CafeFavoriteToggle({ cafeId, cafeName, initial, signedIn, compact = false }: Props) {
  const pathname = usePathname();
  const [saved, setSaved] = useState(initial);
  const [optimistic, setOptimistic] = useOptimistic(saved);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (!signedIn) {
    const href = `/login?next=${encodeURIComponent(pathname)}`;
    return compact ? (
      <Link
        href={href}
        aria-label={`ログインして「${cafeName}」をお気に入りに追加`}
        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line text-ink-muted transition-colors hover:border-coffee hover:text-coffee"
      >
        ♡
      </Link>
    ) : (
      <Link
        href={href}
        className="inline-flex items-center rounded-full border border-line px-4 py-2 text-xs tracking-[0.1em] text-ink-muted transition-colors hover:border-coffee hover:text-coffee"
      >
        ♡ お気に入りに追加(ログイン)
      </Link>
    );
  }

  const toggle = () => {
    const next = !optimistic;
    setError(null);
    startTransition(async () => {
      setOptimistic(next);
      const result = await setCafeFavorite(cafeId, next);
      if (result.ok) setSaved(next);
      else setError(result.error);
    });
  };

  const tone = optimistic ? "border-coffee bg-coffee text-ivory" : "border-line text-ink-muted hover:border-coffee hover:text-coffee";

  return (
    <div className={`flex flex-col gap-1 ${compact ? "items-end" : ""}`}>
      <button
        type="button"
        onClick={toggle}
        disabled={pending}
        aria-pressed={optimistic}
        aria-label={compact ? `「${cafeName}」をお気に入り` : "お気に入り"}
        className={
          compact
            ? `inline-flex h-9 w-9 items-center justify-center rounded-full border transition-colors duration-300 disabled:opacity-70 ${tone}`
            : `inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs tracking-[0.1em] transition-colors duration-300 disabled:opacity-70 ${tone}`
        }
      >
        {pending && !compact ? <Spinner className="h-3 w-3" /> : null}
        {compact ? (optimistic ? "♥" : "♡") : optimistic ? "♥ お気に入り済み" : "♡ お気に入りに追加"}
      </button>
      {error ? (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
