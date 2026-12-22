import type { QuizDifficulty } from "@/types/database";

/** クイズの難易度(表示順) */
export const DIFFICULTIES: readonly { value: QuizDifficulty; label: string; description: string }[] = [
  { value: "beginner", label: "初級", description: "言葉と基本の仕組み" },
  { value: "intermediate", label: "中級", description: "理由まで説明できる" },
  { value: "advanced", label: "上級", description: "数字や由来まで正確に" },
];

export function isDifficulty(value: unknown): value is QuizDifficulty {
  return DIFFICULTIES.some((d) => d.value === value);
}

export function difficultyLabel(value: QuizDifficulty | null | undefined): string | null {
  return DIFFICULTIES.find((d) => d.value === value)?.label ?? null;
}

/** 1回に出題する問題数の選択肢 */
export const QUESTION_COUNTS = [5, 10, 20] as const;
export type QuestionCount = (typeof QUESTION_COUNTS)[number];
export const DEFAULT_QUESTION_COUNT: QuestionCount = 10;

export function toQuestionCount(value: unknown): QuestionCount {
  const n = Number(value);
  return QUESTION_COUNTS.find((c) => c === n) ?? DEFAULT_QUESTION_COUNT;
}

/** 正答率(0〜100 の整数)。回答がなければ null */
export function percent(correct: number, total: number): number | null {
  return total > 0 ? Math.round((correct / total) * 100) : null;
}
