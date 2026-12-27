import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";
import { Notice } from "@/components/ui/notice";
import { SectionHeading } from "@/components/ui/section-heading";
import { LoadingState } from "@/components/ui/spinner";
import { requireAdmin } from "@/lib/auth/dal";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { deleteCafe } from "../actions";
import { CafeEditor } from "../cafe-editor";

export const metadata: Metadata = { title: "お店の編集", robots: { index: false } };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function EditCafePage({ params, searchParams }: PageProps<"/admin/cafes/[id]">) {
  return (
    <div className="flex flex-col gap-10">
      <Link href="/admin/cafes" className="text-xs tracking-[0.1em] text-ink-muted hover:text-coffee">
        ← お店の一覧へ
      </Link>
      <Suspense fallback={<LoadingState />}>
        <EditCafe params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function EditCafe({ params, searchParams }: PageProps<"/admin/cafes/[id]">) {
  const { id } = await params;
  await requireAdmin(`/admin/cafes/${id}`);
  if (!UUID.test(id)) notFound();
  const { created, from } = await searchParams;

  const supabase = await createSupabaseServerClient();
  if (!supabase) notFound();
  const { data: cafe, error } = await supabase
    .from("cafes")
    .select(
      "id, slug, name, prefecture, city, address, latitude, longitude, shop_types, description, features, business_hours, regular_holiday, website_url, instagram_url, source_name, source_url, source_checked_on, is_sample, status, verified, osm_ref, roast_levels, origins, brew_methods, services",
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`お店の取得に失敗しました: ${error.message}`);
  if (!cafe) notFound();

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <SectionHeading as="h1" eyebrow="お店の編集" title={cafe.name} />
        {cafe.status === "published" ? (
          <Link href={`/cafes/${cafe.slug}`} className="text-sm text-coffee underline underline-offset-4">
            公開ページを見る
          </Link>
        ) : null}
      </div>
      {from === "candidate" ? (
        <Notice title="OpenStreetMap の候補から下書きを作りました">
          公開する前に、公式サイトや SNS で営業していることと住所を確かめてください。確かめたページの URL と確認日を「取得元」に入れ、
          お店の種類と説明を書いてから「公開」にします。地図の位置は OpenStreetMap のものです。
        </Notice>
      ) : null}
      <CafeEditor cafe={cafe} created={created === "1"} />
      <form action={deleteCafe} className="flex flex-col items-start gap-3 border-t border-line pt-8">
        <input type="hidden" name="id" value={cafe.id} />
        <p className="text-xs text-ink-muted">
          削除すると元に戻せません。ユーザーのお気に入りも削除されます。閉店・移転などで掲載をやめるだけなら「下書き」にしてください。
        </p>
        <ConfirmSubmitButton message="このお店を削除します。よろしいですか?" className="px-0 text-sm text-danger">
          このお店を削除する
        </ConfirmSubmitButton>
      </form>
    </div>
  );
}
