import Link from "next/link";
import type { Cafe } from "@/lib/cafes/cafes";
import { roastLabel } from "@/lib/cafes/labels";
import { getTasteProfile, recommendCafes } from "@/lib/cafes/recommend";
import { CafeCard } from "./cafe-card";

type Props = { cafes: readonly Cafe[]; favoriteIds: ReadonlySet<string> | null };

/**
 * テイスティング記録から好みの焙煎度・産地を読み取り、合いそうなお店を出す。
 * cookies() を読むため <Suspense> の内側に置くこと。
 */
export async function RecommendedCafes({ cafes, favoriteIds }: Props) {
  const profile = await getTasteProfile();

  if (!profile) {
    return (
      <Frame>
        <p className="text-sm leading-relaxed text-ink-muted">
          ログインしてテイスティングを記録すると、おいしかった一杯の焙煎度や産地から、好みに合いそうなお店をおすすめします。
        </p>
        <div>
          <Link href="/login?next=/cafes" className="text-sm text-coffee underline underline-offset-4">
            ログインする
          </Link>
        </div>
      </Frame>
    );
  }

  const recommendations = recommendCafes(cafes, profile);
  const likes = [
    ...profile.roasts.slice(0, 2).map((r) => roastLabel(r.value)),
    ...profile.origins.slice(0, 3).map((o) => o.name),
  ];

  if (recommendations.length === 0) {
    return (
      <Frame>
        <p className="text-sm leading-relaxed text-ink-muted">
          {profile.noteCount === 0
            ? "まだテイスティングの記録がありません。"
            : likes.length === 0
              ? "記録に焙煎度や産地、総合評価が入っていると、好みを読み取れます。"
              : `記録からは「${likes.join("・")}」がお好みのようですが、それを扱っていると確かめられたお店はまだありません。`}
          焙煎度・産地・総合評価を入れて記録すると、おすすめが出るようになります。
        </p>
        <div>
          <Link href="/mypage/tasting/new" className="text-sm text-coffee underline underline-offset-4">
            テイスティングを記録する
          </Link>
        </div>
      </Frame>
    );
  }

  return (
    <Frame>
      <p className="text-sm leading-relaxed text-ink-muted">
        あなたのテイスティング記録 {profile.noteCount}件から、評価の高かった「{likes.join("・")}」をもとに選びました。
        すでに記録に結びつけたお店は除いています。
      </p>
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {recommendations.map(({ cafe, reasons }) => (
          <li key={cafe.id} className="flex flex-col gap-2">
            <CafeCard cafe={cafe} favorite={favoriteIds?.has(cafe.id) ?? false} signedIn />
            <ul className="flex flex-col gap-1 px-1 text-xs leading-relaxed text-terracotta" aria-label="おすすめの理由">
              {reasons.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
      <p className="text-xs leading-relaxed text-ink-muted">
        お店の焙煎度や産地は、公式サイトなどに書かれていたものです。豆の産地は季節で入れ替わるため、お出かけの前にお店の情報をご確認ください。
      </p>
    </Frame>
  );
}

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <section aria-labelledby="recommended-cafes" className="flex flex-col gap-5 rounded-card border border-line bg-cream/50 p-6 md:p-8">
      <h2 id="recommended-cafes" className="heading-serif text-xl text-coffee">
        あなたに合いそうなお店
      </h2>
      {children}
    </section>
  );
}
