import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";

export default function NotFound() {
  return (
    <Container width="narrow" className="flex flex-col items-center gap-8 py-28 text-center">
      <p className="eyebrow">404 — Not found</p>
      <h1 className="heading-serif text-2xl text-coffee">お探しのページが見つかりませんでした</h1>
      <p className="text-sm leading-loose text-ink-muted">
        ページが移動したか、URL が変わった可能性があります。
        <br />
        ひと息ついて、ホームから探してみてください。
      </p>
      <ButtonLink href="/" variant="secondary">
        ホームへ戻る
      </ButtonLink>
    </Container>
  );
}
