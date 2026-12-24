import type { Metadata } from "next";
import { Suspense } from "react";
import { RecordBreadcrumb } from "@/components/records/record-nav";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { LoadingState } from "@/components/ui/spinner";
import { requireUser } from "@/lib/auth/dal";
import { freshFormKey } from "@/lib/records/form-key";
import { todayInTokyo } from "@/lib/records/labels";
import { TastingForm } from "../tasting-form";

export const metadata: Metadata = { title: "テイスティングを記録する" };

export default function NewTastingPage() {
  return (
    <Container width="narrow" className="flex flex-col gap-10 py-14 md:py-20">
      <RecordBreadcrumb items={[{ href: "/mypage/tasting", label: "テイスティングノート" }, { label: "新しい記録" }]} />
      <SectionHeading as="h1" eyebrow="New tasting note" title="一杯を記録する" description="わかる項目だけで大丈夫です。コーヒー名と飲んだ日があれば保存できます。" />
      <Suspense fallback={<LoadingState />}>
        <NewTasting />
      </Suspense>
    </Container>
  );
}

async function NewTasting() {
  await requireUser("/mypage/tasting/new");
  return <TastingForm key={freshFormKey()} note={null} photoUrl={null} today={todayInTokyo()} />;
}
