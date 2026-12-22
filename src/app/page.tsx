import Link from "next/link";
import { HeroVisual } from "@/components/home/hero-visual";
import { HomeLearning } from "@/components/home/home-learning";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";

const ROUTES = [
  {
    no: "01",
    en: "Learn",
    title: "知る",
    body: "産地、品種、精製、焙煎、抽出。一杯の味が生まれる理由を、図鑑とコースで基礎から順にたどります。",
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
    cta: "地図をひらく",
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

const STATIONS = ["Learn", "Quiz", "Cafés", "Records"] as const;

export default function HomePage() {
  return (
    <>
      {/* ヒーロー */}
      <section className="relative overflow-hidden pt-10 pb-20 md:pt-16 md:pb-28">
        <div aria-hidden="true" className="bg-contour absolute inset-0" />
        <Container className="relative grid items-center gap-12 lg:grid-cols-[1.05fr_1fr] lg:gap-14">
          <div className="animate-fade-up flex flex-col gap-8">
            <p className="eyebrow">Route 00 — Start here</p>
            <div className="flex flex-col gap-6">
              <p aria-hidden="true" className="heading-display text-[4.2rem] text-coffee sm:text-[5.6rem] md:text-[6.6rem]">
                Every cup
                <br />
                has a <span className="text-terracotta">road.</span>
              </p>
              <h1 className="heading-serif text-[1.3rem] leading-relaxed text-coffee sm:text-2xl md:text-[1.75rem]">
                一杯の珈琲が、
                <br />
                人生を変える一瞬になる。
              </h1>
              <p className="max-w-lg text-[0.95rem] leading-loose text-ink-muted">
                産地の畑から、焙煎機、ドリッパー、そしてあなたのカップへ。COFFEE ROADS は、一杯がたどってきた道を、学び、味わい、記録しながら旅する地図帳です。
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <ButtonLink href="/learn" size="lg">
                学びの旅をはじめる
              </ButtonLink>
              <ButtonLink href="/signup" size="lg" variant="secondary">
                記録をはじめる
              </ButtonLink>
            </div>
            {/* 路線図のような機能の並び */}
            <ol aria-label="できること" className="flex max-w-md items-center font-mono text-[0.62rem] tracking-[0.16em] text-ink-muted uppercase">
              {STATIONS.map((s, i) => (
                <li key={s} className="flex flex-1 items-center last:flex-none">
                  <span className="flex flex-col items-center gap-1.5">
                    <span className={`h-2.5 w-2.5 rounded-full border-2 ${i === 0 ? "border-terracotta bg-terracotta" : "border-coffee bg-ivory"}`} />
                    {s}
                  </span>
                  {i < STATIONS.length - 1 ? <span aria-hidden="true" className="mx-1 mb-5 h-0.5 flex-1 bg-coffee/70" /> : null}
                </li>
              ))}
            </ol>
          </div>
          <div className="animate-fade-up [animation-delay:200ms]">
            <HeroVisual />
          </div>
        </Container>
      </section>

      {/* コンセプト */}
      <section aria-labelledby="concept-heading" className="border-y border-coffee/15 bg-paper py-20 md:py-28">
        <Container className="grid gap-10 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:gap-16">
          <div className="flex flex-col gap-5">
            <p className="eyebrow">Concept</p>
            <p aria-hidden="true" className="heading-display text-[5.5rem] text-coffee/90 md:text-[8rem]">
              Roads<span className="text-terracotta">.</span>
            </p>
          </div>
          <div className="flex flex-col gap-7 md:pt-10">
            <h2 id="concept-heading" className="heading-serif text-xl leading-loose text-coffee md:text-2xl">
              何気ない一杯の向こうに、
              <br />
              長い道のりがある。
            </h2>
            <div className="flex flex-col gap-5 text-[0.95rem] leading-[2.1] text-ink">
              <p>
                赤道をはさむ「コーヒーベルト」の農園で実った一粒は、精製され、海を渡り、焙煎され、淹れられて、ようやく一杯になります。その道のりを知ると、いつもの一杯が少し違って見えてきます。
              </p>
              <p>
                COFFEE ROADS は、珈琲の知識を学び、自分の好みを見つけ、焙煎や抽出を探求し、いつか自分の一杯を誰かに届けるまでの道を、一緒に歩くための場所です。
              </p>
            </div>
          </div>
        </Container>
      </section>

      {/* できること:4つのルート */}
      <section aria-labelledby="routes-heading" className="py-20 md:py-28">
        <Container className="flex flex-col gap-14">
          <SectionHeading
            eyebrow="Four routes"
            title={<span id="routes-heading">COFFEE ROADS の歩き方</span>}
            description="学びと経験を、少しずつ積み重ねていくための四つのルート。どこから歩きはじめても構いません。"
          />
          <ol className="relative grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {/* ルートをつなぐ線(広い画面) */}
            <span aria-hidden="true" className="absolute top-[1.65rem] right-8 left-8 hidden h-0.5 bg-coffee/70 lg:block" />
            {ROUTES.map((r) => (
              <li key={r.no} className="relative">
                <Link
                  href={r.href}
                  className="group flex h-full flex-col gap-5 rounded-card border border-coffee/15 bg-paper p-6 transition-colors duration-500 ease-calm hover:border-coffee md:p-7"
                >
                  <div className="flex items-center justify-between">
                    <span className="relative z-10 flex h-[1.4rem] w-[1.4rem] items-center justify-center rounded-full border-2 border-coffee bg-ivory transition-colors duration-500 group-hover:border-terracotta group-hover:bg-terracotta">
                      <span className="h-1.5 w-1.5 rounded-full bg-coffee transition-colors group-hover:bg-ivory" />
                    </span>
                    <span className="font-mono text-[0.62rem] tracking-[0.2em] text-ink-muted uppercase">
                      Route {r.no} · {r.en}
                    </span>
                  </div>
                  <h3 className="heading-serif text-2xl text-coffee">{r.title}</h3>
                  <p className="text-[0.9rem] leading-loose text-ink-muted">{r.body}</p>
                  <span className="mt-auto inline-flex items-center gap-3 pt-2 text-sm tracking-[0.12em] text-coffee group-hover:text-terracotta">
                    {r.cta}
                    <span aria-hidden="true" className="transition-transform duration-500 ease-calm group-hover:translate-x-1">
                      →
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      {/* おすすめ記事・学習コース */}
      <HomeLearning />

      {/* 一杯を届けるまでの道のり:路線図 */}
      <section aria-labelledby="journey-heading" className="relative overflow-hidden bg-coffee-deep py-20 text-ivory md:py-28">
        <div aria-hidden="true" className="bg-contour-light absolute inset-0" />
        <Container className="relative flex flex-col gap-16">
          <div className="flex flex-col gap-4">
            <p className="eyebrow">The long road</p>
            <h2 id="journey-heading" className="heading-serif text-[1.6rem] text-ivory md:text-[2rem]">
              一杯を、誰かに届けるまで
            </h2>
            <p className="max-w-xl text-[0.95rem] leading-loose text-beige">
              知ることから始まり、いつか自分で焙煎した一杯を、マルシェやポップアップで手渡せる日まで。
            </p>
          </div>
          <ol className="relative grid gap-10 lg:grid-cols-5 lg:gap-6">
            <span aria-hidden="true" className="absolute top-2 bottom-2 left-[0.6rem] w-0.5 bg-terracotta lg:top-[0.6rem] lg:right-0 lg:bottom-auto lg:left-0 lg:h-0.5 lg:w-auto" />
            {JOURNEY.map((j, i) => (
              <li key={j.step} className="relative flex gap-6 lg:flex-col lg:gap-5">
                <span
                  aria-hidden="true"
                  className={`relative z-10 mt-0.5 h-[1.2rem] w-[1.2rem] shrink-0 rounded-full border-[3px] lg:mt-0 ${
                    i === JOURNEY.length - 1 ? "border-terracotta bg-terracotta" : "border-terracotta bg-coffee-deep"
                  }`}
                />
                <div className="flex flex-col gap-2">
                  <span className="font-mono text-[0.62rem] tracking-[0.2em] text-beige-deep uppercase">
                    Stop {String(i + 1).padStart(2, "0")} — {j.en}
                  </span>
                  <span className="heading-serif text-xl">{j.step}</span>
                  <span className="text-sm leading-relaxed text-beige">{j.body}</span>
                </div>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      {/* はじめる:切符 */}
      <section className="pt-24 md:pt-32">
        <Container width="narrow">
          <div className="grid overflow-hidden rounded-card border border-coffee/25 bg-paper sm:grid-cols-[minmax(0,1fr)_auto]">
            <div className="flex flex-col gap-6 p-8 md:p-10">
              <p className="eyebrow">Your first ticket</p>
              <h2 className="heading-serif text-2xl text-coffee">今日の一杯から、旅をはじめよう。</h2>
              <p className="text-[0.95rem] leading-loose text-ink-muted">
                学ぶだけなら登録は必要ありません。
                <br />
                記録を残したくなったら、いつでも。
              </p>
              <div className="flex flex-wrap gap-3">
                <ButtonLink href="/learn" size="lg">
                  学びをはじめる
                </ButtonLink>
                <ButtonLink href="/signup" size="lg" variant="secondary">
                  アカウントをつくる
                </ButtonLink>
              </div>
            </div>
            {/* 切符の半券 */}
            <div
              aria-hidden="true"
              className="flex flex-row items-center justify-between gap-4 border-t border-dashed border-coffee/30 bg-cream/60 px-8 py-5 font-mono text-[0.62rem] tracking-[0.2em] text-ink-muted uppercase sm:flex-col sm:justify-center sm:border-t-0 sm:border-l sm:px-7 sm:py-8"
            >
              <span className="flex flex-col gap-1">
                <span>From</span>
                <span className="heading-display text-2xl tracking-normal text-coffee">Origin</span>
              </span>
              <span className="text-terracotta">→</span>
              <span className="flex flex-col gap-1">
                <span>To</span>
                <span className="heading-display text-2xl tracking-normal text-coffee">Your cup</span>
              </span>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
