"use client";

import { useActionState, useState } from "react";
import { PhotoField } from "@/components/records/photo-field";
import { TextAreaField, TextField } from "@/components/ui/form-field";
import { Notice } from "@/components/ui/notice";
import { SubmitButton } from "@/components/ui/submit-button";
import { BREWERS, GRIND_SUGGESTIONS, calcRatio, formatDuration, formatRatio } from "@/lib/records/labels";
import { POUR_LIMIT } from "@/lib/validation/records";
import type { BrewingRecipePourRow, BrewingRecipeRow } from "@/types/database";
import { type RecipeFormState, type RecipeFormValues, saveRecipe } from "./actions";

export type EditableRecipe = Pick<
  BrewingRecipeRow,
  | "id"
  | "name"
  | "bean_name"
  | "brewer"
  | "dose_g"
  | "water_g"
  | "water_temp_c"
  | "grind_size"
  | "bloom_seconds"
  | "total_time_seconds"
  | "brew_method"
  | "flavor_notes"
  | "comment"
  | "photo_path"
> & { pours: Pick<BrewingRecipePourRow, "pour_index" | "water_g" | "start_seconds">[] };

const SELECT =
  "w-full rounded-lg border border-line bg-paper px-4 py-3 text-[0.95rem] text-ink focus:border-coffee focus:outline-none";
const SMALL_INPUT =
  "w-full rounded-md border border-line bg-paper px-3 py-2 text-sm text-ink focus:border-coffee focus:outline-none";

const num = (n: number | null | undefined) => (n === null || n === undefined ? "" : String(Number(n)));
const dur = (n: number | null | undefined) => (n === null || n === undefined ? "" : formatDuration(n));

function toValues(r: EditableRecipe | null): RecipeFormValues {
  return {
    id: r?.id ?? "",
    name: r?.name ?? "",
    beanName: r?.bean_name ?? "",
    brewer: r?.brewer ?? "hario_v60",
    doseG: num(r?.dose_g ?? 15),
    waterG: num(r?.water_g ?? 240),
    waterTempC: num(r?.water_temp_c ?? 92),
    grindSize: r?.grind_size ?? "",
    bloomSeconds: dur(r?.bloom_seconds),
    totalTimeSeconds: dur(r?.total_time_seconds),
    brewMethod: r?.brew_method ?? "",
    flavorNotes: r?.flavor_notes ?? "",
    comment: r?.comment ?? "",
    pours: r ? [...r.pours].sort((a, b) => a.pour_index - b.pour_index).map((p) => ({ water: num(p.water_g), start: dur(p.start_seconds) })) : [],
  };
}

const toNum = (v: string) => Number(v.normalize("NFKC").replace(/[g℃]/g, "").trim());

