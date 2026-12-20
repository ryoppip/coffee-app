export function Spinner({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block animate-spin rounded-full border-[1.5px] border-current border-r-transparent ${className}`}
    />
  );
}

/** ページ・セクション読み込み中の表示 */
export function LoadingState({ label = "読み込んでいます" }: { label?: string }) {
  return (
    <div role="status" className="flex flex-col items-center justify-center gap-4 py-24 text-ink-muted">
      <Spinner className="h-6 w-6 text-coffee-soft" />
      <p className="text-sm tracking-[0.14em]">{label}</p>
    </div>
  );
}
