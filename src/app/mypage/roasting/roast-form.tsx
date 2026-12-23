"use client";

import { useActionState, useState } from "react";
import { PhotoField } from "@/components/records/photo-field";
import { ScoreInput } from "@/components/records/score";
import { TextAreaField, TextField } from "@/components/ui/form-field";
import { Notice } from "@/components/ui/notice";
import { SubmitButton } from "@/components/ui/submit-button";
import { PROCESS_SUGGESTIONS, ROAST_LEVELS, calcWeightLoss, formatDuration, formatPercent } from "@/lib/records/labels";
import type { RoastingRecordRow } from "@/types/database";
import { type RoastFormState, type RoastFormValues, saveRoast } from "./actions";

export type EditableRoast = Omit<RoastingRecordRow, "user_id" | "green_bean_id" | "weight_loss_pct" | "created_at" | "updated_at">;

const SELECT =
  "w-full rounded-lg border border-line bg-paper px-4 py-3 text-[0.95rem] text-ink focus:border-coffee focus:outline-none";

const num = (n: number | null | undefined) => (n === null || n === undefined ? "" : String(Number(n)));
const dur = (n: number | null | undefined) => (n === null || n === undefined ? "" : formatDuration(n));

function toValues(r: EditableRoast | null, today: string): RoastFormValues {
  return {
    id: r?.id ?? "",
    beanName: r?.bean_name ?? "",
    country: r?.country ?? "",
    region: r?.region ?? "",
    variety: r?.variety ?? "",
    process: r?.process ?? "",
    greenSupplier: r?.green_supplier ?? "",
    roastedOn: r?.roasted_on ?? today,
    roasterMachine: r?.roaster_machine ?? "",
    greenWeightG: num(r?.green_weight_g),
    roastedWeightG: num(r?.roasted_weight_g),
    durationSeconds: dur(r?.duration_seconds),
    chargeTempC: num(r?.charge_temp_c),
    dropTempC: num(r?.drop_temp_c),
    firstCrackSeconds: dur(r?.first_crack_seconds),
    secondCrackSeconds: dur(r?.second_crack_seconds),
    roastLevel: r?.roast_level ?? "",
    notes: r?.notes ?? "",
    rating: num(r?.rating),
  };
}

const toNum = (v: string) => Number(v.normalize("NFKC").replace(/g/g, "").trim());

type Props = {
  roast: EditableRoast | null;
  photoUrl: string | null;
  today: string;
  /** これまでに記録した豆の名前(入力候補) */
  beanNames: string[];
  /** 複製元から引き継いだ値(同じ豆で焙煎するとき) */
  preset?: Partial<RoastFormValues>;
};

