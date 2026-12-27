"use client";

import { useEffect } from "react";
import "./globals.css";

/**
 * ルートレイアウト自体で起きたエラーの画面。
 * レイアウト(ヘッダー・フォント)の代わりに表示されるため、html と body をここで用意する。
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest = error instanceof Error && "digest" in error && typeof error.digest === "string" ? error.digest : null;

  return (
    <html lang="ja">
      <body className="bg-ivory text-ink">
        <title>エラー|COFFEE ROADS</title>
        <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center gap-8 px-6 text-center">
          <p className="text-sm tracking-[0.2em] text-terracotta">COFFEE ROADS</p>
          <h1 className="text-2xl text-coffee">ページを表示できませんでした</h1>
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
            <button type="button" onClick={retry} className="rounded-md bg-coffee px-6 py-3 text-sm tracking-[0.12em] text-ivory">
              もう一度読み込む
            </button>
            {/* レイアウトが壊れている可能性があるため、通常の a で全体を読み込み直す */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/" className="rounded-md border border-coffee px-6 py-3 text-sm tracking-[0.12em] text-coffee">
              ホームへ戻る
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
