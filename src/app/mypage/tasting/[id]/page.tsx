import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { RecordBreadcrumb } from "@/components/records/record-nav";
import { OverallBadge, ScoreMeter } from "@/components/records/score";
import { ButtonLink } from "@/components/ui/button";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";
import { Container } from "@/components/ui/container";
import { Notice } from "@/components/ui/notice";
import { LoadingState } from "@/components/ui/spinner";
import { requireUser } from "@/lib/auth/dal";
import { TASTE_SCORES, formatDate, roastLevelLabel } from "@/lib/records/labels";
import { signedPhotoUrls } from "@/lib/records/photos";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { deleteTasting } from "../actions";

export const metadata: Metadata = { title: "テイスティングノート", robots: { index: false } };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function TastingDetailPage({ params, searchParams }: PageProps<"/mypage/tasting/[id]">) {
  return (
    <Container className="flex flex-col gap-10 py-14 md:py-20">
      <Suspense fallback={<LoadingState label="記録を読み込んでいます" />}>
        <TastingDetail params={params} searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

async function TastingDetail({ params, searchParams }: PageProps<"/mypage/tasting/[id]">) {
  const { id } = await params;
  const user = await requireUser(`/mypage/tasting/${id}`);
  if (!UUID.test(id)) notFound();
  const { saved } = await searchParams;
  const supabase = await createSupabaseServerClient();
  if (!supabase) notFound();
  const { data: note, error } = await supabase.from("tasting_notes").select("*").eq("id", id).eq("user_id", user.id).maybeSingle();
  if (error) throw new Error(`記録の取得に失敗しました: ${error.message}`);
  if (!note) notFound();
  const photoUrl = note.photo_path ? (await signedPhotoUrls(supabase, [note.photo_path])).get(note.photo_path) : undefined;

  const facts = [
    ["生産国", note.country],
    ["地域", note.region],
    ["農園", note.farm],
    ["品種", note.variety],
    ["精製方法", note.process],
    ["焙煎度", roastLevelLabel(note.roast_level)],
    ["購入店舗", note.shop_name],
  ] as const;

  return (
    <>
      <RecordBreadcrumb items={[{ href: "/mypage/tasting", label: "テイスティングノート" }, { label: note.coffee_name }]} />
      {saved ? <Notice tone="success">記録を保存しました。</Notice> : null}

      <header className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-3">
          <p className="eyebrow">Tasted on {note.tasted_on.replaceAll("-", ".")}</p>
          <h1 className="heading-serif text-[1.75rem] leading-snug text-coffee md:text-[2.2rem]">{note.coffee_name}</h1>
          <p className="text-sm text-ink-muted">{formatDate(note.tasted_on)}に飲んだ一杯</p>
        </div>
        <div className="flex items-center gap-3">
          <ButtonLink href={`/mypage/tasting/${note.id}/edit`} variant="secondary">
            編集する
          </ButtonLink>
        </div>
      </header>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-8">
          {photoUrl ? (
            <div className="relative aspect-[4/3] overflow-hidden rounded-card border border-line bg-cream">
              <Image src={photoUrl} alt={`${note.coffee_name}の写真`} fill unoptimized sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
            </div>
          ) : null}
          <dl className="border-t border-line">
            {facts.map(([label, value]) => (
              <div key={label} className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-4 border-b border-line py-3 text-sm">
                <dt className="text-xs tracking-[0.1em] text-ink-muted">{label}</dt>
                <dd className={value ? "text-ink" : "text-ink-muted"}>{value ?? "—"}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="flex flex-col gap-8">
          <section aria-labelledby="scores-heading" className="flex flex-col gap-5 rounded-card border border-coffee/20 bg-paper p-6">
            <div className="flex items-center justify-between">
              <h2 id="scores-heading" className="eyebrow">
                Tasting scores
              </h2>
              <div className="flex items-baseline gap-2">
                <span className="text-xs text-ink-muted">総合評価</span>
                <OverallBadge value={note.overall_score} />
              </div>
            </div>
            <div className="flex flex-col gap-3">
              {TASTE_SCORES.map((t) => (
                <ScoreMeter key={t.key} label={t.label} value={note[t.key]} />
              ))}
            </div>
          </section>
          <section aria-labelledby="memo-heading" className="flex flex-col gap-3">
            <h2 id="memo-heading" className="heading-serif text-lg text-coffee">
              メモ
            </h2>
            {note.memo ? (
              <p className="leading-loose whitespace-pre-wrap text-ink">{note.memo}</p>
            ) : (
              <p className="text-sm text-ink-muted">メモはありません。</p>
            )}
          </section>
        </div>
      </div>

      <div className="flex flex-col items-start gap-6 border-t border-line pt-8 sm:flex-row sm:items-center sm:justify-between">
        <Link href="/mypage/tasting" className="text-sm text-coffee underline underline-offset-4">
          ← 記録の一覧へ
        </Link>
        <form action={deleteTasting}>
          <input type="hidden" name="id" value={note.id} />
          <ConfirmSubmitButton message="この記録を削除します。写真も削除され、元に戻せません。よろしいですか?" className="px-0 text-sm text-danger">
            この記録を削除する
          </ConfirmSubmitButton>
        </form>
      </div>
    </>
  );
}
