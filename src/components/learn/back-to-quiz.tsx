"use client";

import { useRouter } from "next/navigation";

/** クイズの解説から図鑑の記事へ移るとき、戻り先を覚えておくキー(タブごとの sessionStorage) */
const RETURN_KEY = "coffee-roads:quiz-return";

/** クイズ側のリンクの onClick で呼ぶ。今のクイズの URL を戻り先として覚える */
export function rememberQuizReturn() {
  try {
    sessionStorage.setItem(RETURN_KEY, window.location.pathname + window.location.search);
  } catch {
    // 保存できない環境では、戻るときにクイズのトップへ移る
  }
}

/**
 * クイズの解説から図鑑の記事に来たときの「クイズに戻る」ボタン。
 * クイズから来たときはブラウザの「戻る」と同じ動きにして、答えていた問題と解説をそのまま表示する
 * (Cache Components では、直前のページの状態が保たれる)。
 * 記事を直接開いたときなど、クイズから来ていない場合はクイズのトップへ移る。
 */
export function BackToQuiz({ className = "" }: { className?: string }) {
  const router = useRouter();

  const goBack = () => {
    let from: string | null = null;
    try {
      from = sessionStorage.getItem(RETURN_KEY);
      sessionStorage.removeItem(RETURN_KEY);
    } catch {
      from = null;
    }
    if (from && window.history.length > 1) {
      router.back();
    } else {
      router.push("/quiz");
    }
  };

  return (
    <button
      type="button"
      onClick={goBack}
      className={`inline-flex items-center gap-2 rounded-full border border-terracotta/60 bg-paper px-4 py-2 text-sm text-coffee transition-colors hover:bg-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta ${className}`}
    >
      <span aria-hidden="true">←</span>
      クイズに戻る
    </button>
  );
}