export function RoastForm({ roast, photoUrl, today, beanNames, preset }: Props) {
  const [state, formAction] = useActionState<RoastFormState, FormData>(saveRoast, {});
  const fe = state.fieldErrors ?? {};
  const v = state.values ?? { ...toValues(roast, today), ...preset };
  const [green, setGreen] = useState(v.greenWeightG);
  const [roasted, setRoasted] = useState(v.roastedWeightG);
  const loss = calcWeightLoss(toNum(green), toNum(roasted));

  return (
    <form action={formAction} noValidate className="flex flex-col gap-10">
      {state.error ? <Notice tone="error">{state.error}</Notice> : null}
      <input type="hidden" name="id" value={roast?.id ?? ""} />

      <fieldset className="flex flex-col gap-6">
        <legend className="eyebrow mb-5">01 — Green beans</legend>
        <TextField
          label="豆の名前"
          name="beanName"
          required
          list="bean-names"
          defaultValue={v.beanName}
          error={fe.beanName}
          maxLength={100}
          hint="同じ名前の豆の記録は、豆ごとにまとめて見られます。"
        />
        <datalist id="bean-names">
          {beanNames.map((n) => (
            <option key={n} value={n} />
          ))}
        </datalist>
        <div className="grid gap-6 md:grid-cols-2">
          <TextField label="生産国" name="country" defaultValue={v.country} error={fe.country} maxLength={60} />
          <TextField label="生産地域" name="region" defaultValue={v.region} error={fe.region} maxLength={60} />
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          <TextField label="品種" name="variety" defaultValue={v.variety} error={fe.variety} maxLength={60} />
          <TextField label="精製方法" name="process" list="roast-process-options" defaultValue={v.process} error={fe.process} maxLength={60} />
          <TextField label="生豆の購入先" name="greenSupplier" defaultValue={v.greenSupplier} error={fe.greenSupplier} maxLength={100} />
        </div>
        <datalist id="roast-process-options">
          {PROCESS_SUGGESTIONS.map((p) => (
            <option key={p} value={p} />
          ))}
        </datalist>
      </fieldset>

      <fieldset className="flex flex-col gap-6 border-t border-line pt-8">
        <legend className="eyebrow mb-5">02 — Roast</legend>
        <div className="grid gap-6 md:grid-cols-2">
          <TextField label="焙煎日" name="roastedOn" type="date" required defaultValue={v.roastedOn} error={fe.roastedOn} />
          <TextField label="焙煎機" name="roasterMachine" defaultValue={v.roasterMachine} error={fe.roasterMachine} maxLength={100} hint="例:手網、フジローヤル 1kg" />
        </div>
        <div className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-start">
          <TextField label="焙煎前の重量(g)" name="greenWeightG" required inputMode="decimal" value={green} onChange={(e) => setGreen(e.target.value)} error={fe.greenWeightG} />
          <TextField label="焙煎後の重量(g)" name="roastedWeightG" required inputMode="decimal" value={roasted} onChange={(e) => setRoasted(e.target.value)} error={fe.roastedWeightG} />
          <div className="flex flex-col gap-2" aria-live="polite">
            <span className="text-sm tracking-[0.08em]">重量減少率</span>
            <span className="flex h-[3.15rem] min-w-28 items-center justify-center rounded-lg border border-coffee/30 bg-terracotta-soft/50 px-4 font-display text-2xl text-coffee">
              {loss !== null ? formatPercent(loss) : "—"}
            </span>
          </div>
        </div>
        <p className="-mt-3 text-xs text-ink-muted">重量減少率 =(焙煎前 − 焙煎後)÷ 焙煎前 × 100 で自動計算します。</p>
        <div className="grid gap-6 md:grid-cols-3">
          <TextField label="焙煎時間" name="durationSeconds" defaultValue={v.durationSeconds} error={fe.durationSeconds} hint="分:秒(例:12:30)" />
          <TextField label="1ハゼ開始" name="firstCrackSeconds" defaultValue={v.firstCrackSeconds} error={fe.firstCrackSeconds} hint="投入からの時間(例:9:10)" />
          <TextField label="2ハゼ開始" name="secondCrackSeconds" defaultValue={v.secondCrackSeconds} error={fe.secondCrackSeconds} hint="なければ空欄" />
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          <TextField label="投入温度(℃)" name="chargeTempC" inputMode="decimal" defaultValue={v.chargeTempC} error={fe.chargeTempC} />
          <TextField label="煎り止め温度(℃)" name="dropTempC" inputMode="decimal" defaultValue={v.dropTempC} error={fe.dropTempC} />
          <div className="flex flex-col gap-2">
            <label htmlFor="roastLevel" className="text-sm tracking-[0.08em]">
              焙煎度
            </label>
            <select id="roastLevel" name="roastLevel" defaultValue={v.roastLevel} className={SELECT}>
              <option value="">未記入</option>
              {ROAST_LEVELS.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}({r.depth})
                </option>
              ))}
            </select>
          </div>
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-6 border-t border-line pt-8">
        <legend className="eyebrow mb-5">03 — Result</legend>
        <ScoreInput name="rating" label="焙煎後の評価(1 = いまひとつ、5 = とても良い)" defaultValue={v.rating} error={fe.rating} />
        <TextAreaField label="焙煎メモ" name="notes" defaultValue={v.notes} error={fe.notes} maxLength={4000} hint="火力の変化、香りの移り変わり、次に試したいことなど。" />
        <PhotoField currentUrl={photoUrl} error={fe.photo} />
      </fieldset>

      <div className="flex justify-end border-t border-line pt-6">
        <SubmitButton pendingLabel="保存しています">焙煎記録を保存する</SubmitButton>
      </div>
    </form>
  );
}
