"use client";

import { useOptimistic, useState, useTransition } from "react";
import { setRecipeFavorite } from "./actions";

/** レシピのお気に入り切り替え */
export function RecipeFavoriteButton({ recipeId, name, initial, compact = false }: { recipeId: string; name: string; initial: boolean; compact?: boolean }) {
  const [saved, setSaved] = useState(initial);
  const [optimistic, setOptimistic] = useOptimistic(saved);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const toggle = () => {
    const next = !optimistic;
    setError(null);
    startTransition(async () => {
      setOptimistic(next);
      const result = await setRecipeFavorite(recipeId, next);
      if (result.ok) setSaved(next);
      else setError(result.error);
    });
  };

  const tone = optimistic ? "border-terracotta bg-terracotta text-ivory" : "border-line bg-paper text-ink-muted hover:border-coffee hover:text-coffee";
  return (
    <span className="inline-flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={toggle}
        disabled={pending}
        aria-pressed={optimistic}
        aria-label={compact ? `「${name}」をお気に入り` : "お気に入り"}
        className={`inline-flex items-center justify-center rounded-full border transition-colors duration-300 disabled:opacity-70 ${tone} ${
          compact ? "h-9 w-9" : "gap-2 px-4 py-2 text-xs tracking-[0.1em]"
        }`}
      >
        {compact ? (optimistic ? "♥" : "♡") : optimistic ? "♥ お気に入り" : "♡ お気に入りに追加"}
      </button>
      {error ? (
        <span role="alert" className="text-xs text-danger">
          {error}
        </span>
      ) : null}
    </span>
  );
}
