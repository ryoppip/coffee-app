/**
 * お店を、ほかのサービス(Google・Google マップ・Instagram・X・TikTok・YouTube)で探すためのリンクを作る。
 * どれも各サービスの公開されている検索 URL を開くだけで、API キーは使わない。
 */

export type WebSearchService = {
  id: string;
  label: string;
  /** ボタンの下に出す短い説明 */
  note: string;
  url: string;
};

/** 「＋」で足せる、探しかたのことば */
export const SEARCH_HINTS = [
  "自家焙煎",
  "スペシャルティコーヒー",
  "ロースター",
  "コーヒースタンド",
  "喫茶店",
  "コーヒー豆",
  "浅煎り",
  "深煎り",
  "ハンドドリップ",
  "モーニング",
  "テイクアウト",
  "古民家",
  "駐車場あり",
  "新店",
] as const;

const COFFEE_WORD = /コーヒー|珈琲|カフェ|喫茶|焙煎|ロースター|coffee|cafe|café|roast/i;

/** 県名・市区町村名を、検索やハッシュタグで使われやすい短い形にする(愛知県 → 愛知、名古屋市中区 → 名古屋) */
export function shortAreaName(area: string): string {
  const a = area.trim();
  if (/^.+[都道府県]$/.test(a) && a.length <= 4) return a.replace(/[都道府県]$/, "");
  return a.replace(/^.*郡/, "").replace(/(市|町|村).*$/, "") || a;
}

/** 地域・キーワード・足したことばから、検索することばを作る(コーヒーのことばがなければ「コーヒー」を足す) */
export function buildQuery(area: string, keyword: string, hints: readonly string[]): string {
  const words = [area.trim(), keyword.trim(), ...hints].filter(Boolean);
  if (!words.some((w) => COFFEE_WORD.test(w))) words.push("コーヒー");
  return words.join(" ").replace(/\s+/g, " ").slice(0, 120);
}

/** Instagram のハッシュタグ(空白は使えないため、地域の短い名前 + ことば。例:名古屋カフェ・名古屋自家焙煎) */
export function buildHashtag(area: string, keyword: string, hints: readonly string[]): string {
  const place = area.trim() ? shortAreaName(area) : "";
  const word = hints[0] ?? (keyword.trim() || "カフェ");
  return `${place}${word}`.replace(/[\s#・,、。()()「」]/g, "").slice(0, 40) || "カフェ";
}

const enc = encodeURIComponent;

/** 検索することばとハッシュタグから、各サービスの検索リンクを作る */
export function webSearchServices(query: string, hashtag: string): WebSearchService[] {
  return [
    { id: "google", label: "Google", note: "ウェブ全体から", url: `https://www.google.com/search?q=${enc(query)}` },
    { id: "maps", label: "Google マップ", note: "地図と口コミ", url: `https://www.google.com/maps/search/?api=1&query=${enc(query)}` },
    {
      id: "instagram-tag",
      label: "Instagram",
      note: `#${hashtag}`,
      url: `https://www.instagram.com/explore/tags/${enc(hashtag)}/`,
    },
    {
      id: "instagram-google",
      label: "Instagram の投稿",
      note: "Google で探す(ログイン不要)",
      url: `https://www.google.com/search?q=${enc(`site:instagram.com ${query}`)}`,
    },
    { id: "x", label: "X", note: "新しい投稿", url: `https://x.com/search?q=${enc(query)}&f=live` },
    { id: "tiktok", label: "TikTok", note: "動画", url: `https://www.tiktok.com/search?q=${enc(query)}` },
    { id: "youtube", label: "YouTube", note: "動画", url: `https://www.youtube.com/results?search_query=${enc(query)}` },
  ];
}

/** 1軒のお店を、ほかのサービスで調べるリンク(詳細ページ用) */
export function shopSearchServices(shop: { name: string; city: string; address: string }): WebSearchService[] {
  const nameCity = `${shop.name} ${shop.city}`.trim();
  return [
    { id: "google", label: "Google", note: "公式サイト・記事", url: `https://www.google.com/search?q=${enc(nameCity)}` },
    { id: "maps", label: "Google マップ", note: "営業時間・口コミ", url: `https://www.google.com/maps/search/?api=1&query=${enc(`${shop.name} ${shop.address || shop.city}`)}` },
    {
      id: "instagram-google",
      label: "Instagram",
      note: "Google で探す",
      url: `https://www.google.com/search?q=${enc(`site:instagram.com ${nameCity}`)}`,
    },
    { id: "x", label: "X", note: "新しい投稿", url: `https://x.com/search?q=${enc(shop.name)}&f=live` },
  ];
}
