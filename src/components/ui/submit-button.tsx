"use client";

import { useFormStatus } from "react-dom";
import { buttonClass } from "./button";
import { Spinner } from "./spinner";

type SubmitButtonProps = {
  children: React.ReactNode;
  pendingLabel: string;
  variant?: "primary" | "secondary";
  size?: "md" | "lg";
  className?: string;
};

/** フォーム送信中は無効化し、送信中の文言とスピナーを表示する */
export function SubmitButton({ children, pendingLabel, variant = "primary", size = "lg", className = "" }: SubmitButtonProps) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} aria-disabled={pending} className={buttonClass(variant, size, className)}>
      {pending ? (
        <>
          <Spinner />
          <span>{pendingLabel}</span>
        </>
      ) : (
        children
      )}
    </button>
  );
}
