import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { rewardFor, wallet, powers, POWER_NAMES } from './rewards.js';

const quests = JSON.parse(readFileSync(new URL('../../content/theme1/quests.json', import.meta.url), 'utf8'));
const clean = { hintsUsed: 0, misses: 0, retries: 0, revealed: 0, maxCombo: 3 };

test('初めてのクリアで、コインと弱点の色のパワーがもらえる', () => {
  const r = rewardFor(quests[0], clean, true);
  assert.equal(r.coins, r.parts.reduce((a, p) => a + p.coins, 0));
  assert.deepEqual(r.parts.map((p) => p.label), ['クリア', '3コンボ', 'ノーヒント・ノーミス']);
  assert.deepEqual(r.powers, { 算数: 10, 金融: 10 });
});

test('ヒントや答えを見ても、クリアのコインは減らない。ボーナスがつかないだけ', () => {
  const base = rewardFor(quests[0], clean, true).parts[0].coins;
  const helped = rewardFor(quests[0], { hintsUsed: 9, misses: 5, retries: 2, revealed: 3, maxCombo: 0 }, true);
  assert.equal(helped.coins, base); assert.deepEqual(helped.powers, { 算数: 10, 金融: 10 });
});

test('ボス戦はクリアのコインが多く、弱点の色ぜんぶのパワーが上がる', () => {
  const boss = rewardFor(quests[11], clean, true);
  assert.ok(boss.parts[0].coins > rewardFor(quests[0], clean, true).parts[0].coins);
  assert.deepEqual(Object.keys(boss.powers).sort(), [...quests[11].weakness].sort());
});

test('2回目からは少しだけ。パワーは上がらない（くり返してかせぐ遊びにしない）', () => {
  const again = rewardFor(quests[0], clean, false);
  assert.ok(again.coins > 0 && again.coins < rewardFor(quests[0], clean, true).coins);
  assert.deepEqual(again.powers, {});
});

test('さいふとパワーは、記録から合計する。減ることはない', () => {
  const log = [{ type: 'reward', data: { coins: 180, powers: { 算数: 10 } } }, { type: 'answer', data: {} }, { type: 'reward', data: { coins: 20, powers: { 算数: 10, 国語: 10 } } }];
  assert.equal(wallet(log), 200); assert.equal(wallet([]), 0);
  const p = powers(log); assert.equal(p.算数, 20); assert.equal(p.国語, 10); assert.equal(p.英語, 0);
  assert.deepEqual(Object.keys(p), POWER_NAMES);
});
