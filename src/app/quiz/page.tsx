import type { Metadata } from "next";
import { ComingSoon } from "@/components/ui/coming-soon";

export const metadata: Metadata = { title: "クイズ" };

export default function QuizPage() {
  return (
    <ComingSoon
      eyebrow="Quiz"
      title="学びを、確かめる"
      description="覚えたことを問いに変えて、もう一度。正解の理由まで分かる解説で、知識を自分のものにしていきます。"
      features={[
        "4択問題と○×問題(初級・中級・上級)",
        "カテゴリ別・難易度別・ランダムでの出題",
        "解説つきの正誤表示、正答率と回答履歴、苦手カテゴリの分析",
      ]}
    />
  );
}
