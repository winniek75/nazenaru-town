// クリアのごほうび。コインと6色パワー。負けや休みで減ることはない。くじ引きもない。
export const POWER_NAMES = ['国語', '社会', '算数', '理科', '金融', '英語'];

export function rewardFor(quest, clear, firstTime) {
  if (!firstTime) return { coins: 20, parts: [{ label: 'もう一度クリア', coins: 20 }], powers: {} };
  const parts = [{ label: 'クリア', coins: quest.field === 'ボス戦' ? 200 : 100 }];
  if (clear.maxCombo >= 2) parts.push({ label: `${clear.maxCombo}コンボ`, coins: clear.maxCombo * 10 });
  if (clear.hintsUsed === 0 && clear.misses === 0 && (clear.revealed ?? 0) === 0) parts.push({ label: 'ノーヒント・ノーミス', coins: 50 });
  return { coins: parts.reduce((a, p) => a + p.coins, 0), parts, powers: Object.fromEntries(quest.weakness.map((w) => [w, 10])) };
}

const rewards = (log) => log.filter((e) => e.type === 'reward');
export const wallet = (log) => rewards(log).reduce((a, e) => a + (e.data.coins ?? 0), 0);
export function powers(log) {
  const out = Object.fromEntries(POWER_NAMES.map((n) => [n, 0]));
  for (const e of rewards(log)) for (const [k, v] of Object.entries(e.data.powers ?? {})) if (k in out) out[k] += v;
  return out;
}
