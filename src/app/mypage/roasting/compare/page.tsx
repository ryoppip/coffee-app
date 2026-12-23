import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { RecordBreadcrumb } from "@/components/records/record-nav";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { SectionHeading } from "@/components/ui/section-heading";
import { LoadingState } from "@/components/ui/spinner";
import { requireUser } from "@/lib/auth/dal";
import { COMPARE_LIMIT, formatDate, formatDuration, formatGrams, formatPercent, roastLevelLabel } from "@/lib/records/labels";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "焙煎条件の比較", robots: { index: false } };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function ComparePage({ searchParams }: PageProps<"/mypage/roasting/compare">) {
  return (
    <Container className="flex flex-col gap-10 py-14 md:py-20">
      <RecordBreadcrumb items={[{ href: "/mypage/roasting", label: "焙煎ラボ" }, { label: "条件の比較" }]} />
      <SectionHeading as="h1" eyebrow="Compare roasts" title="焙煎条件を比べる" description="記録を並べて、条件の違いと結果の違いを見比べます。" />
      <Suspense fallback={<LoadingState />}>
        <Compare searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

type Row = {
  id: string;
  bean_name: string;
  roasted_on: string;
  roaster_machine: string | null;
  green_weight_g: number;
  roasted_weight_g: number;
  weight_loss_pct: number;
  duration_seconds: number | null;
  first_crack_seconds: number | null;
  second_crack_seconds: number | null;
  charge_temp_c: number | null;
  drop_temp_c: number | null;
  roast_level: string | null;
  rating: number | null;
  notes: string;
};

const temp = (n: number | null) => (n === null ? "—" : `${Number(n)}℃`);
/** 1ハゼから煎り止めまでの時間(焙煎時間と1ハゼの両方があるとき) */
const development = (r: Row) =>
  r.duration_seconds !== null && r.first_crack_seconds !== null ? formatDuration(r.duration_seconds - r.first_crack_seconds) : "—";

const ROWS: readonly { label: string; show: (r: Row) => string; strong?: boolean }[] = [
  { label: "焙煎日", show: (r) => formatDate(r.roasted_on) },
  { label: "焙煎機", show: (r) => r.roaster_machine ?? "—" },
  { label: "焙煎前", show: (r) => formatGrams(r.green_weight_g) },
  { label: "焙煎後", show: (r) => formatGrams(r.roasted_weight_g) },
  { label: "重量減少率", show: (r) => formatPercent(r.weight_loss_pct), strong: true },
  { label: "焙煎時間", show: (r) => formatDuration(r.duration_seconds) },
  { label: "1ハゼ開始", show: (r) => formatDuration(r.first_crack_seconds) },
  { label: "1ハゼから煎り止めまで", show: development },
  { label: "2ハゼ開始", show: (r) => formatDuration(r.second_crack_seconds) },
  { label: "投入温度", show: (r) => temp(r.charge_temp_c) },
  { label: "煎り止め温度", show: (r) => temp(r.drop_temp_c) },
  { label: "焙煎度", show: (r) => roastLevelLabel(r.roast_level) ?? "—" },
  { label: "評価", show: (r) => (r.rating === null ? "—" : `${r.rating} / 5`), strong: true },
];

async function Compare({ searchParams }: Pick<PageProps<"/mypage/roasting/compare">, "searchParams">) {
  const user = await requireUser("/mypage/roasting/compare");
  const params = await searchParams;
  const raw = params.ids;
  const ids = [...new Set((Array.isArray(raw) ? raw : raw ? raw.split(",") : []).filter((id) => UUID.test(id)))];
  const picked = ids.slice(0, COMPARE_LIMIT);

  if (picked.length < 2) {
    return (
      <EmptyState title="比べる記録を2件以上選んでください" action={<Link href="/mypage/roasting" className="text-sm text-coffee underline underline-offset-4">焙煎記録の一覧へ</Link>}>
        一覧で記録にチェックを入れてから「選んだ記録の条件を比べる」を押してください。
      </EmptyState>
    );
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = supabase
    ? await supabase
        .from("roasting_records")
        .select("id, bean_name, roasted_on, roaster_machine, green_weight_g, roasted_weight_g, weight_loss_pct, duration_seconds, first_crack_seconds, second_crack_seconds, charge_temp_c, drop_temp_c, roast_level, rating, notes")
        .eq("user_id", user.id)
        .in("id", picked)
        .order("roasted_on")
    : { data: [], error: null };
  if (error) throw new Error(`焙煎記録の取得に失敗しました: ${error.message}`);
  const rows: Row[] = data ?? [];
  if (rows.length < 2) {
    return (
      <EmptyState title="比べられる記録が見つかりませんでした" action={<Link href="/mypage/roasting" className="text-sm text-coffee underline underline-offset-4">焙煎記録の一覧へ</Link>} />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {ids.length > COMPARE_LIMIT ? <p className="text-xs text-ink-muted">一度に比べられるのは{COMPARE_LIMIT}件までです。先に選んだ{COMPARE_LIMIT}件を表示しています。</p> : null}
      <div className="overflow-x-auto rounded-card border border-coffee/20 bg-paper">
        <table className="w-full min-w-[36rem] text-left text-sm">
          <thead>
            <tr className="border-b border-coffee/15">
              <th scope="col" className="sticky left-0 bg-paper px-4 py-4 text-xs font-normal text-ink-muted">
                条件
              </th>
              {rows.map((r) => (
                <th key={r.id} scope="col" className="px-4 py-4 align-bottom font-normal">
                  <Link href={`/mypage/roasting/${r.id}`} className="heading-serif text-base text-coffee underline-offset-4 hover:underline">
                    {r.bean_name}
                  </Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row) => {
              const values = rows.map(row.show);
              const differs = new Set(values).size > 1;
              return (
                <tr key={row.label} className="border-t border-line">
                  <th scope="row" className="sticky left-0 bg-paper px-4 py-3 text-xs font-normal whitespace-nowrap text-ink-muted">
                    {row.label}
                    {differs ? <span aria-hidden="true" className="ml-1.5 inline-block h-1.5 w-1.5 rounded-full bg-terracotta align-middle" /> : null}
                    {differs ? <span className="sr-only">(違いあり)</span> : null}
                  </th>
                  {values.map((value, i) => (
                    <td key={rows[i].id} className={`px-4 py-3 ${row.strong ? "font-display text-lg text-coffee" : ""}`}>
                      {value}
                    </td>
                  ))}
                </tr>
              );
            })}
            <tr className="border-t border-line align-top">
              <th scope="row" className="sticky left-0 bg-paper px-4 py-3 text-xs font-normal text-ink-muted">
                メモ
              </th>
              {rows.map((r) => (
                <td key={r.id} className="px-4 py-3 text-xs leading-relaxed whitespace-pre-wrap text-ink-muted">
                  {r.notes || "—"}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      <p className="text-xs text-ink-muted">
        <span aria-hidden="true" className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-terracotta align-middle" />
        の付いた項目は、記録によって値が違う条件です。
      </p>
    </div>
  );
}
