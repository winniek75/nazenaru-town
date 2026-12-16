// 舞台の見た目を決める、画面に触れない部分。
// 絵のあるクエストは3つだけ。ほかは、弱点の色の「こまりごとモンスター」で出す。
const DRAWN = { 't1-q01': 'baron', 't1-q04': 'jari', 't1-q05': 'kara' };
export const enemyKindFor = (quest) => DRAWN[quest?.id] ?? 'blob';

// シャッターの開き方。当てた数に合わせて78%まで。のこりは、とどめで開く。
export function shutterTarget(hits, total) {
  if (!total || total <= 0) return 0;
  return 0.78 * Math.min(1, Math.max(0, hits) / total);
}
