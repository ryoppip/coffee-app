import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { RecordBreadcrumb } from "@/components/records/record-nav";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { LoadingState } from "@/components/ui/spinner";
import { requireUser } from "@/lib/auth/dal";
import { freshFormKey } from "@/lib/records/form-key";
import { todayInTokyo } from "@/lib/records/labels";
import { signedPhotoUrls } from "@/lib/records/photos";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { TastingForm } from "../../tasting-form";

export const metadata: Metadata = { title: "テイスティングノートの編集", robots: { index: false } };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function EditTastingPage({ params }: PageProps<"/mypage/tasting/[id]/edit">) {
  return (
    <Container width="narrow" className="flex flex-col gap-10 py-14 md:py-20">
      <Suspense fallback={<LoadingState />}>
        <EditTasting params={params} />
      </Suspense>
    </Container>
  );
}

async function EditTasting({ params }: Pick<PageProps<"/mypage/tasting/[id]/edit">, "params">) {
  const { id } = await params;
  const user = await requireUser(`/mypage/tasting/${id}/edit`);
  if (!UUID.test(id)) notFound();
  const supabase = await createSupabaseServerClient();
  if (!supabase) notFound();
  const { data: note, error } = await supabase
    .from("tasting_notes")
    .select("id, coffee_name, country, region, farm, variety, process, roast_level, shop_name, tasted_on, photo_path, aroma_score, acidity_score, bitterness_score, sweetness_score, body_score, aftertaste_score, overall_score, memo")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) throw new Error(`記録の取得に失敗しました: ${error.message}`);
  if (!note) notFound();
  const photoUrl = note.photo_path ? ((await signedPhotoUrls(supabase, [note.photo_path])).get(note.photo_path) ?? null) : null;

  return (
    <>
      <RecordBreadcrumb items={[{ href: "/mypage/tasting", label: "テイスティングノート" }, { href: `/mypage/tasting/${note.id}`, label: note.coffee_name }, { label: "編集" }]} />
      <SectionHeading as="h1" eyebrow="Edit tasting note" title="記録を編集する" />
      <TastingForm key={freshFormKey()} note={note} photoUrl={photoUrl} today={todayInTokyo()} />
    </>
  );
}
