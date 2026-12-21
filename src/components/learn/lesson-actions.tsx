"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { recordLessonView, setLessonCompleted } from "@/app/learn/actions";
import { buttonClass } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

/** レッスンを開いたことを記録する(表示には何も描画しない) */
export function LessonViewRecorder({ lessonId }: { lessonId: string }) {
  useEffect(() => {
    void recordLessonView(lessonId);
  }, [lessonId]);
  return null;
}

type CompleteButtonProps = {
  lessonId: string;
  completed: boolean;
  signedIn: boolean;
  loginHref: string;
};

/** レッスン完了ボタン */
export function LessonCompleteButton({ lessonId, completed, signedIn, loginHref }: CompleteButtonProps) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (!signedIn) {
    return (
      <div className="flex flex-col items-center gap-3 text-center">
        <Link href={loginHref} className={buttonClass("secondary", "lg")}>
          ログインして進捗を記録する
        </Link>
        <p className="text-xs text-ink-muted">レッスンはログインしなくても読めます。</p>
      </div>
    );
  }

  const toggle = () => {
    setError(null);
    startTransition(async () => {
      const result = await setLessonCompleted(lessonId, !completed);
      if (!result.ok) setError(result.error);
    });
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <button
        type="button"
        onClick={toggle}
        disabled={pending}
        className={completed ? buttonClass("secondary", "lg") : buttonClass("primary", "lg")}
      >
        {pending ? <Spinner /> : null}
        {completed ? "✓ 完了しました(取り消す)" : "このレッスンを完了する"}
      </button>
      {error ? (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
