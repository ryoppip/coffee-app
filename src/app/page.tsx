import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { HeroVisual } from "@/components/home/hero-visual";
import { HomeLearning } from "@/components/home/home-learning";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";

const FEATURES = [
  {
    no: "01",
    en: "Learn",
    title: "学ぶ",
    body: "図鑑と学習コースで、珈琲を基礎から体系的に。品種、産地、精製、焙煎、抽出まで、一杯の背景を知っていきます。",
    href: "/learn",
    cta: "学びの扉へ",
  },
  {
    no: "02",
    en: "Quiz",
    title: "確かめる",
    body: "学んだことを、問いに変えてもう一度。正解の理由まで分かる解説で、知識が自分の言葉になっていきます。",
    href: "/quiz",
    cta: "クイズへ",
  },
  {
    no: "03",
    en: "Cafés",
    title: "出会う",
    body: "愛知・岐阜・三重・静岡の自家焙煎店やロースターへ。本で読んだ味を、実際の一杯で確かめに出かけましょう。",
    href: "/cafes",
    cta: "お店を探す",
  },
  {
    no: "04",
    en: "Records",
    title: "記録する",
    body: "テイスティング、抽出レシピ、焙煎の記録。積み重ねたノートが、自分の好みと、理想の一杯への道しるべになります。",
    href: "/mypage",
    cta: "マイページへ",
  },
] as const;

const JOURNEY = [
  { step: "知る", en: "Know", body: "豆の個性と、味が生まれる理由を知る。" },
  { step: "味わう", en: "Taste", body: "飲んだ一杯を言葉にして、好みを見つける。" },
  { step: "淹れる", en: "Brew", body: "条件を変えて試し、理想の抽出を探る。" },
  { step: "焼く", en: "Roast", body: "生豆から向き合い、自分の焙煎を育てる。" },
  { step: "届ける", en: "Share", body: "いつか、その一杯を誰かのひとときに。" },
] as const;

