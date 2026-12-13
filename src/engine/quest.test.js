import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildSteps, isCorrect, startQuest, answer, useHint, retry, resume, hintsFor, canReveal, reveal, showScript, HEARTS } from './quest.js';

const load = (p) => JSON.parse(readFileSync(new URL(`../../content/theme1/${p}`, import.meta.url), 'utf8'));
const quests = load('quests.json'); const play = load('play.json');
const Q = (no) => [quests[no - 1], play[quests[no - 1].id]];
const right = (step) => !step.input ? 'next' : step.input.ok ?? (step.input.n != null ? String(step.input.n) : step.input.nums ? step.input.nums.map(String) : step.input.any ? [0] : [step.input.sum, 0, 0, 0]);

test('全12クエストに、問題ごとの答え方がそろっている', () => {
  for (const q of quests) {
    const p = play[q.id];
    assert.ok(p, `${q.id} の答え方がない`);
    assert.equal(p.checks.length, q.listen.checks.length, `${q.id} 聞き取り`);
    assert.equal(p.think.length, q.think.length, `${q.id} 考える`);
    assert.equal(p.tell.length, q.tell.blanks.length, `${q.id} 伝える`);
    for (const s of buildSteps(q, p)) {
      if (s.phase === 'read') continue;
      const i = s.input;
      if (i.c) { assert.ok(i.c.length >= 2); if (!i.any) assert.ok(i.ok.length >= 1 && i.ok.every((k) => k >= 0 && k < i.c.length), `${q.id} ${s.q}`); }
      else assert.ok(i.n != null || i.nums || i.sum, `${q.id} ${s.q} の答え方が不明`);
      assert.ok(isCorrect(i, right(s)), `${q.id} ${s.q} の正解が正解にならない`);
    }
    for (const t of p.think) {
      assert.equal(t.hints?.length, q.hintStyle === 'helpers' ? 1 : 3, `${q.id} のヒントは問題ごとに${q.hintStyle === 'helpers' ? 1 : 3}つ`);
      assert.ok(t.hints.every((h) => h.trim() !== ''));
    }
  }
});

test('答え方のデータは、台本の答えと合っている', () => {
  for (const q of quests) for (const s of buildSteps(q, play[q.id])) {
    if (s.phase === 'read' || s.input.any || s.input.sum) continue;
    const a = String(s.a).replace(/,/g, '');
    if (s.input.c) for (const k of s.input.ok) {
      const word = s.input.c[k].replace(/[「」]/g, '');
      assert.ok(a.replace(/[「」]/g, '').includes(word), `${q.id}「${s.q}」: ${word} が台本の答え「${s.a}」にない`);
    }
    for (const n of s.input.nums ?? (s.input.n != null ? [s.input.n] : [])) assert.ok(a.includes(String(n)), `${q.id}「${s.q}」: ${n} が台本の答え「${s.a}」にない`);
  }
});

test('局面は 聞く→読み解く→考える→伝える の順にしか進まない', () => {
  for (const q of quests) {
    const order = buildSteps(q, play[q.id]).map((s) => s.phase).filter((p, i, a) => p !== a[i - 1]);
    assert.deepEqual(order, ['listen', 'read', 'think', 'tell']);
  }
});

test('正しく答え続けると勝つ。記録に開始とクリアが残る', () => {
  for (const [q, p] of quests.map((x) => [x, play[x.id]])) {
    let { state, events } = startQuest(q, p); const log = [...events];
    const steps = buildSteps(q, p);
    while (state.status === 'play') {
      const r = answer(state, q, p, right(steps[state.step]));
      assert.notEqual(r.result, 'wrong'); state = r.state; log.push(...r.events);
    }
    assert.equal(state.status, 'won'); assert.equal(state.hearts, HEARTS); assert.equal(state.hits, q.think.length);
    assert.equal(log[0].type, 'quest_start'); assert.equal(log.at(-1).type, 'quest_clear');
    assert.equal(log.at(-1).data.hintsUsed, 0);
  }
});

test('空の答えと、同じまちがいの連打では進まない', () => {
  const [q, p] = Q(1); let { state } = startQuest(q, p);
  for (const empty of [null, '', '   ', []]) { const r = answer(state, q, p, empty); assert.equal(r.result, 'empty'); assert.deepEqual(r.state, state); }
  const w1 = answer(state, q, p, [0]); assert.equal(w1.result, 'wrong'); assert.equal(w1.state.step, state.step);
  const w2 = answer(w1.state, q, p, [0]); assert.equal(w2.result, 'repeat'); assert.deepEqual(w2.state, w1.state); assert.equal(w2.events.length, 0);
});

