"use client";

import { useActionState } from "react";
import { Notice } from "@/components/ui/notice";
import { SubmitButton } from "@/components/ui/submit-button";
import { PREFECTURES } from "@/lib/cafes/labels";
import { type ImportState, importOsmCandidates } from "./actions";

export function ImportForm({ defaultPrefecture }: { defaultPrefecture: string }) {
  const [state, action] = useActionState<ImportState, FormData>(importOsmCandidates, {});
  return (
    <form action={action} className="flex flex-col gap-4 rounded-card border border-line bg-paper px-5 py-5 md:px-6">
      <div className="flex flex-col gap-1">
        <h2 className="heading-serif text-lg text-coffee">OpenStreetMap から候補を集める</h2>
        <p className="text-xs leading-relaxed text-ink-muted">
          選んだ県のカフェとコーヒー豆の店のうち、チェーン店を除いたものを候補に加えます。すでにある候補の確認の状態は変わりません。1分ほどかかることがあります。
        </p>
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-xs text-ink-muted">県</span>
          <select
            name="prefecture"
            defaultValue={defaultPrefecture}
            className="rounded-lg border border-line bg-ivory px-3 py-2.5 text-sm text-ink focus:border-coffee focus:outline-none"
          >
            {PREFECTURES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </label>
        <SubmitButton pendingLabel="集めています" size="md">
          候補を集める
        </SubmitButton>
      </div>
      {state.error ? <Notice tone="error">{state.error}</Notice> : null}
      {state.message ? <Notice tone="success">{state.message}</Notice> : null}
    </form>
  );
}
