"use client";

import { useFormStatus } from "react-dom";
import { buttonClass } from "./button";

/** 送信前に確認ダイアログを出すボタン(削除などの取り消せない操作用) */
export function ConfirmSubmitButton({ children, message, className = "" }: { children: React.ReactNode; message: string; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
      className={buttonClass("ghost", "md", className)}
    >
      {pending ? "処理しています…" : children}
    </button>
  );
}
