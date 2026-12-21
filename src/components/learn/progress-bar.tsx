export function ProgressBar({ percent, label }: { percent: number; label: string }) {
  const value = Math.max(0, Math.min(100, Math.round(percent)));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
      className="h-1 w-full overflow-hidden rounded-full bg-beige/70"
    >
      <div className="h-full rounded-full bg-olive transition-[width] duration-700 ease-calm" style={{ width: `${value}%` }} />
    </div>
  );
}
