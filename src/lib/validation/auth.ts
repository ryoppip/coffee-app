import { z } from "zod";

const email = z
  .string({ error: "メールアドレスを入力してください" })
  .trim()
  .min(1, "メールアドレスを入力してください")
  .max(254, "メールアドレスが長すぎます")
  .pipe(z.email("メールアドレスの形式が正しくありません"));

const password = z
  .string({ error: "パスワードを入力してください" })
  .min(8, "パスワードは8文字以上で入力してください")
  .max(72, "パスワードは72文字以内で入力してください");

export const loginSchema = z.object({
  email,
  password: z.string({ error: "パスワードを入力してください" }).min(1, "パスワードを入力してください"),
});

export const signupSchema = z
  .object({
    displayName: z
      .string({ error: "お名前を入力してください" })
      .trim()
      .min(1, "お名前(ニックネーム)を入力してください")
      .max(40, "お名前は40文字以内で入力してください"),
    email,
    password,
    passwordConfirm: z.string({ error: "確認用のパスワードを入力してください" }),
  })
  .refine((v) => v.password === v.passwordConfirm, {
    path: ["passwordConfirm"],
    message: "パスワードが一致しません",
  });

export const profileSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, "お名前(ニックネーム)を入力してください")
    .max(40, "お名前は40文字以内で入力してください"),
  bio: z.string().trim().max(400, "自己紹介は400文字以内で入力してください"),
});

/** フォームの項目ごとのエラー(最初の1件) */
export type FieldErrors<T extends string> = Partial<Record<T, string>>;

export function toFieldErrors<T extends string>(error: z.ZodError): FieldErrors<T> {
  const result: Partial<Record<string, string>> = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key === "string" && result[key] === undefined) result[key] = issue.message;
  }
  return result as FieldErrors<T>;
}
