import type { Level } from "@/types/database";

export const LEVELS: readonly { value: Level; label: string; en: string; description: string }[] = [
  { value: 1, label: "入門", en: "LEVEL 1", description: "はじめて珈琲を学ぶ方へ" },
  { value: 2, label: "基礎", en: "LEVEL 2", description: "仕組みを理解したい方へ" },
  { value: 3, label: "中級", en: "LEVEL 3", description: "理論から味を考えたい方へ" },
  { value: 4, label: "上級", en: "LEVEL 4", description: "自分で再現・調整したい方へ" },
  { value: 5, label: "専門", en: "LEVEL 5", description: "品質を見極め、届けたい方へ" },
] as const;

export function levelLabel(level: number): string {
  const found = LEVELS.find((l) => l.value === level);
  return found ? `${found.en} ${found.label}` : `LEVEL ${level}`;
}

export function isLevel(value: number): value is Level {
  return Number.isInteger(value) && value >= 1 && value <= 5;
}
