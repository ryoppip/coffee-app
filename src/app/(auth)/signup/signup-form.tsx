"use client";

import Link from "next/link";
import { useActionState } from "react";
import { TextField } from "@/components/ui/form-field";
import { Notice } from "@/components/ui/notice";
import { SubmitButton } from "@/components/ui/submit-button";
import { type SignupState, signup } from "../actions";

export function SignupForm() {
  const [state, formAction] = useActionState<SignupState, FormData>(signup, {});

  if (state.sentTo) {
    return (
      <div className="flex flex-col gap-6">
        <Notice tone="success" title="確認メールをお送りしました">
          <span className="break-all">{state.sentTo}</span> 宛てに確認メールを送信しました。
          メール内のリンクを開くと登録が完了します。
        </Notice>
        <p className="text-sm leading-loose text-ink-muted">
          メールが届かない場合は、迷惑メールフォルダもご確認ください。確認が済んだら{" "}
          <Link href="/login" className="text-coffee underline underline-offset-4">
            ログイン
          </Link>
          へお進みください。
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} noValidate className="flex flex-col gap-6">
      {state.error ? <Notice tone="error">{state.error}</Notice> : null}
      <TextField
        label="お名前(ニックネーム)"
        name="displayName"
        autoComplete="nickname"
        maxLength={40}
        required
        defaultValue={state.values?.displayName}
        error={state.fieldErrors?.displayName}
        hint="マイページに表示されます。あとから変更できます。"
      />
      <TextField
        label="メールアドレス"
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        required
        defaultValue={state.values?.email}
        error={state.fieldErrors?.email}
      />
      <TextField
        label="パスワード"
        name="password"
        type="password"
        autoComplete="new-password"
        minLength={8}
        required
        error={state.fieldErrors?.password}
        hint="8文字以上で設定してください。"
      />
      <TextField
        label="パスワード(確認)"
        name="passwordConfirm"
        type="password"
        autoComplete="new-password"
        required
        error={state.fieldErrors?.passwordConfirm}
      />
      <SubmitButton pendingLabel="登録しています" className="mt-2 w-full">
        登録する
      </SubmitButton>
    </form>
  );
}
