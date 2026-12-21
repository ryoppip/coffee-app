import type { ReactNode } from "react";

/** データがないときの案内 */
export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-card border border-dashed border-line px-6 py-14 text-center">
      <p className="heading-serif text-lg text-coffee">{title}</p>
      {children ? <div className="max-w-md text-sm leading-loose text-ink-muted">{children}</div> : null}
      {action ? <div className="pt-2">{action}</div> : null}
    </div>
  );
}
