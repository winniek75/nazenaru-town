// 「ならう」の判定。画面に触れない。
// クエスト1を初めて始めるときだけ、「%」のならう画面と れんしゅう戦を出す。
// 見たか・とばしたかは、出来事の記録に残す（learn_done / learn_skip）。クエストの進行の記録とは別。
export function needsLearn(log, questId, learn) {
  if (!learn?.[questId]) return false;
  if (log.some((e) => e.type === 'learn_done' || e.type === 'learn_skip') && log.some((e) => (e.type === 'learn_done' || e.type === 'learn_skip') && e.questId === questId)) return false;
  // すでにそのクエストを始めている・クリアした子には出さない
  if (log.some((e) => e.questId === questId)) return false;
  return true;
}

// れんしゅう問題の答え合わせ用の spec（engine/quest.js の isCorrect と同じ形）
export const warmSpec = (q) => ({ n: q.n });

// 10×10のますで、k 個ぬったときのパーセント
export const percentOf = (painted, cells = 100) => Math.round((painted / cells) * 100);
