import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { RecordBreadcrumb } from "@/components/records/record-nav";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { LoadingState } from "@/components/ui/spinner";
import { requireUser } from "@/lib/auth/dal";
import { freshFormKey } from "@/lib/records/form-key";
import { signedPhotoUrls } from "@/lib/records/photos";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { RecipeForm } from "../../recipe-form";

export const metadata: Metadata = { title: "抽出レシピの編集", robots: { index: false } };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function EditRecipePage({ params, searchParams }: PageProps<"/mypage/recipes/[id]/edit">) {
  return (
    <Container width="narrow" className="flex flex-col gap-10 py-14 md:py-20">
      <Suspense fallback={<LoadingState />}>
        <EditRecipe params={params} searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

async function EditRecipe({ params, searchParams }: PageProps<"/mypage/recipes/[id]/edit">) {
  const { id } = await params;
  const user = await requireUser(`/mypage/recipes/${id}/edit`);
  if (!UUID.test(id)) notFound();
  const { copied } = await searchParams;
  const supabase = await createSupabaseServerClient();
  if (!supabase) notFound();
  const { data: recipe, error } = await supabase
    .from("brewing_recipes")
    .select("id, name, bean_name, brewer, dose_g, water_g, water_temp_c, grind_size, bloom_seconds, total_time_seconds, brew_method, flavor_notes, comment, photo_path, pours:brewing_recipe_pours(pour_index, water_g, start_seconds)")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) throw new Error(`レシピの取得に失敗しました: ${error.message}`);
  if (!recipe) notFound();
  const photoUrl = recipe.photo_path ? ((await signedPhotoUrls(supabase, [recipe.photo_path])).get(recipe.photo_path) ?? null) : null;

  return (
    <>
      <RecordBreadcrumb items={[{ href: "/mypage/recipes", label: "抽出レシピ" }, { href: `/mypage/recipes/${recipe.id}`, label: recipe.name }, { label: "編集" }]} />
      <SectionHeading as="h1" eyebrow="Edit recipe" title="レシピを編集する" />
      <RecipeForm key={freshFormKey()} recipe={recipe} photoUrl={photoUrl} copied={copied === "1"} />
    </>
  );
}
