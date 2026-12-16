// クエスト台本の計算問題の答えを、計算し直して確かめる。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const quests = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'content/theme1/quests.json'), 'utf8'));
const q = (no) => quests[no - 1];
const fmt = (n) => n.toLocaleString('en-US');
const has = (text, n) => assert.ok(String(text).includes(fmt(n)), `「${text}」に ${fmt(n)} がない`);

const PRICE = 160, COST = 90, PROFIT = PRICE - COST, RENT = 3000;

test('店の数字は全クエストで同じ', () => {
  assert.equal(PROFIT, 70);
  has(q(1).think[2].a, PROFIT); has(q(5).think[0].a, PROFIT); has(q(11).read, PROFIT); has(q(12).read, PROFIT);
});
test('Q1 割引', () => { has(q(1).think[0].a, 200 * 0.8); has(q(1).think[1].a, 12 * PRICE); has(q(1).tell.blanks[1].answer, PROFIT); });
test('Q4 とけ残りと重さ', () => { has(q(4).think[0].a, 250 - 200); has(q(4).think[4].a, 50 + 100); });
test('Q5 家賃', () => {
  has(q(5).think[1].a, 10 * PRICE); has(q(5).think[2].a, 10 * PROFIT); has(q(5).think[2].note, 10 * COST);
  has(q(5).think[3].a, Math.ceil(RENT / PROFIT)); has(q(5).think[3].note, 42 * PROFIT);
  assert.ok(42 * PROFIT < RENT && 43 * PROFIT >= RENT);
});
test('Q6 値下げ', () => { has(q(6).think[0].a, 100 - COST); has(q(6).think[1].a, RENT / (100 - COST)); has(q(6).think[1].note, Math.ceil(RENT / PROFIT)); has(q(6).tell.blanks[1].answer, 300); });
test('Q7 比例', () => {
  for (const n of [10, 20, 30]) has(q(7).read, n * PRICE);
  has(q(7).think[3].a, 45 * PRICE); has(q(7).think[4].a, 8000 / PRICE);
});
test('Q9 売上の記録', () => { for (const n of [40, 20, 30]) has(q(9).read, n); has(q(9).think[2].a, 20); has(q(9).think[2].a, 30); });
test('Q11 天板', () => { has(q(11).think[2].q, PROFIT * 10); has(q(11).think[2].a, 2100 / (PROFIT * 10)); });
test('Q12 まつり', () => {
  has(q(12).think[0].a, 100 * 1.2); has(q(12).think[1].a, 20 * PROFIT); has(q(12).think[1].note, 2800 / (20 * PROFIT));
  has(q(12).tell.blanks[0].answer, 20); has(q(12).tell.blanks[1].answer, 2);
});
