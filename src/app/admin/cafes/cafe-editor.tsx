"use client";

import { useActionState, useState, useTransition } from "react";
import { TextAreaField, TextField } from "@/components/ui/form-field";
import { Notice } from "@/components/ui/notice";
import { SubmitButton } from "@/components/ui/submit-button";
import { BREW_METHODS, PREFECTURES, ROAST_LEVELS, SERVICES, SHOP_TYPES } from "@/lib/cafes/labels";
import type { CafeRow } from "@/types/database";
import { type CafeFormState, type CafeFormValues, geocodeAddress, saveCafe } from "./actions";

export type EditableCafe = Omit<CafeRow, "google_place_id" | "created_at" | "updated_at">;

const SELECT =
  "w-full rounded-lg border border-line bg-paper px-4 py-3 text-[0.95rem] text-ink focus:border-coffee focus:outline-none";

function toValues(cafe: EditableCafe | null): CafeFormValues {
  return {
    id: cafe?.id ?? "",
    name: cafe?.name ?? "",
    slug: cafe?.slug ?? "",
    prefecture: cafe?.prefecture ?? "",
    city: cafe?.city ?? "",
    address: cafe?.address ?? "",
    latitude: cafe?.latitude?.toString() ?? "",
    longitude: cafe?.longitude?.toString() ?? "",
    shopTypes: cafe?.shop_types ?? [],
    description: cafe?.description ?? "",
    features: cafe?.features.join(", ") ?? "",
    roastLevels: cafe?.roast_levels ?? [],
    origins: cafe?.origins.join(", ") ?? "",
    brewMethods: cafe?.brew_methods ?? [],
    services: cafe?.services ?? [],
    businessHours: cafe?.business_hours ?? "",
    regularHoliday: cafe?.regular_holiday ?? "",
    websiteUrl: cafe?.website_url ?? "",
    instagramUrl: cafe?.instagram_url ?? "",
    sourceName: cafe?.source_name ?? "",
    sourceUrl: cafe?.source_url ?? "",
    sourceCheckedOn: cafe?.source_checked_on ?? "",
    isSample: cafe?.is_sample ?? false,
    verified: cafe?.verified ?? true,
    status: cafe?.status ?? "draft",
  };
}

