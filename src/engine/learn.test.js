import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { needsLearn, warmSpec, percentOf } from './learn.js';
import { isCorrect } from './quest.js';
import { enemyKindFor, shutterTarget } from './stage.js';
import { splitTerms } from './glossary.js';

const load = (p) => JSON.parse(readFileSync(new URL(`../../content/theme1/${p}`, import.meta.url), 'utf8'));
const learn = load('learn.json'); const quests = load('quests.json'); const glossary = load('glossary.json');
const L = learn['t1-q01'];

test('ならう画面は、初めてクエスト1を始める子にだけ出る', () => {
  assert.equal(needsLearn([], 't1-q01', learn), true);
  assert.equal(needsLearn([], 't1-q02', learn), false, 'ならう内容のないクエストには出ない');
  assert.equal(needsLearn([{ type: 'learn_done', questId: 't1-q01' }], 't1-q01', learn), false);
  assert.equal(needsLearn([{ type: 'learn_skip', questId: 't1-q01' }], 't1-q01', learn), false);
  assert.equal(needsLearn([{ type: 'quest_start', questId: 't1-q01', data: {} }], 't1-q01', learn), false, 'もう始めている子には出さない');
  assert.equal(needsLearn([{ type: 'quest_clear', questId: 't1-q01', data: {} }], 't1-q01', learn), false);
});

test('れんしゅう問題の答えは、計算し直しても合う。ヒントもある', () => {
  const [a, b] = L.warm.questions;
  assert.equal(a.n, 100 * 0.1); assert.equal(b.n, 200 * 0.1);
  for (const q of L.warm.questions) {
    assert.ok(isCorrect(warmSpec(q), String(q.n)));
    assert.ok(!isCorrect(warmSpec(q), String(q.n + 1)));
    assert.ok(q.hints.length >= 2 && q.hints.every((h) => h.trim()));
    assert.ok(q.a.includes(String(q.n)) && q.note.trim());
  }
});

test('ならうの数字: 20マス=20%。300コインの20%は60コイン。0.2でも同じ', () => {
  assert.equal(percentOf(L.lesson.paint.target), 20);
  const { coins, rate } = L.lesson.example;
  assert.equal(coins * rate / 100, 60);
  assert.equal(coins * 0.2, 60);
  assert.ok(L.lesson.example.notes.join('').includes('60'));
  assert.ok(L.lesson.example.notes.join('').includes('240'));
  assert.equal(coins - 60, 240);
});

test('用語集に「%」がある。クエスト1の文の中で見つかる', () => {
  const t = glossary.find((g) => g.id === 'percent'); assert.ok(t);
  assert.ok(splitTerms(quests[0].think[0].q + quests[0].read, glossary).some((s) => s.term));
});

test('戦いの絵: 3体は専用、ほかは共通の姿。シャッターは0から0.78まで', () => {
  assert.equal(enemyKindFor({ id: 't1-q01' }), 'baron');
  assert.equal(enemyKindFor({ id: 't1-q04' }), 'jari');
  assert.equal(enemyKindFor({ id: 't1-q05' }), 'kara');
  assert.equal(enemyKindFor({ id: 't1-q02' }), 'blob');
  assert.equal(enemyKindFor(undefined), 'blob');
  assert.equal(shutterTarget(0, 4), 0);
  assert.ok(Math.abs(shutterTarget(4, 4) - 0.78) < 1e-9);
  assert.equal(shutterTarget(9, 4), shutterTarget(4, 4));
  assert.equal(shutterTarget(-1, 4), 0);
  assert.equal(shutterTarget(1, 0), 0);
});
