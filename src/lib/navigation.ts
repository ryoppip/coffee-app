export type NavItem = {
  href: string;
  label: string;
  /** 英字の小見出し(ナビゲーションの装飾用) */
  en: string;
  icon: "home" | "learn" | "quiz" | "cafe" | "mypage";
};

/** 主要ナビゲーション(PC ヘッダー・スマートフォン下部ナビ共通) */
export const MAIN_NAV: readonly NavItem[] = [
  { href: "/", label: "ホーム", en: "Home", icon: "home" },
  { href: "/learn", label: "学ぶ", en: "Learn", icon: "learn" },
  { href: "/quiz", label: "クイズ", en: "Quiz", icon: "quiz" },
  { href: "/cafes", label: "カフェ", en: "Cafés", icon: "cafe" },
  { href: "/mypage", label: "マイページ", en: "My page", icon: "mypage" },
] as const;

export function isActivePath(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** ログイン後の遷移先として安全な、サイト内の相対パスだけを許可する */
export function safeNextPath(value: unknown, fallback = "/mypage"): string {
  if (typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  return value;
}
