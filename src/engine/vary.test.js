import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { variant, nextNum, numFor, FIRST1, FIRST2, FLYERS, sell } from './vary.js';
import { buildSteps, isCorrect, rightInput, startQuest, answer } from './quest.js';

const read = (p) => JSON.parse(readFileSync(new URL(`../../content/theme1/${p}`, import.meta.url), 'utf8'));
const quests = read('quests.json'), play = read('play.json');
const [q1, q2] = quests, p1 = play['t1-q01'], p2 = play['t1-q02'];

test('1回目は、台本と答え方をそのまま使う', () => {
  for (const [q, p] of [[q1, p1], [q2, p2], [quests[2], play['t1-q03']]]) { const v = variant(q, p, null); assert.equal(v.quest, q); assert.equal(v.play, p); assert.equal(v.voice, true); }
});
test('作り直す仕組みに台本の数字を入れると、台本と同じ問題と答えになる', () => {
  const a = variant(q1, p1, FIRST1), b = variant(q2, p2, FIRST2);
  assert.equal(a.quest.listen.script, q1.listen.script); assert.equal(a.quest.read, q1.read); assert.equal(b.quest.read, q2.read);
  assert.deepEqual(a.quest.think, q1.think); assert.deepEqual(b.quest.think, q2.think);
  assert.deepEqual(a.play.think.map((t) => t.n), p1.think.map((t) => t.n));
  assert.deepEqual(b.play.think.map((t) => [t.c, t.ok, t.b]), p2.think.map((t) => [t.c, t.ok, t.b]));
});
test('クエスト1：くり返し遊んでも答えが正しく、直前と同じ問題が出ない', () => {
  let old = FIRST1;
  for (let i = 0; i < 4000; i++) {
    const num = nextNum('t1-q01', old), v = variant(q1, p1, num), S = num.P - num.P * num.p / 100;
    assert.equal(S, sell(num)); assert.deepEqual(v.play.think.map((t) => t.n), [S, S * num.N, S - num.C]);
    assert.equal(v.play.tell[1].n, S - num.C); assert.equal(v.play.checks[0].c[v.play.checks[0].ok[0]], `${num.p}%`);
    assert.ok(v.quest.listen.script.includes(`${num.N}個`) && v.quest.listen.script.includes(`${num.p}パーセント`)); assert.equal(v.voice, false);
    const [, a, b, c, d] = v.play.think[2].hints[2].match(/(\d+)−(\d+)=(\d+)。そこから、あと(\d+)/).map(Number); assert.equal(a - b, c); assert.equal(c - d, S - num.C);
    const before = variant(q1, p1, old).quest.think.map((t) => t.q + t.a), now = v.quest.think.map((t) => t.q + t.a); now.forEach((x, k) => assert.notEqual(x, before[k]));
    old = num;
  }
});
test('クエスト2：平均が割り切れ、選択肢が重ならず、チラシが入れ替わる', () => {
  let old = FIRST2; const seen = new Set();
  for (let i = 0; i < 4000; i++) {
    const num = nextNum('t1-q02', old), v = variant(q2, p2, num), avg = num.days.reduce((a, b) => a + b, 0) / num.days.length;
    assert.ok(Number.isInteger(avg)); assert.notEqual(num.set, old.set); seen.add(num.set);
    for (const t of v.play.think) { assert.equal(new Set(t.c).size, t.c.length); assert.equal(t.hints.length, 3); }
    assert.equal(v.play.think[2].c[1], `${avg}個`); assert.equal(v.quest.think[2].a, `${avg}個`);
    num.days.forEach((d) => assert.ok(v.quest.read.includes(`${d}個`)));
    old = num;
  }
  assert.equal(seen.size, FLYERS.length);
});
test('チラシの事実と意見は、文の終わりで見分けられる', () => {
  for (const F of FLYERS) { F.s.forEach((s, i) => assert.equal(/思います。|はずです。/.test(s), !F.fact.includes(i), s)); F.fact.forEach((i, k) => assert.ok(F.s[i].includes(F.mark[k]))); assert.ok(F.good.startsWith(F.why)); assert.ok(!F.fact.includes(F.fix)); }
});
test('入れ替えた問題も、最後まで解ける', () => {
  for (const [q, p] of [[q1, p1], [q2, p2]]) for (let i = 0; i < 50; i++) {
    const v = variant(q, p, nextNum(q.id, null)); let { state } = startQuest(v.quest);
    for (const s of buildSteps(v.quest, v.play)) { if (s.input) assert.ok(isCorrect(s.input, rightInput(s.input))); state = answer(state, v.quest, v.play, s.input ? rightInput(s.input) : 'next').state; }
    assert.equal(state.status, 'won');
  }
});
test('初めては台本どおり。クリアしたあとは入れ替える。途中でやめたら同じ問題', () => {
  const ev = (type, num) => ({ type, questId: 't1-q01', data: { state: { num } } });
  assert.equal(numFor('t1-q01', []), null); const n = nextNum('t1-q01', null);
  assert.deepEqual(numFor('t1-q01', [ev('quest_clear'), ev('answer', n)]), n);
  assert.ok(numFor('t1-q01', [ev('quest_clear')])); assert.equal(numFor('t1-q03', [{ type: 'quest_clear', questId: 't1-q03', data: { state: {} } }]), null);
});
