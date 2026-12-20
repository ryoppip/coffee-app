import type { ReactNode } from "react";

type Tone = "info" | "success" | "error";

const TONES: Record<Tone, string> = {
  info: "border-beige-deep/60 bg-cream text-ink",
  success: "border-olive/40 bg-olive-soft text-ink",
  error: "border-danger/40 bg-danger-soft text-danger",
};

/** 案内・成功・エラーのメッセージ。エラーはスクリーンリーダーに即時通知する。 */
export function Notice({ tone = "info", title, children }: { tone?: Tone; title?: string; children: ReactNode }) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`rounded-card border px-5 py-4 text-sm leading-relaxed ${TONES[tone]}`}
    >
      {title ? <p className="mb-1 font-medium">{title}</p> : null}
      <div>{children}</div>
    </div>
  );
}
