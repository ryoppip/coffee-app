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
import { RoastForm } from "../../roast-form";

export const metadata: Metadata = { title: "焙煎記録の編集", robots: { index: false } };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function EditRoastPage({ params }: PageProps<"/mypage/roasting/[id]/edit">) {
  return (
    <Container width="narrow" className="flex flex-col gap-10 py-14 md:py-20">
      <Suspense fallback={<LoadingState />}>
        <EditRoast params={params} />
      </Suspense>
    </Container>
  );
}

async function EditRoast({ params }: Pick<PageProps<"/mypage/roasting/[id]/edit">, "params">) {
  const { id } = await params;
  const user = await requireUser(`/mypage/roasting/${id}/edit`);
  if (!UUID.test(id)) notFound();
  const supabase = await createSupabaseServerClient();
  if (!supabase) notFound();
  const [{ data: roast, error }, beans] = await Promise.all([
    supabase
      .from("roasting_records")
      .select("id, bean_name, country, region, variety, process, green_supplier, roasted_on, roaster_machine, green_weight_g, roasted_weight_g, duration_seconds, charge_temp_c, drop_temp_c, first_crack_seconds, second_crack_seconds, roast_level, notes, rating, photo_path")
      .eq("id", id)
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase.from("green_beans").select("name").eq("user_id", user.id).order("name"),
  ]);
  if (error) throw new Error(`焙煎記録の取得に失敗しました: ${error.message}`);
  if (!roast) notFound();
  const photoUrl = roast.photo_path ? ((await signedPhotoUrls(supabase, [roast.photo_path])).get(roast.photo_path) ?? null) : null;

  return (
    <>
      <RecordBreadcrumb items={[{ href: "/mypage/roasting", label: "焙煎ラボ" }, { href: `/mypage/roasting/${roast.id}`, label: roast.bean_name }, { label: "編集" }]} />
      <SectionHeading as="h1" eyebrow="Edit roast" title="焙煎記録を編集する" />
      <RoastForm key={freshFormKey()} roast={roast} photoUrl={photoUrl} today={todayInTokyo()} beanNames={(beans.data ?? []).map((b) => b.name)} />
    </>
  );
}
