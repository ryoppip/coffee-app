import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";
import { FilterChip, RecordBreadcrumb } from "@/components/records/record-nav";
import { OverallBadge } from "@/components/records/score";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { Notice } from "@/components/ui/notice";
import { SectionHeading } from "@/components/ui/section-heading";
import { LoadingState } from "@/components/ui/spinner";
import { requireUser } from "@/lib/auth/dal";
import { COMPARE_LIMIT, ROAST_LEVELS, formatDate, formatDuration, formatGrams, formatPercent, isRoastLevel, roastLevelLabel } from "@/lib/records/labels";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "焙煎ラボ" };



export default function RoastingPage({ searchParams }: PageProps<"/mypage/roasting">) {
  return (
    <Container className="flex flex-col gap-10 py-14 md:py-20">
      <RecordBreadcrumb items={[{ label: "焙煎ラボ" }]} />
      <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <SectionHeading
          as="h1"
          eyebrow="Roasting lab"
          title="焙煎ラボ"
          description="生豆の重さ、時間、ハゼのタイミング。条件と結果を積み重ねて、自分の焙煎を育てていきます。重量減少率は自動で計算します。"
        />
        <ButtonLink href="/mypage/roasting/new">焙煎を記録する</ButtonLink>
      </div>
      <Suspense fallback={<LoadingState label="焙煎記録を読み込んでいます" />}>
        <RoastList searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function RoastList({ searchParams }: Pick<PageProps<"/mypage/roasting">, "searchParams">) {
  const user = await requireUser("/mypage/roasting");
  const params = await searchParams;
  const levelParam = first(params.level);
  const level = isRoastLevel(levelParam) ? levelParam : undefined;
  const beanParam = first(params.bean);
  const beanId = beanParam && UUID.test(beanParam) ? beanParam : undefined;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return <Notice tone="error">Supabase の接続設定が見つかりません。</Notice>;

  const [records, beans] = await Promise.all([
    supabase
      .from("roasting_records")
      .select("id, bean_name, green_bean_id, roasted_on, roaster_machine, green_weight_g, roasted_weight_g, weight_loss_pct, duration_seconds, first_crack_seconds, roast_level, rating")
      .eq("user_id", user.id)
      .order("roasted_on", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(500),
    supabase.from("green_beans").select("id, name, country, process, records:roasting_records(count)").eq("user_id", user.id).order("name"),
  ]);
  if (records.error) throw new Error(`焙煎記録の取得に失敗しました: ${records.error.message}`);
  if (beans.error) throw new Error(`生豆の取得に失敗しました: ${beans.error.message}`);
  const all = records.data;
  const beanList = beans.data.map((b) => ({ ...b, count: b.records[0]?.count ?? 0 })).filter((b) => b.count > 0);
  const bean = beanId ? beanList.find((b) => b.id === beanId) : undefined;
  const shown = all.filter((r) => (!level || r.roast_level === level) && (!bean || r.green_bean_id === bean.id));
  const usedLevels = ROAST_LEVELS.filter((l) => all.some((r) => r.roast_level === l.value));

  const href = (next: { level?: string; bean?: string }) => {
    const sp = new URLSearchParams();
    if (next.level) sp.set("level", next.level);
    if (next.bean) sp.set("bean", next.bean);
    const s = sp.toString();
    return s ? `/mypage/roasting?${s}` : "/mypage/roasting";
  };

  if (all.length === 0) {
    return (
      <div className="flex flex-col gap-6">
        {params.deleted ? <Notice tone="success">焙煎記録を削除しました。</Notice> : null}
        <EmptyState title="まだ焙煎の記録はありません" action={<ButtonLink href="/mypage/roasting/new" variant="secondary">最初の焙煎を記録する</ButtonLink>}>
          手網でもフライパンでも。焙煎前後の重さを量るところから始めてみましょう。
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-10">
      {params.deleted ? <Notice tone="success">焙煎記録を削除しました。</Notice> : null}
      {params.error ? <Notice tone="error">操作を完了できませんでした。もう一度お試しください。</Notice> : null}

      {/* 豆ごとの記録 */}
      <section aria-labelledby="beans-heading" className="flex flex-col gap-4">
        <h2 id="beans-heading" className="eyebrow">
          By green bean
        </h2>
        <ul className="-mx-5 flex gap-3 overflow-x-auto px-5 pb-1 md:mx-0 md:flex-wrap md:px-0">
          {beanList.map((b) => (
            <li key={b.id} className="shrink-0">
              <Link
                href={href({ level, bean: bean?.id === b.id ? undefined : b.id })}
                aria-current={bean?.id === b.id ? "page" : undefined}
                className={`flex min-w-44 flex-col gap-1 rounded-card border px-4 py-3 transition-colors ${
                  bean?.id === b.id ? "border-coffee bg-coffee text-ivory" : "border-line bg-paper hover:border-coffee"
                }`}
              >
                <span className={`text-sm ${bean?.id === b.id ? "text-ivory" : "text-coffee"}`}>{b.name}</span>
                <span className={`font-mono text-[0.6rem] tracking-[0.14em] uppercase ${bean?.id === b.id ? "text-beige" : "text-ink-muted"}`}>
                  {b.count} roasts{b.country ? ` · ${b.country}` : ""}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* 焙煎度別 */}
      <div className="flex flex-col gap-3">
        <nav aria-label="焙煎度で絞り込む" className="-mx-5 overflow-x-auto px-5 md:mx-0 md:px-0">
          <ul className="flex gap-2 md:flex-wrap">
            <li>
              <FilterChip href={href({ bean: bean?.id })} active={!level}>
                すべての焙煎度
              </FilterChip>
            </li>
            {usedLevels.map((l) => (
              <li key={l.value}>
                <FilterChip href={href({ level: l.value, bean: bean?.id })} active={level === l.value}>
                  {l.label}
                </FilterChip>
              </li>
            ))}
          </ul>
        </nav>
        <p className="border-b border-line pb-3 text-sm text-ink-muted" aria-live="polite">
          {[bean?.name, level ? roastLevelLabel(level) : null].filter(Boolean).join(" ・ ") || "すべての焙煎"} の記録{" "}
          <span className="text-coffee">{shown.length}件</span>
          {bean || level ? (
            <Link href="/mypage/roasting" className="ml-3 text-xs text-coffee underline underline-offset-4">
              条件をクリア
            </Link>
          ) : null}
        </p>
      </div>

      {shown.length === 0 ? (
        <EmptyState title="条件に合う記録はありません" action={<Link href="/mypage/roasting" className="text-sm text-coffee underline underline-offset-4">すべての記録を見る</Link>} />
      ) : (
        <Form action="/mypage/roasting/compare" className="flex flex-col gap-4">
          <p className="text-xs text-ink-muted">比べたい記録にチェックを入れて「選んだ記録の条件を比べる」を押すと、最大{COMPARE_LIMIT}件を並べて見られます。</p>
          <ol className="flex flex-col gap-3">
            {shown.map((r) => (
              <li key={r.id} className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 rounded-card border border-line bg-paper p-4 transition-colors hover:border-coffee/50 sm:items-center md:p-5">
                <label className="flex h-6 items-center">
                  <input type="checkbox" name="ids" value={r.id} className="h-4 w-4 accent-coffee" />
                  <span className="sr-only">{`${formatDate(r.roasted_on)}の${r.bean_name}を比べる`}</span>
                </label>
                <div className="grid gap-3 sm:grid-cols-[minmax(0,1.4fr)_repeat(4,minmax(0,0.6fr))] sm:items-center">
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="font-mono text-[0.62rem] tracking-[0.14em] text-ink-muted uppercase">{formatDate(r.roasted_on)}</span>
                    <Link href={`/mypage/roasting/${r.id}`} className="heading-serif truncate text-base text-coffee underline-offset-4 hover:underline">
                      {r.bean_name}
                    </Link>
                    <span className="text-xs text-ink-muted">{[roastLevelLabel(r.roast_level), r.roaster_machine].filter(Boolean).join(" ・ ") || "—"}</span>
                  </div>
                  <Stat label="減少率" value={formatPercent(r.weight_loss_pct)} strong />
                  <Stat label="生豆→焙煎後" value={`${formatGrams(r.green_weight_g)}→${formatGrams(r.roasted_weight_g)}`} />
                  <Stat label="時間 / 1ハゼ" value={`${formatDuration(r.duration_seconds)} / ${formatDuration(r.first_crack_seconds)}`} />
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[0.65rem] text-ink-muted">評価</span>
                    <OverallBadge value={r.rating} />
                  </div>
                </div>
              </li>
            ))}
          </ol>
          <div className="sticky bottom-20 z-10 flex justify-end md:bottom-6">
            <button type="submit" className="rounded-md bg-coffee px-6 py-3 text-sm tracking-[0.12em] text-ivory shadow-[0_8px_24px_-12px_rgba(30,20,14,0.6)] transition-colors hover:bg-terracotta">
              選んだ記録の条件を比べる
            </button>
          </div>
        </Form>
      )}
    </div>
  );
}

function Stat({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-[0.65rem] text-ink-muted">{label}</span>
      <span className={strong ? "font-display text-xl text-terracotta" : "text-sm text-ink"}>{value}</span>
    </div>
  );
}
