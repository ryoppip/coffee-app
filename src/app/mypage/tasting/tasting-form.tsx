"use client";

import { useActionState } from "react";
import { PhotoField } from "@/components/records/photo-field";
import { ScoreInput } from "@/components/records/score";
import { TextAreaField, TextField } from "@/components/ui/form-field";
import { Notice } from "@/components/ui/notice";
import { SubmitButton } from "@/components/ui/submit-button";
import { PROCESS_SUGGESTIONS, ROAST_LEVELS, TASTE_SCORES } from "@/lib/records/labels";
import type { TastingNoteRow } from "@/types/database";
import { type TastingFormState, type TastingFormValues, saveTasting } from "./actions";

export type EditableTasting = Omit<TastingNoteRow, "user_id" | "cafe_id" | "search_text" | "created_at" | "updated_at">;

export const SELECT =
  "w-full rounded-lg border border-line bg-paper px-4 py-3 text-[0.95rem] text-ink focus:border-coffee focus:outline-none";

const s = (n: number | null) => (n === null ? "" : String(n));

function toValues(note: EditableTasting | null, today: string): TastingFormValues {
  return {
    id: note?.id ?? "",
    coffeeName: note?.coffee_name ?? "",
    country: note?.country ?? "",
    region: note?.region ?? "",
    farm: note?.farm ?? "",
    variety: note?.variety ?? "",
    process: note?.process ?? "",
    roastLevel: note?.roast_level ?? "",
    shopName: note?.shop_name ?? "",
    tastedOn: note?.tasted_on ?? today,
    aroma: s(note?.aroma_score ?? null),
    acidity: s(note?.acidity_score ?? null),
    bitterness: s(note?.bitterness_score ?? null),
    sweetness: s(note?.sweetness_score ?? null),
    body: s(note?.body_score ?? null),
    aftertaste: s(note?.aftertaste_score ?? null),
    overall: s(note?.overall_score ?? null),
    memo: note?.memo ?? "",
  };
}

export function TastingForm({ note, photoUrl, today }: { note: EditableTasting | null; photoUrl: string | null; today: string }) {
  const [state, formAction] = useActionState<TastingFormState, FormData>(saveTasting, {});
  const fe = state.fieldErrors ?? {};
  const v = state.values ?? toValues(note, today);

  return (
    <form action={formAction} noValidate className="flex flex-col gap-10">
      {state.error ? <Notice tone="error">{state.error}</Notice> : null}
      <input type="hidden" name="id" value={note?.id ?? ""} />

      <fieldset className="flex flex-col gap-6">
        <legend className="eyebrow mb-5">01 — The coffee</legend>
        <TextField label="コーヒー名" name="coffeeName" required defaultValue={v.coffeeName} error={fe.coffeeName} maxLength={100} hint="例:エチオピア イルガチェフェ G1" />
        <div className="grid gap-6 md:grid-cols-2">
          <TextField label="飲んだ日" name="tastedOn" type="date" required defaultValue={v.tastedOn} error={fe.tastedOn} />
          <TextField label="購入店舗" name="shopName" defaultValue={v.shopName} error={fe.shopName} maxLength={100} />
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          <TextField label="生産国" name="country" defaultValue={v.country} error={fe.country} maxLength={60} />
          <TextField label="地域" name="region" defaultValue={v.region} error={fe.region} maxLength={60} />
          <TextField label="農園" name="farm" defaultValue={v.farm} error={fe.farm} maxLength={100} />
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          <TextField label="品種" name="variety" defaultValue={v.variety} error={fe.variety} maxLength={60} />
          <TextField label="精製方法" name="process" list="process-options" defaultValue={v.process} error={fe.process} maxLength={60} />
          <div className="flex flex-col gap-2">
            <label htmlFor="roastLevel" className="text-sm tracking-[0.08em]">
              焙煎度
            </label>
            <select id="roastLevel" name="roastLevel" defaultValue={v.roastLevel} className={SELECT}>
              <option value="">わからない・未記入</option>
              {ROAST_LEVELS.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}({r.depth})
                </option>
              ))}
            </select>
          </div>
        </div>
        <datalist id="process-options">
          {PROCESS_SUGGESTIONS.map((p) => (
            <option key={p} value={p} />
          ))}
        </datalist>
      </fieldset>

      <fieldset className="flex flex-col gap-6 border-t border-line pt-8">
        <legend className="eyebrow mb-5">02 — Tasting</legend>
        <p className="text-xs leading-relaxed text-ink-muted">5段階で記録します(1 = 弱い・控えめ、5 = 強い・はっきり)。迷ったら「未評価」のままで構いません。</p>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {TASTE_SCORES.map((t) => (
            <ScoreInput key={t.field} name={t.field} label={t.label} defaultValue={v[t.field]} error={fe[t.field]} />
          ))}
        </div>
        <div className="rounded-card border border-coffee/20 bg-paper p-5">
          <ScoreInput name="overall" label="総合評価(1 = いまひとつ、5 = とても好き)" defaultValue={v.overall} error={fe.overall} />
        </div>
        <TextAreaField label="自由メモ" name="memo" defaultValue={v.memo} error={fe.memo} maxLength={4000} hint="感じた香りや味のことば、淹れ方、一緒に食べたものなど。" />
      </fieldset>

      <fieldset className="flex flex-col gap-6 border-t border-line pt-8">
        <legend className="eyebrow mb-5">03 — Photo</legend>
        <PhotoField currentUrl={photoUrl} error={fe.photo} />
      </fieldset>

      <div className="flex justify-end border-t border-line pt-6">
        <SubmitButton pendingLabel="保存しています">記録を保存する</SubmitButton>
      </div>
    </form>
  );
}
