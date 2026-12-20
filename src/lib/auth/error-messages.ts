/** Supabase Auth のエラーを利用者向けの日本語に置き換える */
const MESSAGES: Record<string, string> = {
  invalid_credentials: "メールアドレスまたはパスワードが正しくありません。",
  email_not_confirmed: "メールアドレスの確認がまだ完了していません。届いたメールのリンクを開いてください。",
  user_already_exists: "このメールアドレスはすでに登録されています。ログインしてください。",
  email_exists: "このメールアドレスはすでに登録されています。ログインしてください。",
  weak_password: "パスワードが簡単すぎます。英数字を組み合わせた、より長いパスワードにしてください。",
  over_email_send_rate_limit: "メールの送信回数が上限に達しました。しばらく時間をおいてからお試しください。",
  over_request_rate_limit: "短時間に操作が集中しました。しばらく時間をおいてからお試しください。",
  signup_disabled: "現在、新規登録を受け付けていません。",
  email_address_invalid: "このメールアドレスは利用できません。別のアドレスをお試しください。",
};

export function authErrorMessage(code: string | undefined, fallback: string): string {
  return (code && MESSAGES[code]) || fallback;
}