export default function HomePage() {
  return (
    <>
      {/* ヒーロー */}
      <section className="pt-12 pb-20 md:pt-20 md:pb-32">
        <Container className="grid items-center gap-14 md:grid-cols-[1.05fr_1fr] md:gap-16">
          <div className="animate-fade-up flex flex-col items-center gap-10 text-center md:items-start md:text-left">
            <Logo size="lg" withKana />
            <div className="flex flex-col gap-6">
              <h1 className="heading-serif text-[1.35rem] leading-[1.9] text-coffee sm:text-3xl md:text-[2.1rem]">
                一杯の珈琲が、
                <br />
                人生を変える一瞬になる。
              </h1>
              <p className="heading-serif text-[0.95rem] tracking-[0.18em] text-ink-muted">
                癒しを届ける。心に残る時間をつくる。
              </p>
              <p className="font-display text-lg italic tracking-[0.1em] text-coffee-soft">
                Coffee, a moment to remember.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-4 md:justify-start">
              <ButtonLink href="/learn" size="lg">
                学びをはじめる
              </ButtonLink>
              <ButtonLink href="/signup" size="lg" variant="secondary">
                記録をはじめる
              </ButtonLink>
            </div>
          </div>
          <div className="animate-fade-up [animation-delay:200ms]">
            <HeroVisual />
          </div>
        </Container>
      </section>

      {/* コンセプト */}
      <section aria-labelledby="concept-heading" className="border-y border-line/70 bg-paper py-20 md:py-28">
        <Container width="narrow" className="flex flex-col items-center gap-10 text-center">
          <p className="eyebrow">Concept</p>
          <h2 id="concept-heading" className="heading-serif text-xl leading-loose text-coffee md:text-2xl">
            何気ない一杯が、
            <br className="sm:hidden" />
            心に残る特別な時間になる。
          </h2>
          <div className="flex flex-col gap-6 text-[0.95rem] leading-[2.2] text-ink">
            <p>
              珈琲を通じて、日常に癒しを届けたい。
              <br />
              そして、その一瞬が誰かの人生を少し変えるかもしれない。
            </p>
            <p>
              HITOTOKI は、珈琲の知識を学び、自分の好みを見つけ、
              <br className="hidden sm:inline" />
              焙煎や抽出を探求し、いつか自分の一杯を誰かに届けるための場所です。
            </p>
          </div>
        </Container>
      </section>

      {/* できること */}
      <section aria-labelledby="features-heading" className="py-20 md:py-28">
        <Container className="flex flex-col gap-14">
          <SectionHeading
            eyebrow="What you can do"
            title={<span id="features-heading">HITOTOKI でできること</span>}
            description="学びと経験を、少しずつ積み重ねていくための四つの入り口。"
          />
          <ul className="grid gap-px overflow-hidden rounded-card border border-line bg-line sm:grid-cols-2">
            {FEATURES.map((f) => (
              <li key={f.no} className="bg-ivory">
                <Link
                  href={f.href}
                  className="group flex h-full flex-col gap-5 p-8 transition-colors duration-500 ease-calm hover:bg-paper md:p-10"
                >
                  <div className="flex items-baseline gap-4">
                    <span className="font-display text-3xl text-beige-deep">{f.no}</span>
                    <span className="eyebrow text-sm">{f.en}</span>
                  </div>
                  <h3 className="heading-serif text-xl text-coffee">{f.title}</h3>
                  <p className="text-[0.92rem] leading-loose text-ink-muted">{f.body}</p>
                  <span className="mt-auto inline-flex items-center gap-3 pt-2 text-sm tracking-[0.12em] text-coffee">
                    {f.cta}
                    <span
                      aria-hidden="true"
                      className="h-px w-6 bg-coffee transition-all duration-500 ease-calm group-hover:w-10"
                    />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* おすすめ記事・学習コース */}
      <HomeLearning />

      {/* 一杯を届けるまでの道のり */}
      <section aria-labelledby="journey-heading" className="bg-coffee-deep py-20 text-ivory md:py-28">
        <Container className="flex flex-col gap-14">
          <div className="flex flex-col gap-3">
            <p className="font-display text-[0.95rem] italic tracking-[0.12em] text-beige-deep">Journey</p>
            <h2 id="journey-heading" className="heading-serif text-2xl text-ivory md:text-[1.75rem]">
              一杯を、誰かに届けるまで
            </h2>
            <p className="max-w-xl text-[0.95rem] leading-loose text-beige">
              知ることから始まり、いつか自分で焙煎した一杯を、マルシェやポップアップで手渡せる日まで。
            </p>
          </div>
          <ol className="grid gap-10 sm:grid-cols-2 lg:grid-cols-5 lg:gap-6">
            {JOURNEY.map((j, i) => (
              <li key={j.step} className="flex flex-col gap-3 border-t border-ivory/20 pt-6">
                <span className="font-display text-sm tracking-[0.2em] text-beige-deep">
                  {String(i + 1).padStart(2, "0")} — {j.en}
                </span>
                <span className="heading-serif text-lg">{j.step}</span>
                <span className="text-sm leading-relaxed text-beige">{j.body}</span>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      {/* はじめる */}
      <section className="pt-24 md:pt-32">
        <Container width="narrow" className="flex flex-col items-center gap-8 text-center">
          <p className="eyebrow">Begin</p>
          <h2 className="heading-serif text-2xl text-coffee">今日のひとときから、はじめよう。</h2>
          <p className="text-[0.95rem] leading-loose text-ink-muted">
            学ぶだけなら登録は必要ありません。
            <br />
            記録を残したくなったら、いつでも。
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <ButtonLink href="/learn" size="lg">
              学びをはじめる
            </ButtonLink>
            <ButtonLink href="/signup" size="lg" variant="secondary">
              アカウントをつくる
            </ButtonLink>
          </div>
        </Container>
      </section>
    </>
  );
}
