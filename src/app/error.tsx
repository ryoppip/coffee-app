"use client";

import { useEffect } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest = error instanceof Error && "digest" in error && typeof error.digest === "string" ? error.digest : null;

  return (
    <Container width="narrow" className="flex flex-col items-center gap-8 py-28 text-center">
      <p className="eyebrow">Something went wrong</p>
      <h1 className="heading-serif text-2xl text-coffee">ページを表示できませんでした</h1>
      <p className="text-sm leading-loose text-ink-muted">
        一時的な問題が起きたようです。少し時間をおいて、もう一度お試しください。
        {digest ? (
          <>
            <br />
            <span className="text-xs">エラーID:{digest}</span>
          </>
        ) : null}
      </p>
      <div className="flex flex-wrap justify-center gap-4">
        <Button onClick={retry}>もう一度読み込む</Button>
        <ButtonLink href="/" variant="secondary">
          ホームへ戻る
        </ButtonLink>
      </div>
    </Container>
  );
}