test('聞き取りと「伝える」のまちがいでは、やる気が減らない', () => {
  const [q, p] = Q(1); let { state } = startQuest(q, p);
  state = answer(state, q, p, [0]).state; assert.equal(state.hearts, HEARTS);
  const steps = buildSteps(q, p);
  while (steps[state.step].phase !== 'tell') state = answer(state, q, p, right(steps[state.step])).state;
  state = answer(state, q, p, [1]).state; assert.equal(state.hearts, HEARTS); assert.equal(state.status, 'play');
});

test('「伝える」を空らんのままでは完了にならない', () => {
  const [q, p] = Q(1); let { state } = startQuest(q, p); const steps = buildSteps(q, p);
  while (steps[state.step].phase !== 'tell') state = answer(state, q, p, right(steps[state.step])).state;
  assert.equal(answer(state, q, p, '').result, 'empty'); assert.equal(answer(state, q, p, []).state.status, 'play');
});

test('「考える」を3回まちがえると負け。何も失わず、同じ問題からヒントつきでやり直せる', () => {
  const [q, p] = Q(1); let { state } = startQuest(q, p); const steps = buildSteps(q, p);
  while (steps[state.step].phase !== 'think') state = answer(state, q, p, right(steps[state.step])).state;
  const at = state.step; const hits = state.hits;
  for (const wrong of ['1', '2', '3']) state = answer(state, q, p, wrong).state;
  assert.equal(state.status, 'lost'); assert.equal(state.hearts, 0);
  assert.equal(answer(state, q, p, '160').result, 'ignored');
  const r = retry(state); assert.equal(r.state.status, 'play'); assert.equal(r.state.hearts, HEARTS);
  assert.equal(r.state.step, at); assert.equal(r.state.hits, hits); assert.ok(r.state.hintsShown >= 1); assert.equal(r.events[0].type, 'quest_retry');
  assert.equal(answer(r.state, q, p, '160').result, 'correct');
});

test('コンボは続けて正解すると伸び、まちがえると0にもどる', () => {
  const [q, p] = Q(1); let { state } = startQuest(q, p); const steps = buildSteps(q, p);
  while (steps[state.step].phase !== 'think') state = answer(state, q, p, right(steps[state.step])).state;
  state = answer(state, q, p, '160').state; state = answer(state, q, p, '1,920').state; assert.equal(state.combo, 2);
  state = answer(state, q, p, '5').state; assert.equal(state.combo, 0); assert.equal(state.maxCombo, 2);
});

test('ヒントは、いまの問題のもの。問題ごとに3段階まで。使った回数が記録に残る', () => {
  const [q, p] = Q(1); let { state } = startQuest(q, p); const steps = buildSteps(q, p); let n = 0;
  assert.deepEqual(hintsFor(state, q, p), [], '聞く の間はヒントなし');
  while (steps[state.step].phase !== 'think') state = answer(state, q, p, right(steps[state.step])).state;
  for (let i = 0; i < 5; i++) { const r = useHint(state, q, p); state = r.state; n += r.events.length; }
  assert.equal(n, 3); assert.deepEqual(hintsFor(state, q, p), p.think[0].hints);
  state = answer(state, q, p, '160').state;
  assert.deepEqual(hintsFor(state, q, p), [], '次の問題では、前の問題のヒントは出ない');
  state = useHint(state, q, p).state;
  assert.deepEqual(hintsFor(state, q, p), [p.think[1].hints[0]]); assert.equal(state.hintsUsed, 4);
});

test('ボス戦は、問題ごとに助っ人が1回だけ', () => {
  const [q, p] = Q(12); let { state } = startQuest(q, p); const steps = buildSteps(q, p);
  while (steps[state.step].phase !== 'think') state = answer(state, q, p, right(steps[state.step])).state;
  state = useHint(state, q, p).state; state = useHint(state, q, p).state;
  assert.deepEqual(hintsFor(state, q, p), p.think[0].hints); assert.equal(state.hintsUsed, 1);
});

test('途中でやめても、同じ局面の同じ問題から再開できる', () => {
  const [q, p] = Q(3); let { state, events } = startQuest(q, p); const log = [...events]; const steps = buildSteps(q, p);
  for (let i = 0; i < 3; i++) { const r = answer(state, q, p, right(steps[state.step])); state = r.state; log.push(...r.events); }
  assert.deepEqual(resume(q, log), state);
  assert.equal(resume(q, []), null);
  while (state.status === 'play') { const r = answer(state, q, p, right(steps[state.step])); state = r.state; log.push(...r.events); }
  assert.equal(resume(q, log), null, 'クリアしたクエストは最初から');
});

