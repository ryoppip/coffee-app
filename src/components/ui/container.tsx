import type { ReactNode } from "react";

const WIDTH = {
  narrow: "max-w-2xl",
  default: "max-w-6xl",
} as const;

export function Container({
  children,
  width = "default",
  className = "",
}: {
  children: ReactNode;
  width?: keyof typeof WIDTH;
  className?: string;
}) {
  return <div className={`mx-auto w-full px-5 md:px-8 ${WIDTH[width]} ${className}`}>{children}</div>;
}
