import { ArticleCard } from "@/components/learn/article-card";
import { CourseCard } from "@/components/learn/course-card";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { getFeaturedArticles } from "@/lib/content/articles";
import { getCourses } from "@/lib/content/courses";

/** ホームの「おすすめ記事」と「学習コース」(コンテンツがなければ表示しない) */
export async function HomeLearning() {
  const [articles, courses] = await Promise.all([getFeaturedArticles(3), getCourses()]);
  if (articles.length === 0 && courses.length === 0) return null;

  return (
    <Container className="flex flex-col gap-20 pb-20 md:gap-24 md:pb-28">
      {articles.length > 0 ? (
        <section aria-labelledby="home-articles" className="flex flex-col gap-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <SectionHeading
              eyebrow="Recommended"
              title={<span id="home-articles">おすすめの記事</span>}
              description="はじめの一杯に。珈琲の基本を、やさしく解説しています。"
            />
            <ButtonLink href="/learn/articles" variant="ghost" className="self-start px-0 md:self-auto">
              図鑑をひらく →
            </ButtonLink>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {articles.map((a) => (
              <li key={a.id}>
                <ArticleCard article={a} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {courses.length > 0 ? (
        <section aria-labelledby="home-courses" className="flex flex-col gap-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <SectionHeading
              eyebrow="Courses"
              title={<span id="home-courses">学習コース</span>}
              description="入門から専門まで。順番に進めるだけで、知識が自然とつながっていきます。"
            />
            <ButtonLink href="/learn/courses" variant="ghost" className="self-start px-0 md:self-auto">
              すべてのコース →
            </ButtonLink>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {courses.slice(0, 3).map((course, i) => (
              <li key={course.id}>
                <CourseCard course={course} order={i + 1} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </Container>
  );
}