test('数字の答えは、全角、カンマ、単位つきでも正解になる', () => {
  assert.ok(isCorrect({ n: 1920 }, '１，９２０コイン')); assert.ok(isCorrect({ n: 1920 }, ' 1920 ')); assert.ok(!isCorrect({ n: 1920 }, '192'));
  assert.ok(!isCorrect({ n: 20 }, '2 0 1')); assert.ok(isCorrect({ nums: [1600, 700] }, ['1,600', '700'])); assert.ok(!isCorrect({ nums: [1600, 700] }, ['700', '1600']));
  assert.ok(isCorrect({ sum: 3000, parts: [1, 2, 3, 4] }, ['1000', '1000', '500', '500'])); assert.ok(!isCorrect({ sum: 3000, parts: [1, 2, 3, 4] }, ['3000', '-1', '1', '0']));
  assert.ok(isCorrect({ c: ['a', 'b', 'c'], ok: [0, 2] }, [2, 0])); assert.ok(!isCorrect({ c: ['a', 'b', 'c'], ok: [0, 2] }, [0]));
});

test('ヒントを全部見てもわからないときは、答えを見て先に進める', () => {
  const [q, p] = Q(1); let { state } = startQuest(q, p); const steps = buildSteps(q, p);
  while (steps[state.step].phase !== 'think') state = answer(state, q, p, right(steps[state.step])).state;
  assert.equal(canReveal(state, q, p), false, 'ヒントを見る前は、答えを見られない');
  assert.equal(reveal(state, q, p).events.length, 0);
  for (let i = 0; i < 3; i++) state = useHint(state, q, p).state;
  assert.equal(canReveal(state, q, p), true);
  const at = state.step; const r = reveal(state, q, p);
  assert.equal(r.state.step, at + 1); assert.equal(r.state.hits, 1); assert.equal(r.state.combo, 0);
  assert.equal(r.state.hearts, state.hearts, 'やる気は減らない'); assert.equal(r.state.revealed, 1);
  assert.equal(r.events[0].type, 'reveal'); assert.equal(r.events[0].data.i, 0);
});

test('答えを見ながらでも、最後までクリアできる。見た回数が記録に残る', () => {
  for (const q of quests) {
    const p = play[q.id]; let { state } = startQuest(q, p); const steps = buildSteps(q, p); const log = [];
    while (state.status === 'play') {
      const step = steps[state.step];
      if (step.phase === 'think') { while (!canReveal(state, q, p)) state = useHint(state, q, p).state; const r = reveal(state, q, p); state = r.state; log.push(...r.events); }
      else { const r = answer(state, q, p, right(step)); state = r.state; log.push(...r.events); }
    }
    assert.equal(state.status, 'won'); assert.equal(log.at(-1).data.revealed, q.think.length);
  }
});

test('聞き取りと「伝える」は、2回まちがえると答えを見られる', () => {
  const [q, p] = Q(1); let { state } = startQuest(q, p); const steps = buildSteps(q, p);
  assert.equal(canReveal(state, q, p), false);
  state = answer(state, q, p, [0]).state; assert.equal(canReveal(state, q, p), false);
  state = answer(state, q, p, [2]).state; assert.equal(canReveal(state, q, p), true);
  state = reveal(state, q, p).state; assert.equal(steps[state.step].phase, 'read');
  assert.equal(canReveal(state, q, p), false, '読み解く には答えがない');
  while (steps[state.step].phase !== 'tell') state = answer(state, q, p, right(steps[state.step])).state;
  state = answer(state, q, p, [1]).state; state = answer(state, q, p, [2]).state;
  state = reveal(state, q, p).state; assert.deepEqual(state.told, [[0]]);
});

test('指令の文章は、最初はかくれている。見せたことは1回だけ記録に残り、再開しても覚えている', () => {
  const [q, p] = Q(1); const { state, events } = startQuest(q, p);
  assert.equal(state.scriptShown, false);
  const a = showScript(state); assert.equal(a.state.scriptShown, true); assert.equal(a.events[0].type, 'listen_text');
  assert.equal(showScript(a.state).events.length, 0);
  assert.equal(resume(q, [...events, ...a.events]).scriptShown, true);
});
