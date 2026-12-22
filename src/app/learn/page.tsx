import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArticleCard } from "@/components/learn/article-card";
import { CourseCard } from "@/components/learn/course-card";
import { ResumeCard } from "@/components/learn/resume-card";
import { SearchForm } from "@/components/learn/search-form";
import { TagList } from "@/components/learn/tag-list";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { SectionHeading } from "@/components/ui/section-heading";
import { getArticleCountsByCategory, getCategories, getFeaturedArticles, getPopularTags } from "@/lib/content/articles";
import { getCourses } from "@/lib/content/courses";

export const metadata: Metadata = {
  title: "学ぶ",
  description: "コーヒー図鑑と学習コースで、珈琲を基礎から体系的に学ぶ。",
};

export default function LearnPage() {
  return (
    <Container className="flex flex-col gap-20 py-14 md:gap-24 md:py-20">
      <section className="flex flex-col gap-8">
        <SectionHeading
          as="h1"
          eyebrow="Learn"
          title="珈琲を、学ぶ"
          description="基礎知識から焙煎・抽出の理論まで。一杯の向こう側にあることを、少しずつ知っていくための場所です。"
        />
        <div className="max-w-2xl">
          <SearchForm />
        </div>
        <Suspense fallback={null}>
          <ResumeCard />
        </Suspense>
      </section>

      <CoursesSection />
      <CategoriesSection />
      <FeaturedSection />
      <TagsSection />
    </Container>
  );
}

async function CoursesSection() {
  const courses = await getCourses();
  return (
    <section aria-labelledby="courses-heading" className="flex flex-col gap-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <SectionHeading
          eyebrow="Courses"
          title={<span id="courses-heading">学習コース</span>}
          description="入門から専門まで、おすすめの順に並べています。上から順に進めると、基礎から応用へ自然につながります。"
        />
        {courses.length > 0 ? (
          <ButtonLink href="/learn/courses" variant="ghost" className="self-start px-0 md:self-auto">
            すべてのコースを見る →
          </ButtonLink>
        ) : null}
      </div>
      {courses.length === 0 ? (
        <EmptyState title="コースを準備しています">公開までもう少しお待ちください。</EmptyState>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {courses.slice(0, 3).map((course, i) => (
            <li key={course.id}>
              <CourseCard course={course} order={i + 1} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

async function CategoriesSection() {
  const [categories, counts] = await Promise.all([getCategories(), getArticleCountsByCategory()]);
  return (
    <section aria-labelledby="categories-heading" className="flex flex-col gap-8">
      <SectionHeading
        eyebrow="Encyclopedia"
        title={<span id="categories-heading">コーヒー図鑑</span>}
        description="知りたいことから、自由に。カテゴリごとに入門から専門までの記事を揃えています。"
      />
      {categories.length === 0 ? (
        <EmptyState title="図鑑を準備しています">公開までもう少しお待ちください。</EmptyState>
      ) : (
        <ul className="grid gap-px overflow-hidden rounded-card border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((c, i) => (
            <li key={c.id} className="bg-ivory">
              <Link
                href={`/learn/articles?category=${c.slug}`}
                className="group flex h-full flex-col gap-2 p-6 transition-colors duration-500 hover:bg-paper"
              >
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-display text-xl text-beige-deep">{String(i + 1).padStart(2, "0")}</span>
                  <span className="text-xs text-ink-muted">{counts[c.id] ?? 0} 記事</span>
                </div>
                <h3 className="heading-serif text-[1.05rem] text-coffee">{c.name}</h3>
                <p className="text-sm leading-relaxed text-ink-muted">{c.description}</p>
              </Link>
            </li>
          ))}
          <GridFiller count={categories.length} />
        </ul>
      )}
    </section>
  );
}

/** 格子の最後の行に空きができるとき、地図帳の余白のような飾りで埋める */
function GridFiller({ count }: { count: number }) {
  const fillSm = count % 2;
  const fillLg = (3 - (count % 3)) % 3;
  if (!fillSm && !fillLg) return null;
  const sm = fillSm ? "sm:flex" : "";
  const lg = fillLg === 2 ? "lg:flex lg:col-span-2" : fillLg === 1 ? "lg:flex lg:col-span-1" : "lg:hidden";
  return (
    <li aria-hidden="true" className={`bg-grid hidden items-end justify-between gap-3 bg-paper p-6 font-mono text-[0.62rem] tracking-[0.2em] text-ink-muted uppercase ${sm} ${lg}`}>
      <span>More routes ahead</span>
      <span className="text-terracotta">→</span>
    </li>
  );
}

async function FeaturedSection() {
  const articles = await getFeaturedArticles(6);
  if (articles.length === 0) return null;
  return (
    <section aria-labelledby="featured-heading" className="flex flex-col gap-8">
      <SectionHeading
        eyebrow="For beginners"
        title={<span id="featured-heading">はじめての方へ</span>}
        description="まずはここから。専門用語をなるべく使わずに、珈琲の基本を解説しています。"
      />
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {articles.map((a) => (
          <li key={a.id}>
            <ArticleCard article={a} />
          </li>
        ))}
      </ul>
    </section>
  );
}

async function TagsSection() {
  const tags = await getPopularTags();
  if (tags.length === 0) return null;
  return (
    <section aria-labelledby="tags-heading" className="flex flex-col gap-6">
      <h2 id="tags-heading" className="heading-serif text-lg text-coffee">
        タグから探す
      </h2>
      <TagList tags={tags.map((t) => t.tag)} />
    </section>
  );
}
