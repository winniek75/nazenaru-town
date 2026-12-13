import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from './store.js';

const fake = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };

test('記録は保存され、開き直しても残る。子どもごとに分かれる', () => {
  const s = fake(); const a = createStore(s);
  a.appendEvent({ childId: 'a', at: 1, type: 'x' }); a.appendEvent({ childId: 'b', at: 2, type: 'y' });
  const b = createStore(s);
  assert.equal(b.persistent, true);
  assert.deepEqual(b.listEvents('a').map((e) => e.type), ['x']);
  assert.deepEqual(b.listEvents('b', { from: 2, to: 2 }).length, 1);
  assert.deepEqual(b.listEvents('b', { from: 3 }), []);
});

test('保存できない端末でも落ちない。開いている間は覚えている', () => {
  const broken = { getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); } };
  const s = createStore(broken);
  assert.equal(s.persistent, false);
  s.appendEvent({ childId: 'a', at: 1, type: 'x' });
  assert.equal(s.listEvents('a').length, 1);
});

test('こわれた保存データがあっても落ちない', () => {
  const s = fake(); s.setItem('nazenaru.events.v1', '{oops');
  const st = createStore(s); assert.equal(st.persistent, false); assert.deepEqual(st.listEvents('a'), []);
});
