import type { Blockquote, Paragraph, Root, RootContent } from "mdast";

/**
 * 引用ブロックの先頭に [!FACT] などの印があれば、注記ブロック(aside)に変換する remark プラグイン。
 *
 *   > [!FACT]
 *   > コーヒーノキはアカネ科の植物です。
 */
export const CALLOUT_TYPES = ["fact", "trend", "taste", "tip"] as const;
export type CalloutType = (typeof CALLOUT_TYPES)[number];

const MARKER = /^\[!(FACT|TREND|TASTE|TIP)\]\s*/i;

function isCalloutType(value: string): value is CalloutType {
  return (CALLOUT_TYPES as readonly string[]).includes(value);
}

function transform(node: Blockquote): void {
  const first = node.children[0];
  if (!first || first.type !== "paragraph") return;
  const text = (first as Paragraph).children[0];
  if (!text || text.type !== "text") return;
  const match = MARKER.exec(text.value);
  if (!match) return;
  const type = match[1].toLowerCase();
  if (!isCalloutType(type)) return;

  text.value = text.value.slice(match[0].length).replace(/^\n/, "");
  if (text.value === "") (first as Paragraph).children.shift();
  if ((first as Paragraph).children.length === 0) node.children.shift();

  node.data = {
    ...node.data,
    hName: "aside",
    hProperties: { dataCallout: type }, // hast のプロパティ名(HTML では data-callout になる)
  };
}

function walk(nodes: RootContent[]): void {
  for (const node of nodes) {
    if (node.type === "blockquote") transform(node);
    if ("children" in node && Array.isArray(node.children)) walk(node.children as RootContent[]);
  }
}

export function remarkCallouts() {
  return (tree: Root) => {
    walk(tree.children);
  };
}
