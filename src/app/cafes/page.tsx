import type { Metadata } from "next";
import { Suspense } from "react";
import { GoogleResults, readGoogleParams } from "@/components/cafes/google-results";
import { RecommendedCafes } from "@/components/cafes/recommended-cafes";
import { WebSearchPanel } from "@/components/cafes/web-search-panel";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { LoadingState } from "@/components/ui/spinner";
import { getCurrentUser } from "@/lib/auth/dal";
import { getFavoriteCafeIds, getPublishedCafes } from "@/lib/cafes/cafes";
import { isGooglePlacesConfigured } from "@/lib/cafes/google-places";

export const metadata: Metadata = {
  title: "カフェ・ロースター",
  description: "愛知・岐阜・三重・静岡のスペシャルティコーヒー専門店、自家焙煎店、コーヒースタンド、ロースターを探す。",
};

export default function CafesPage({ searchParams }: PageProps<"/cafes">) {
  return (
    <Container className="flex flex-col gap-10 py-14 md:py-20">
      <SectionHeading
        as="h1"
        eyebrow="カフェ・ロースター"
        title="一杯に、会いにいく"
        description="地域と気になることばを選んで、Google や Instagram などでお店を探せます。テイスティングを記録すると、好みに合いそうなお店もおすすめします。"
      />
      <Suspense fallback={<LoadingState label="お店を探しています" />}>
        <Results searchParams={searchParams} />
      </Suspense>
      <SourcePolicy />
    </Container>
  );
}

function first(value: string | string[] | undefined): string | undefined {
  const v = Array.isArray(value) ? value[0] : value;
  const trimmed = v?.trim();
  return trimmed ? trimmed.slice(0, 60) : undefined;
}

async function Results({ searchParams }: Pick<PageProps<"/cafes">, "searchParams">) {
  const params = await searchParams;
  const [all, user, favoriteIds] = await Promise.all([getPublishedCafes(), getCurrentUser(), getFavoriteCafeIds()]);

  // お店のページの「県」などから来たときは、その地域を最初に入れておく
  const area = first(params.city) ?? first(params.prefecture) ?? "";
  const keyword = first(params.q) ?? "";
  // Google の続きのページの目印(gp)は長いため、ほかの条件のように60文字で切らない
  const google = readGoogleParams((key) => {
    const v = params[key];
    return key === "gp" ? (Array.isArray(v) ? v[0] : v) : first(v);
  });

  return (
    <div className="flex flex-col gap-12">
      <WebSearchPanel key={`${area}|${keyword}`} defaultArea={area} defaultKeyword={keyword} googleReady={isGooglePlacesConfigured()} />
      {google ? (
        <GoogleResults params={google} cafes={all} signedIn={Boolean(user)} />
      ) : (
        <RecommendedCafes cafes={all} favoriteIds={favoriteIds} />
      )}
    </div>
  );
}

function SourcePolicy() {
  return (
    <aside aria-labelledby="source-policy" className="flex max-w-3xl flex-col gap-3 rounded-card border border-line bg-cream/60 p-6 text-sm leading-loose text-ink-muted">
      <h2 id="source-policy" className="heading-serif text-base text-coffee">
        掲載情報について
      </h2>
      <p>
        「ウェブと SNS で探す」は、Google・Instagram などの検索ページを開くだけの機能です。開いた先の情報は、COFFEE ROADS では確かめていません。
      </p>
      <p>
        おすすめするお店は、各店の公式サイト、市や観光協会のページ、または公式 SNS で、店名と住所を確かめたものです。
        焙煎度・豆の産地・淹れ方・サービスは、お店の公式サイトなどに書かれていたもので、豆の産地は季節で入れ替わります。
      </p>
      <p>
        営業時間や定休日は変わることがあるため掲載していません。お出かけの前に、公式サイトや公式 SNS で最新の情報をご確認ください。
      </p>
    </aside>
  );
}
