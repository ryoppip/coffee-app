import "server-only";

/**
 * 記録フォームの React key。
 *
 * Cache Components が有効だと、離れたページは Activity で隠れたまま残り、
 * フォームの入力やアクションの結果も保たれる。そのため「保存 → 新しく記録」で前回の入力が残ったり、
 * 「同じ豆でもう一度焙煎」の引き継ぎ値が反映されなかったりする。
 * サーバーで描画するたびに新しい key を渡し、新しく開いたときは必ず白紙(または最新の値)から始める。
 * ブラウザの戻る・進むではサーバーで描画し直さないため、書きかけの入力はそのまま残る。
 */
export function freshFormKey(): string {
  return crypto.randomUUID();
}
