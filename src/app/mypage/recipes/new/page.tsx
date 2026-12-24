import type { Metadata } from "next";
import { Suspense } from "react";
import { RecordBreadcrumb } from "@/components/records/record-nav";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { LoadingState } from "@/components/ui/spinner";
import { requireUser } from "@/lib/auth/dal";
import { freshFormKey } from "@/lib/records/form-key";
import { RecipeForm } from "../recipe-form";

export const metadata: Metadata = { title: "抽出レシピを記録する" };

export default function NewRecipePage() {
  return (
    <Container width="narrow" className="flex flex-col gap-10 py-14 md:py-20">
      <RecordBreadcrumb items={[{ href: "/mypage/recipes", label: "抽出レシピ" }, { label: "新しいレシピ" }]} />
      <SectionHeading as="h1" eyebrow="New recipe" title="レシピを記録する" description="レシピ名・器具・粉量・湯量があれば保存できます。ほかの項目はわかる範囲で。" />
      <Suspense fallback={<LoadingState />}>
        <NewRecipe />
      </Suspense>
    </Container>
  );
}

async function NewRecipe() {
  await requireUser("/mypage/recipes/new");
  return <RecipeForm key={freshFormKey()} recipe={null} photoUrl={null} />;
}
