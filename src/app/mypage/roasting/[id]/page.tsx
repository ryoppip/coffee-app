import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { RecordBreadcrumb } from "@/components/records/record-nav";
import { OverallBadge } from "@/components/records/score";
import { ButtonLink, buttonClass } from "@/components/ui/button";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";
import { Container } from "@/components/ui/container";
import { Notice } from "@/components/ui/notice";
import { LoadingState } from "@/components/ui/spinner";
import { requireUser } from "@/lib/auth/dal";
import { ROAST_LEVELS, formatDate, formatDuration, formatGrams, formatPercent, roastLevelLabel } from "@/lib/records/labels";
import { signedPhotoUrls } from "@/lib/records/photos";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { deleteRoast } from "../actions";

export const metadata: Metadata = { title: "焙煎記録", robots: { index: false } };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function RoastDetailPage({ params, searchParams }: PageProps<"/mypage/roasting/[id]">) {
  return (
    <Container className="flex flex-col gap-10 py-14 md:py-20">
      <Suspense fallback={<LoadingState label="焙煎記録を読み込んでいます" />}>
        <RoastDetail params={params} searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

const temp = (n: number | null) => (n === null ? "—" : `${Number(n)}℃`);

/** 焙煎の進み具合を、焙煎時間を1本の線として示す(焙煎カーブの代わりの簡易表示) */
function Timeline({ duration, first, second }: { duration: number; first: number | null; second: number | null }) {
  const pct = (s: number) => Math.min(100, Math.max(0, (s / duration) * 100));
  type Align = "start" | "center" | "end";
  type Mark = { label: string; s: number; crack: boolean; align: Align };
  // 端に近い印は内側へ寄せ、近すぎるハゼ同士は左右に振り分けて文字が重ならないようにする
  const edge = (s: number): Align => (pct(s) < 12 ? "start" : pct(s) > 88 ? "end" : "center");
  const close = first !== null && second !== null && pct(second) - pct(first) < 20;
  const marks: Mark[] = [
    { label: "投入", s: 0, crack: false, align: "start" },
    ...(first !== null ? [{ label: "1ハゼ", s: first, crack: true, align: close ? "end" : edge(first) } satisfies Mark] : []),
    ...(second !== null ? [{ label: "2ハゼ", s: second, crack: true, align: close ? "start" : edge(second) } satisfies Mark] : []),
    { label: "煎り止め", s: duration, crack: false, align: "end" },
  ];
  const shift: Record<Align, string> = { start: "items-start", center: "-translate-x-1/2 items-center", end: "-translate-x-full items-end" };
  return (
    <figure className="flex flex-col gap-3">
      <figcaption className="text-xs text-ink-muted">
        焙煎の時間軸
      </figcaption>
      <div className="relative h-24">
        <div className="absolute inset-x-0 top-12 h-px bg-coffee/30" />
        {first !== null ? <div className="absolute top-[2.85rem] h-1.5 rounded-full bg-terracotta/30" style={{ left: `${pct(first)}%`, right: 0 }} /> : null}
        {marks.map((m) => (
          <div key={m.label}>
            <span
              aria-hidden="true"
              className={`absolute top-12 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-ivory ${m.crack ? "bg-terracotta" : "bg-coffee"}`}
              style={{ left: `${pct(m.s)}%` }}
            />
            <div className={`absolute flex flex-col ${shift[m.align]} ${m.crack ? "bottom-14" : "top-14"}`} style={{ left: `${pct(m.s)}%` }}>
              {m.crack ? <span className="font-mono text-[0.6rem] whitespace-nowrap text-terracotta">{m.label}</span> : null}
              <span className="font-display text-sm leading-tight text-coffee">{formatDuration(m.s)}</span>
              {m.crack ? null : <span className="font-mono text-[0.6rem] whitespace-nowrap text-ink-muted">{m.label}</span>}
            </div>
          </div>
        ))}
      </div>
    </figure>
  );
}

async function RoastDetail({ params, searchParams }: PageProps<"/mypage/roasting/[id]">) {
  const { id } = await params;
  const user = await requireUser(`/mypage/roasting/${id}`);
  if (!UUID.test(id)) notFound();
  const { saved } = await searchParams;
  const supabase = await createSupabaseServerClient();
  if (!supabase) notFound();

  const { data: r, error } = await supabase
    .from("roasting_records")
    .select("id, green_bean_id, bean_name, country, region, variety, process, green_supplier, roasted_on, roaster_machine, green_weight_g, roasted_weight_g, weight_loss_pct, duration_seconds, charge_temp_c, drop_temp_c, first_crack_seconds, second_crack_seconds, roast_level, notes, rating, photo_path")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) throw new Error(`焙煎記録の取得に失敗しました: ${error.message}`);
  if (!r) notFound();

  const [photos, siblings] = await Promise.all([
    signedPhotoUrls(supabase, [r.photo_path]),
    r.green_bean_id
      ? supabase
          .from("roasting_records")
          .select("id, roasted_on, weight_loss_pct, roast_level, rating")
          .eq("user_id", user.id)
          .eq("green_bean_id", r.green_bean_id)
          .neq("id", r.id)
          .order("roasted_on", { ascending: false })
          .limit(6)
      : Promise.resolve({ data: null }),
  ]);
  const photoUrl = r.photo_path ? photos.get(r.photo_path) : undefined;
  const others = siblings.data ?? [];
  const development = r.duration_seconds !== null && r.first_crack_seconds !== null ? r.duration_seconds - r.first_crack_seconds : null;
  const level = ROAST_LEVELS.find((l) => l.value === r.roast_level);

  return (
    <>
      <RecordBreadcrumb items={[{ href: "/mypage/roasting", label: "焙煎ラボ" }, { label: r.bean_name }]} />
      {saved ? <Notice tone="success">焙煎記録を保存しました。</Notice> : null}

      <header className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-3">
          <p className="eyebrow">Roasted {formatDate(r.roasted_on)}</p>
          <h1 className="heading-serif text-[1.75rem] leading-snug text-coffee md:text-[2.2rem]">{r.bean_name}</h1>
          <p className="text-sm text-ink-muted">{[r.country, r.region, r.variety, r.process].filter(Boolean).join(" ・ ") || "産地の情報は未記入です"}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <ButtonLink href={`/mypage/roasting/new?from=${r.id}`} variant="secondary">
            同じ豆でもう一度焙煎
          </ButtonLink>
          <ButtonLink href={`/mypage/roasting/${r.id}/edit`} variant="secondary">
            編集する
          </ButtonLink>
        </div>
      </header>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <div className="flex flex-col gap-8">
          <section aria-label="重量の変化" className="grid grid-cols-3 overflow-hidden rounded-card border border-coffee/20 bg-paper sm:grid-cols-4">
            <div className="col-span-3 flex flex-col justify-center gap-1 border-b border-coffee/10 bg-terracotta-soft/40 p-6 sm:col-span-1 sm:border-r sm:border-b-0">
              <span className="font-mono text-[0.6rem] tracking-[0.16em] text-ink-muted uppercase">Weight loss</span>
              <span className="font-display text-4xl leading-none text-coffee">{formatPercent(r.weight_loss_pct)}</span>
            </div>
            {[
              ["焙煎前", formatGrams(r.green_weight_g)],
              ["焙煎後", formatGrams(r.roasted_weight_g)],
              ["焙煎度", level ? level.label : "—"],
            ].map(([label, value], i) => (
              <div key={label} className={`flex min-w-0 flex-col gap-1 p-4 sm:p-6 ${i > 0 ? "border-l border-coffee/10" : ""}`}>
                <span className="text-xs text-ink-muted">{label}</span>
                <span className="font-display text-xl text-coffee sm:text-2xl">{value}</span>
                {label === "焙煎度" && level ? <span className="text-xs text-ink-muted">{level.depth}</span> : null}
              </div>
            ))}
          </section>
          <p className="-mt-4 text-xs text-ink-muted">重量減少率 =(焙煎前 − 焙煎後)÷ 焙煎前 × 100</p>

          {r.duration_seconds !== null ? <Timeline duration={r.duration_seconds} first={r.first_crack_seconds} second={r.second_crack_seconds} /> : null}

          <dl className="border-t border-line">
            {[
              ["焙煎機", r.roaster_machine ?? "—"],
              ["焙煎時間", formatDuration(r.duration_seconds)],
              ["1ハゼ開始", formatDuration(r.first_crack_seconds)],
              ["2ハゼ開始", formatDuration(r.second_crack_seconds)],
              ["1ハゼから煎り止めまで", development === null ? "—" : formatDuration(development)],
              ["投入温度", temp(r.charge_temp_c)],
              ["煎り止め温度", temp(r.drop_temp_c)],
              ["生豆の購入先", r.green_supplier ?? "—"],
            ].map(([label, value]) => (
              <div key={label} className="grid grid-cols-[10rem_minmax(0,1fr)] gap-4 border-b border-line py-3 text-sm">
                <dt className="text-xs tracking-[0.1em] text-ink-muted">{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>

          <section className="flex flex-col gap-3">
            <div className="flex items-center gap-4">
              <h2 className="heading-serif text-lg text-coffee">焙煎後の評価</h2>
              <OverallBadge value={r.rating} />
            </div>
            {r.notes ? <p className="leading-loose whitespace-pre-wrap">{r.notes}</p> : <p className="text-sm text-ink-muted">焙煎メモはありません。</p>}
          </section>
        </div>

        <div className="flex flex-col gap-8">
          {photoUrl ? (
            <div className="relative aspect-[4/3] overflow-hidden rounded-card border border-line bg-cream">
              <Image src={photoUrl} alt={`${r.bean_name}の焙煎の写真`} fill unoptimized sizes="(min-width: 1024px) 40vw, 100vw" className="object-cover" />
            </div>
          ) : null}

          {others.length > 0 ? (
            <section aria-labelledby="same-bean-heading" className="flex flex-col gap-3">
              <h2 id="same-bean-heading" className="heading-serif text-lg text-coffee">
                同じ豆のほかの焙煎
              </h2>
              <ul className="flex flex-col gap-2">
                {others.map((o) => (
                  <li key={o.id}>
                    <Link href={`/mypage/roasting/${o.id}`} className="flex items-center justify-between gap-3 rounded-md border border-line bg-paper px-4 py-3 text-sm hover:border-coffee">
                      <span className="flex flex-col">
                        <span className="text-coffee">{formatDate(o.roasted_on)}</span>
                        <span className="text-xs text-ink-muted">{roastLevelLabel(o.roast_level) ?? "焙煎度 未記入"}</span>
                      </span>
                      <span className="font-display text-lg text-ink-muted">{formatPercent(o.weight_loss_pct)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link
                href={`/mypage/roasting/compare?${[r.id, ...others.slice(0, 3).map((o) => o.id)].map((x) => `ids=${x}`).join("&")}`}
                className="text-sm text-coffee underline underline-offset-4"
              >
                この豆の焙煎条件を並べて比べる
              </Link>
            </section>
          ) : null}
        </div>
      </div>

      <div className="flex flex-col items-start gap-6 border-t border-line pt-8 sm:flex-row sm:items-center sm:justify-between">
        <Link href="/mypage/roasting" className={buttonClass("ghost", "md", "px-0 text-sm")}>
          ← 焙煎記録の一覧へ
        </Link>
        <form action={deleteRoast}>
          <input type="hidden" name="id" value={r.id} />
          <ConfirmSubmitButton message="この焙煎記録を削除します。元に戻せません。よろしいですか?" className="px-0 text-sm text-danger">
            この焙煎記録を削除する
          </ConfirmSubmitButton>
        </form>
      </div>
    </>
  );
}
