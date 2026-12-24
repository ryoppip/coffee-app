import type { Metadata } from "next";
import { Suspense } from "react";
import { RecordBreadcrumb } from "@/components/records/record-nav";
import { Container } from "@/components/ui/container";
import { Notice } from "@/components/ui/notice";
import { SectionHeading } from "@/components/ui/section-heading";
import { LoadingState } from "@/components/ui/spinner";
import { requireUser } from "@/lib/auth/dal";
import { freshFormKey } from "@/lib/records/form-key";
import { todayInTokyo } from "@/lib/records/labels";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { type RoastFormValues } from "../actions";
import { RoastForm } from "../roast-form";

export const metadata: Metadata = { title: "焙煎を記録する" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function NewRoastPage({ searchParams }: PageProps<"/mypage/roasting/new">) {
  return (
    <Container width="narrow" className="flex flex-col gap-10 py-14 md:py-20">
      <RecordBreadcrumb items={[{ href: "/mypage/roasting", label: "焙煎ラボ" }, { label: "新しい焙煎" }]} />
      <SectionHeading as="h1" eyebrow="New roast" title="焙煎を記録する" description="豆の名前・焙煎日・焙煎前後の重量があれば保存できます。ほかの項目はわかる範囲で。" />
      <Suspense fallback={<LoadingState />}>
        <NewRoast searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

async function NewRoast({ searchParams }: Pick<PageProps<"/mypage/roasting/new">, "searchParams">) {
  const user = await requireUser("/mypage/roasting/new");
  const { from } = await searchParams;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return <Notice tone="error">Supabase の接続設定が見つかりません。</Notice>;

  const fromId = typeof from === "string" && UUID.test(from) ? from : null;
  const [beans, source] = await Promise.all([
    supabase.from("green_beans").select("name").eq("user_id", user.id).order("name"),
    fromId
      ? supabase
          .from("roasting_records")
          .select("bean_name, country, region, variety, process, green_supplier, roaster_machine, green_weight_g")
          .eq("id", fromId)
          .eq("user_id", user.id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  // 「同じ豆でもう一度焙煎」: 豆の情報と焙煎機・投入量だけを引き継ぐ(結果の値は引き継がない)
  const s = source.data;
  const preset: Partial<RoastFormValues> | undefined = s
    ? {
        beanName: s.bean_name,
        country: s.country ?? "",
        region: s.region ?? "",
        variety: s.variety ?? "",
        process: s.process ?? "",
        greenSupplier: s.green_supplier ?? "",
        roasterMachine: s.roaster_machine ?? "",
        greenWeightG: String(Number(s.green_weight_g)),
      }
    : undefined;

  return (
    <>
      {s ? <Notice tone="info">「{s.bean_name}」の豆の情報と焙煎機・焙煎前の重量を引き継いでいます。</Notice> : null}
      <RoastForm key={freshFormKey()} roast={null} photoUrl={null} today={todayInTokyo()} beanNames={(beans.data ?? []).map((b) => b.name)} preset={preset} />
    </>
  );
}
