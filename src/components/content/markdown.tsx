import Link from "next/link";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { type CalloutType, remarkCallouts } from "./remark-callouts";

const CALLOUTS: Record<CalloutType, { label: string; className: string }> = {
  fact: { label: "事実", className: "border-coffee/40 bg-paper" },
  trend: { label: "一般的な傾向", className: "border-olive/50 bg-olive-soft/60" },
  taste: { label: "感じ方には個人差があります", className: "border-beige-deep bg-cream" },
  tip: { label: "やってみよう", className: "border-olive/50 bg-paper" },
};

function isCalloutType(value: unknown): value is CalloutType {
  return typeof value === "string" && value in CALLOUTS;
}

const components: Components = {
  h2: ({ children }) => <h2 className="heading-serif mt-14 mb-5 text-xl text-coffee md:text-[1.35rem]">{children}</h2>,
  h3: ({ children }) => <h3 className="heading-serif mt-10 mb-3 text-lg text-coffee">{children}</h3>,
  p: ({ children }) => <p className="my-5 leading-[2.1]">{children}</p>,
  ul: ({ children }) => <ul className="my-5 flex list-disc flex-col gap-2 pl-6 marker:text-beige-deep">{children}</ul>,
  ol: ({ children }) => <ol className="my-5 flex list-decimal flex-col gap-2 pl-6 marker:text-coffee-soft">{children}</ol>,
  li: ({ children }) => <li className="leading-[1.95] pl-1">{children}</li>,
  strong: ({ children }) => <strong className="font-medium text-coffee">{children}</strong>,
  hr: () => <hr className="my-12 border-line" />,
  a: ({ href, children }) => {
    if (href?.startsWith("/")) {
      return (
        <Link href={href} className="text-coffee underline decoration-beige-deep underline-offset-4 hover:decoration-coffee">
          {children}
        </Link>
      );
    }
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="text-coffee underline decoration-beige-deep underline-offset-4 hover:decoration-coffee"
      >
        {children}
      </a>
    );
  },
  blockquote: ({ children }) => (
    <blockquote className="my-6 border-l-2 border-beige-deep pl-5 text-ink-muted">{children}</blockquote>
  ),
  aside: ({ node, children }) => {
    const type = node?.properties?.dataCallout;
    const callout = isCalloutType(type) ? CALLOUTS[type] : CALLOUTS.trend;
    return (
      <aside className={`my-7 rounded-card border-l-2 px-5 py-4 text-[0.95rem] ${callout.className}`}>
        <p className="mb-1 text-xs tracking-[0.16em] text-ink-muted">{callout.label}</p>
        <div className="[&>p]:my-2">{children}</div>
      </aside>
    );
  },
  table: ({ children }) => (
    <div className="my-7 overflow-x-auto rounded-card border border-line">
      <table className="w-full border-collapse text-left text-sm">{children}</table>
    </div>
  ),
  thead: ({ children }) => <thead className="bg-cream text-coffee">{children}</thead>,
  th: ({ children }) => <th className="border-b border-line min-w-[5.5em] px-3 py-3 font-medium whitespace-nowrap sm:px-4">{children}</th>,
  td: ({ children }) => <td className="min-w-[5.5em] border-b border-line/70 px-3 py-3 align-top leading-relaxed sm:px-4">{children}</td>,
  img: ({ src, alt }) =>
    typeof src === "string" ? (
      <span className="my-8 block">
        {/* 記事内の画像は寸法が不定のため img を使う(遅延読み込み) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt ?? ""} loading="lazy" className="w-full rounded-card" />
        {alt ? <span className="mt-2 block text-center text-xs text-ink-muted">{alt}</span> : null}
      </span>
    ) : null,
};

/** 記事・レッスン本文の Markdown 表示(表・注記ブロック対応) */
export function Markdown({ children }: { children: string }) {
  return (
    <div className="text-[0.98rem] text-ink [&>*:first-child]:mt-0">
      <ReactMarkdown remarkPlugins={[remarkGfm, remarkCallouts]} components={components}>
        {children}
      </ReactMarkdown>
    </div>
  );
}
