"use client";

import { useActionState } from "react";
import { TextAreaField, TextField } from "@/components/ui/form-field";
import { Notice } from "@/components/ui/notice";
import { SubmitButton } from "@/components/ui/submit-button";
import { type ProfileState, updateProfile } from "./actions";

export function ProfileForm({ displayName, bio }: { displayName: string; bio: string }) {
  const [state, formAction] = useActionState<ProfileState, FormData>(updateProfile, {});

  return (
    <form action={formAction} noValidate className="flex flex-col gap-6">
      {state.error ? <Notice tone="error">{state.error}</Notice> : null}
      {state.ok ? <Notice tone="success">プロフィールを保存しました。</Notice> : null}
      <TextField
        label="お名前(ニックネーム)"
        name="displayName"
        maxLength={40}
        required
        defaultValue={state.values?.displayName ?? displayName}
        error={state.fieldErrors?.displayName}
      />
      <TextAreaField
        label="自己紹介"
        name="bio"
        maxLength={400}
        defaultValue={state.values?.bio ?? bio}
        error={state.fieldErrors?.bio}
        hint="好きな産地や、よく使う器具など。400文字まで。"
      />
      <div>
        <SubmitButton pendingLabel="保存しています" variant="secondary">
          保存する
        </SubmitButton>
      </div>
    </form>
  );
}
