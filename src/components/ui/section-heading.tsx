import type { ReactNode } from "react";

type SectionHeadingProps = {
  /** 英字の小見出し */
  eyebrow: string;
  title: ReactNode;
  description?: ReactNode;
  align?: "left" | "center";
  as?: "h1" | "h2";
};

export function SectionHeading({ eyebrow, title, description, align = "left", as: Tag = "h2" }: SectionHeadingProps) {
  const alignClass = align === "center" ? "items-center text-center" : "items-start text-left";
  return (
    <div className={`flex flex-col gap-4 ${alignClass}`}>
      <p className="eyebrow">{eyebrow}</p>
      <Tag className="heading-serif text-[1.6rem] leading-snug text-coffee md:text-[2rem]">{title}</Tag>
      {description ? (
        <p className="max-w-xl text-[0.95rem] leading-loose text-ink-muted">{description}</p>
      ) : null}
    </div>
  );
}
