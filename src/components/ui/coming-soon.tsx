import type { ReactNode } from "react";
import { ButtonLink } from "./button";
import { Container } from "./container";
import { SectionHeading } from "./section-heading";

type ComingSoonProps = {
  eyebrow: string;
  title: string;
  description: ReactNode;
  /** 公開予定の内容 */
  features: readonly string[];
};

/** 公開準備中の機能ページ。何が・いつ使えるようになるかを正直に伝える。 */
export function ComingSoon({ eyebrow, title, description, features }: ComingSoonProps) {
  return (
    <Container width="narrow" className="py-16 md:py-24">
      <div className="flex flex-col gap-10">
        <SectionHeading as="h1" eyebrow={eyebrow} title={title} description={description} />
        <div className="rounded-card border border-line bg-paper p-6 md:p-8">
          <p className="mb-4 flex items-center gap-3 text-sm tracking-[0.12em] text-olive">
            <span aria-hidden="true" className="h-px w-6 bg-olive" />
            ただいま準備中です
          </p>
          <p className="mb-5 text-sm leading-loose text-ink-muted">公開に向けて、次の内容を準備しています。</p>
          <ul className="flex flex-col gap-2.5 text-[0.95rem]">
            {features.map((f) => (
              <li key={f} className="flex gap-3">
                <span aria-hidden="true" className="mt-[0.8em] h-1 w-1 shrink-0 rounded-full bg-beige-deep" />
                <span>{f}</span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <ButtonLink href="/" variant="secondary">
            ホームへ戻る
          </ButtonLink>
        </div>
      </div>
    </Container>
  );
}