export function CafeEditor({ cafe, created = false }: { cafe: EditableCafe | null; created?: boolean }) {
  const [state, formAction] = useActionState<CafeFormState, FormData>(saveCafe, {});
  const fe = state.fieldErrors ?? {};
  const initial = state.values ?? toValues(cafe);
  // 位置は住所検索の結果を入れるため、入力欄の値をこちらで持つ(送信後も消えない)
  const [address, setAddress] = useState(initial.address);
  const [latitude, setLatitude] = useState(initial.latitude);
  const [longitude, setLongitude] = useState(initial.longitude);
  const [geo, setGeo] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [geocoding, startGeocode] = useTransition();

  const lookup = () => {
    setGeo(null);
    startGeocode(async () => {
      const result = await geocodeAddress(address);
      if (result.ok) {
        setLatitude(String(result.latitude));
        setLongitude(String(result.longitude));
        setGeo({ tone: "success", text: `「${result.matched}」の位置を入れました。番地まで一致しているか確かめてください。` });
      } else {
        setGeo({ tone: "error", text: result.error });
      }
    });
  };

  return (
    <form action={formAction} noValidate className="flex flex-col gap-7">
      {state.error ? <Notice tone="error">{state.error}</Notice> : null}
      {state.saved || created ? <Notice tone="success">保存しました。</Notice> : null}
      <input type="hidden" name="id" value={cafe?.id ?? ""} />

      <fieldset className="flex flex-col gap-6">
        <legend className="mb-4 heading-serif text-lg text-coffee">お店の基本情報</legend>
        <TextField label="店名" name="name" required defaultValue={initial.name} error={fe.name} maxLength={100} />
        <div className="grid gap-6 md:grid-cols-2">
          <TextField
            label="スラッグ(URL)"
            name="slug"
            required
            defaultValue={initial.slug}
            error={fe.slug}
            hint="半角英小文字・数字・ハイフン。例:roads-coffee"
            maxLength={80}
          />
          <div className="flex flex-col gap-2">
            <label htmlFor="status" className="text-sm tracking-[0.08em]">
              公開状態
            </label>
            <select id="status" name="status" defaultValue={initial.status} className={SELECT}>
              <option value="draft">下書き(管理者のみ表示)</option>
              <option value="published">公開</option>
            </select>
          </div>
        </div>
        <label className="flex items-start gap-3 rounded-lg border border-line bg-paper px-4 py-3 text-sm">
          <input type="checkbox" name="verified" defaultChecked={initial.verified} className="mt-1 accent-coffee" />
          <span>
            確認済み
            <span className="block text-xs text-ink-muted">
              公式サイトや SNS で、営業していることと店名・住所を確かめたら付けます。外すと、一覧と詳細ページに「未確認」と表示されます。
              確かめたら、取得元をそのページに書き換えてください。
            </span>
            {fe.verified ? <span className="block text-xs text-danger">{fe.verified}</span> : null}
          </span>
        </label>
        <label className="flex items-start gap-3 rounded-lg border border-line bg-paper px-4 py-3 text-sm">
          <input type="checkbox" name="isSample" defaultChecked={initial.isSample} className="mt-1 accent-coffee" />
          <span>
            サンプル(架空の店舗)
            <span className="block text-xs text-ink-muted">画面確認用の架空の店舗だけに付けます。店名の先頭に「(サンプル)」と入れてください。</span>
          </span>
        </label>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm tracking-[0.08em]">お店の種類</legend>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            {SHOP_TYPES.map((t) => (
              <label key={t.value} className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="shopTypes" value={t.value} defaultChecked={initial.shopTypes.includes(t.value)} className="accent-coffee" />
                {t.label}
              </label>
            ))}
          </div>
          {fe.shopTypes ? <p className="text-xs text-danger">{fe.shopTypes}</p> : null}
        </fieldset>
        <TextAreaField
          label="紹介文"
          name="description"
          defaultValue={initial.description}
          error={fe.description}
          maxLength={600}
          className="min-h-24"
          hint="取得元に書かれている事実だけを短く。味の評価や推測は書かないでください。"
        />
        <TextField label="特徴" name="features" defaultValue={initial.features} error={fe.features} hint="カンマ区切り。例:自家焙煎, テイクアウト, 駐車場あり" />
      </fieldset>

      <fieldset className="flex flex-col gap-6 border-t border-line pt-7">
        <legend className="mb-4 heading-serif text-lg text-coffee">珈琲の細かい情報</legend>
        <p className="text-xs leading-relaxed text-ink-muted">
          取得元(公式サイト・公式オンラインショップ・掲載記事など)に書かれていることだけに印を付けます。書かれていないことは空のままにしてください。
          お店のページに表示され、「あなたに合いそうなお店」と Google マップの結果に重ねる情報に使われます。
        </p>
        <ChoiceGroup legend="焙煎度" name="roastLevels" options={ROAST_LEVELS} checked={initial.roastLevels} error={fe.roastLevels} />
        <ChoiceGroup legend="淹れ方" name="brewMethods" options={BREW_METHODS} checked={initial.brewMethods} error={fe.brewMethods} />
        <ChoiceGroup legend="サービス" name="services" options={SERVICES} checked={initial.services} error={fe.services} />
        <TextField
          label="豆の産地"
          name="origins"
          defaultValue={initial.origins}
          error={fe.origins}
          hint="国名をカンマ区切りで。例:エチオピア, ブラジル, コロンビア(確かめた時点で扱っていたもの)"
        />
      </fieldset>

      <fieldset className="flex flex-col gap-6 border-t border-line pt-7">
        <legend className="mb-4 heading-serif text-lg text-coffee">場所</legend>
        <div className="grid gap-6 md:grid-cols-2">
          <div className="flex flex-col gap-2">
            <label htmlFor="prefecture" className="text-sm tracking-[0.08em]">
              県<span className="ml-2 text-xs text-olive">必須</span>
            </label>
            <select id="prefecture" name="prefecture" defaultValue={initial.prefecture} className={SELECT} aria-invalid={fe.prefecture ? true : undefined}>
              <option value="" disabled>
                選んでください
              </option>
              {PREFECTURES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            {fe.prefecture ? <p className="text-xs text-danger">{fe.prefecture}</p> : null}
          </div>
          <TextField label="市区町村" name="city" required defaultValue={initial.city} error={fe.city} maxLength={40} hint="例:名古屋市中区、大垣市" />
        </div>
        <TextField
          label="住所"
          name="address"
          required
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          error={fe.address}
          maxLength={200}
          hint="県名から番地・建物名まで。取得元に書かれているとおりに入力します。"
        />
        <div className="flex flex-col gap-3">
          <div className="grid gap-6 md:grid-cols-2">
            <TextField label="緯度" name="latitude" inputMode="decimal" value={latitude} onChange={(e) => setLatitude(e.target.value)} error={fe.latitude} hint="例:35.177959" />
            <TextField label="経度" name="longitude" inputMode="decimal" value={longitude} onChange={(e) => setLongitude(e.target.value)} error={fe.longitude} hint="例:136.906128" />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={lookup}
              disabled={geocoding}
              className="rounded-full border border-coffee/30 px-5 py-2 text-xs tracking-[0.1em] text-coffee transition-colors hover:border-coffee disabled:opacity-60"
            >
              {geocoding ? "検索しています…" : "住所から位置を求める(国土地理院)"}
            </button>
            <span className="text-xs text-ink-muted">空欄のままでも保存できます(地図には表示されません)。</span>
          </div>
          {geo ? <Notice tone={geo.tone}>{geo.text}</Notice> : null}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-6 border-t border-line pt-7">
        <legend className="mb-4 heading-serif text-lg text-coffee">営業時間・リンク</legend>
        <p className="text-xs leading-relaxed text-ink-muted">
          営業時間・定休日は変わりやすいため、実在のお店では空欄にして公式サイトを案内します。入力する場合は、取得元で確かめた内容だけにしてください。
        </p>
        <div className="grid gap-6 md:grid-cols-2">
          <TextField label="営業時間" name="businessHours" defaultValue={initial.businessHours} error={fe.businessHours} />
          <TextField label="定休日" name="regularHoliday" defaultValue={initial.regularHoliday} error={fe.regularHoliday} />
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          <TextField label="公式サイト" name="websiteUrl" type="url" defaultValue={initial.websiteUrl} error={fe.websiteUrl} />
          <TextField label="Instagram" name="instagramUrl" type="url" defaultValue={initial.instagramUrl} error={fe.instagramUrl} hint="https://www.instagram.com/…" />
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-6 border-t border-line pt-7">
        <legend className="mb-4 heading-serif text-lg text-coffee">取得元</legend>
        <p className="text-xs leading-relaxed text-ink-muted">
          実在のお店は、店名・住所を確かめたページ(公式サイト、自治体・観光協会など)の URL と、確認した日が必要です。実在しないお店や、確かめられない情報は登録しないでください。
        </p>
        <TextField label="取得元の名前" name="sourceName" required defaultValue={initial.sourceName} error={fe.sourceName} maxLength={200} hint="例:〇〇珈琲 公式サイト(アクセス)" />
        <div className="grid gap-6 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <TextField label="取得元の URL" name="sourceUrl" type="url" defaultValue={initial.sourceUrl} error={fe.sourceUrl} />
          <TextField label="確認した日" name="sourceCheckedOn" type="date" defaultValue={initial.sourceCheckedOn} error={fe.sourceCheckedOn} />
        </div>
      </fieldset>

      <div className="flex justify-end border-t border-line pt-6">
        <SubmitButton pendingLabel="保存しています">保存する</SubmitButton>
      </div>
    </form>
  );
}

function ChoiceGroup({
  legend,
  name,
  options,
  checked,
  error,
}: {
  legend: string;
  name: string;
  options: readonly { value: string; label: string }[];
  checked: readonly string[];
  error?: string;
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm tracking-[0.08em]">{legend}</legend>
      <div className="flex flex-wrap gap-x-6 gap-y-2">
        {options.map((o) => (
          <label key={o.value} className="flex items-center gap-2 text-sm">
            <input type="checkbox" name={name} value={o.value} defaultChecked={checked.includes(o.value)} className="accent-coffee" />
            {o.label}
          </label>
        ))}
      </div>
      {error ? <p className="text-xs text-danger">{error}</p> : null}
    </fieldset>
  );
}
