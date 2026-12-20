import type { Metadata } from "next";
import { ComingSoon } from "@/components/ui/coming-soon";

export const metadata: Metadata = { title: "カフェ" };

export default function CafesPage() {
  return (
    <ComingSoon
      eyebrow="Cafés & Roasters"
      title="一杯に、会いにいく"
      description="愛知・岐阜・三重・静岡のスペシャルティコーヒー専門店や自家焙煎店、ロースターを探せるようにします。"
      features={[
        "エリア・店名での検索と地図表示",
        "住所・営業時間・特徴・公式サイト、経路の確認",
        "お気に入りの保存(掲載情報は取得元と確認日を明記します)",
      ]}
    />
  );
}