export function RecipeForm({ recipe, photoUrl, copied = false }: { recipe: EditableRecipe | null; photoUrl: string | null; copied?: boolean }) {
  const [state, formAction] = useActionState<RecipeFormState, FormData>(saveRecipe, {});
  const fe = state.fieldErrors ?? {};
  const v = state.values ?? toValues(recipe);
  // 比率と注湯の合計をその場で表示するため、粉量・湯量・注湯は入力欄の値をこちらで持つ
  const [dose, setDose] = useState(v.doseG);
  const [water, setWater] = useState(v.waterG);
  const [pours, setPours] = useState(() => v.pours.map((p, i) => ({ key: i, ...p })));
  const [nextKey, setNextKey] = useState(v.pours.length);

  const ratio = calcRatio(toNum(dose), toNum(water));
  const pourTotal = pours.reduce((sum, p) => sum + (Number.isFinite(toNum(p.water)) ? toNum(p.water) : 0), 0);
  const waterNum = toNum(water);

  const addPour = () => {
    if (pours.length >= POUR_LIMIT) return;
    setPours([...pours, { key: nextKey, water: "", start: "" }]);
    setNextKey(nextKey + 1);
  };
  const updatePour = (key: number, field: "water" | "start", value: string) =>
    setPours(pours.map((p) => (p.key === key ? { ...p, [field]: value } : p)));
  const removePour = (key: number) => setPours(pours.filter((p) => p.key !== key));

  return (
    <form action={formAction} noValidate className="flex flex-col gap-10">
      {copied ? <Notice tone="success">レシピを複製しました。条件を変えて保存してみましょう。</Notice> : null}
      {state.error ? <Notice tone="error">{state.error}</Notice> : null}
      <input type="hidden" name="id" value={recipe?.id ?? ""} />

      <fieldset className="flex flex-col gap-6">
        <legend className="eyebrow mb-5">01 — Recipe</legend>
        <TextField label="レシピ名" name="name" required defaultValue={v.name} error={fe.name} maxLength={100} hint="例:朝のV60 浅煎り用" />
        <div className="grid gap-6 md:grid-cols-2">
          <TextField label="使用する豆" name="beanName" defaultValue={v.beanName} error={fe.beanName} maxLength={100} />
          <div className="flex flex-col gap-2">
            <label htmlFor="brewer" className="text-sm tracking-[0.08em]">
              抽出器具<span className="ml-2 text-xs text-olive">必須</span>
            </label>
            <select id="brewer" name="brewer" defaultValue={v.brewer} className={SELECT}>
              {BREWERS.map((b) => (
                <option key={b.value} value={b.value}>
                  {b.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-6 border-t border-line pt-8">
        <legend className="eyebrow mb-5">02 — Parameters</legend>
        <div className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-start">
          <TextField label="コーヒー粉量(g)" name="doseG" required inputMode="decimal" value={dose} onChange={(e) => setDose(e.target.value)} error={fe.doseG} />
          <TextField label="お湯の量(g)" name="waterG" required inputMode="decimal" value={water} onChange={(e) => setWater(e.target.value)} error={fe.waterG} />
          <div className="flex flex-col gap-2" aria-live="polite">
            <span className="text-sm tracking-[0.08em]">抽出比率</span>
            <span className="flex h-[3.15rem] min-w-28 items-center justify-center rounded-lg border border-coffee/30 bg-terracotta-soft/50 px-4 font-display text-2xl text-coffee">
              {ratio ? formatRatio(ratio) : "—"}
            </span>
          </div>
        </div>
        <p className="-mt-3 text-xs text-ink-muted">抽出比率は、お湯の量 ÷ 粉量 で自動計算します(例:粉15g・湯240g → 1:16)。</p>
        <div className="grid gap-6 md:grid-cols-2">
          <TextField label="湯温(℃)" name="waterTempC" inputMode="decimal" defaultValue={v.waterTempC} error={fe.waterTempC} />
          <TextField label="挽き目" name="grindSize" list="grind-options" defaultValue={v.grindSize} error={fe.grindSize} maxLength={40} hint="例:中細挽き、コマンダンテ 24クリック" />
        </div>
        <datalist id="grind-options">
          {GRIND_SUGGESTIONS.map((g) => (
            <option key={g} value={g} />
          ))}
        </datalist>
        <div className="grid gap-6 md:grid-cols-2">
          <TextField label="蒸らし時間" name="bloomSeconds" defaultValue={v.bloomSeconds} error={fe.bloomSeconds} hint="分:秒 で入力(例:0:30)" />
          <TextField label="抽出時間(合計)" name="totalTimeSeconds" defaultValue={v.totalTimeSeconds} error={fe.totalTimeSeconds} hint="分:秒 で入力(例:3:00)" />
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-5 border-t border-line pt-8">
        <legend className="eyebrow mb-5">03 — Pours</legend>
        <p className="text-xs leading-relaxed text-ink-muted">注湯ごとの湯量を記録します。行の数が注湯回数になります(蒸らしの湯も1回目として数えます)。</p>
        {pours.length > 0 ? (
          <ol className="flex flex-col gap-2">
            {pours.map((p, i) => (
              <li key={p.key} className="grid grid-cols-[2.2rem_minmax(0,1fr)_minmax(0,1fr)_auto] items-center gap-2">
                <span className="font-display text-lg text-coffee-soft">{String(i + 1).padStart(2, "0")}</span>
                <label className="sr-only" htmlFor={`pourWater-${p.key}`}>
                  {i + 1}回目の湯量(g)
                </label>
                <input
                  id={`pourWater-${p.key}`}
                  name="pourWater"
                  inputMode="decimal"
                  placeholder="湯量 g"
                  value={p.water}
                  onChange={(e) => updatePour(p.key, "water", e.target.value)}
                  className={SMALL_INPUT}
                />
                <label className="sr-only" htmlFor={`pourStart-${p.key}`}>
                  {i + 1}回目の開始時間
                </label>
                <input
                  id={`pourStart-${p.key}`}
                  name="pourStart"
                  placeholder="開始 0:30(任意)"
                  value={p.start}
                  onChange={(e) => updatePour(p.key, "start", e.target.value)}
                  className={SMALL_INPUT}
                />
                <button type="button" onClick={() => removePour(p.key)} aria-label={`${i + 1}回目の注湯を削除`} className="rounded-md px-2 py-2 text-sm text-ink-muted hover:text-danger">
                  ×
                </button>
              </li>
            ))}
          </ol>
        ) : null}
        {fe.pours ? <p className="text-xs text-danger">{fe.pours}</p> : null}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={addPour}
            disabled={pours.length >= POUR_LIMIT}
            className="rounded-md border border-dashed border-coffee/40 px-4 py-2 text-xs tracking-[0.1em] text-coffee transition-colors hover:border-coffee disabled:opacity-50"
          >
            + 注湯を追加する
          </button>
          {pours.length > 0 ? (
            <p className="text-xs text-ink-muted" aria-live="polite">
              {pours.length}回・合計 <span className="font-display text-sm text-coffee">{Math.round(pourTotal * 10) / 10}g</span>
              {Number.isFinite(waterNum) && waterNum > 0 && Math.abs(pourTotal - waterNum) >= 0.5 ? (
                <span className="ml-2 text-terracotta">(お湯の量 {waterNum}g と {pourTotal > waterNum ? "超えています" : "差があります"})</span>
              ) : null}
            </p>
          ) : null}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-6 border-t border-line pt-8">
        <legend className="eyebrow mb-5">04 — Notes</legend>
        <TextAreaField label="抽出方法" name="brewMethod" defaultValue={v.brewMethod} error={fe.brewMethod} maxLength={2000} className="min-h-24" hint="手順や、注ぐときに気をつけたこと。" />
        <TextAreaField label="味の特徴" name="flavorNotes" defaultValue={v.flavorNotes} error={fe.flavorNotes} maxLength={1000} className="min-h-20" />
        <TextAreaField label="コメント" name="comment" defaultValue={v.comment} error={fe.comment} maxLength={2000} className="min-h-20" hint="次に変えてみたいことなど。" />
        <PhotoField currentUrl={photoUrl} error={fe.photo} />
      </fieldset>

      <div className="flex justify-end border-t border-line pt-6">
        <SubmitButton pendingLabel="保存しています">レシピを保存する</SubmitButton>
      </div>
    </form>
  );
}
