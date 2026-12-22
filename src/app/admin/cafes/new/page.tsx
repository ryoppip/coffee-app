import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SectionHeading } from "@/components/ui/section-heading";
import { LoadingState } from "@/components/ui/spinner";
import { requireAdmin } from "@/lib/auth/dal";
import { CafeEditor } from "../cafe-editor";

export const metadata: Metadata = { title: "お店の登録", robots: { index: false } };

export default function NewCafePage() {
  return (
    <div className="flex flex-col gap-10">
      <Link href="/admin/cafes" className="text-xs tracking-[0.1em] text-ink-muted hover:text-coffee">
        ← お店の一覧へ
      </Link>
      <SectionHeading as="h1" eyebrow="New café" title="お店を登録する" />
      <Suspense fallback={<LoadingState />}>
        <NewCafeForm />
      </Suspense>
    </div>
  );
}

async function NewCafeForm() {
  await requireAdmin("/admin/cafes/new");
  return <CafeEditor cafe={null} />;
}
