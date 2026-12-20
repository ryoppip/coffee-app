import type { Metadata } from "next";
import { ComingSoon } from "@/components/ui/coming-soon";

export const metadata: Metadata = { title: "学ぶ" };

export default function LearnPage() {
  return (
    <ComingSoon
      eyebrow="Learn"
      title="珈琲を、学ぶ"
      description="基礎知識から焙煎・抽出の理論まで。一杯の向こう側にあることを、少しずつ知っていくための場所です。"
      features={[
        "コーヒー図鑑:基礎知識・豆の種類・品種・産地・精製・焙煎・抽出・器具・成分・歴史・専門用語の11カテゴリ",
        "キーワード検索・タグ・関連記事・お気に入り・学習済みの管理",
        "LEVEL 1(入門)から LEVEL 5(専門)までの学習コースと進捗管理",
      ]}
    />
  );
}
