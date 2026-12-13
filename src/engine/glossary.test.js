import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { splitTerms, newTerms, termsIn, questTexts } from './glossary.js';

const load = (p) => JSON.parse(readFileSync(new URL(`../../content/theme1/${p}`, import.meta.url), 'utf8'));
const quests = load('quests.json'); const play = load('play.json'); const glossary = load('glossary.json');

test('ことばの説明は、どれも意味と例がある。同じことばが2つない', () => {
  const words = glossary.flatMap((t) => t.words); assert.equal(new Set(words).size, words.length);
  assert.equal(new Set(glossary.map((t) => t.id)).size, glossary.length);
  for (const t of glossary) for (const k of ['word', 'yomi', 'meaning', 'example']) assert.ok(t[k]?.trim(), `${t.id} の ${k} が空`);
});

test('文の中のことばを見つける。もとの文はこわさない', () => {
  const text = '売上が多くても、原価が高いと利益は少ない。';
  const segs = splitTerms(text, glossary);
  assert.equal(segs.map((s) => s.text).join(''), text);
  assert.deepEqual(segs.filter((s) => s.term).map((s) => s.term.id), ['uriage', 'genka', 'rieki']);
  assert.deepEqual(splitTerms('20%引きのセール', glossary).filter((s) => s.term).map((s) => s.text), ['%引き']);
  assert.deepEqual(splitTerms('', glossary), []);
});

test('お金のことばは、初めて出てくるクエストで「新しいことば」になる。2回目からは出ない', () => {
  const first = new Map();
  for (const q of quests) for (const t of newTerms(quests, play, glossary, q)) { assert.ok(!first.has(t.id), `${t.id} が2回「新しい」になった`); first.set(t.id, q.no); }
  for (const id of ['uriage', 'genka', 'rieki']) assert.equal(first.get(id), 1, `${id} はクエスト1で説明する`);
  assert.equal(first.get('yachin'), 5); assert.equal(first.get('hirei'), 7); assert.equal(first.get('sanso'), 10);
});

test('説明のあることばは、どれも台本のどこかで使われている', () => {
  const used = new Set(quests.flatMap((q) => termsIn(q, play, glossary).map((t) => t.id)));
  for (const t of glossary) assert.ok(used.has(t.id), `${t.word} は台本に出てこない`);
  assert.ok(questTexts(quests[0], play).length > 5);
});

test('お金のことばの例は、この店の数字を使わない（問題の答えをばらさないため）', () => {
  const shop = ['160', '90', '70', '200', '1,920', '1,600', '700', '3,000', '43'];
  for (const t of glossary.filter((x) => ['uriage', 'genka', 'rieki', 'urine', 'waribiki', 'yachin', 'hiyou', 'teika'].includes(x.id)))
    for (const n of `${t.meaning}${t.example}`.match(/[\d,]+/g) ?? []) assert.ok(!shop.includes(n), `${t.word} の説明の ${n} は、この店の数字`);
});
