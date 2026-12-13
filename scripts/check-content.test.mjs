import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkContent, checkQuests, checkDrill, checkUnits } from './check-content.mjs';

const content = join(dirname(fileURLToPath(import.meta.url)), '..', 'content');

test('content/ のデータが検査を通る', () => {
  assert.deepEqual(checkContent(content), []);
});

test('検査は、こわれたデータを見つける', () => {
  assert.ok(checkUnits([{ id: 'a', grade: 5 }]).length > 0);
  const units = [{ id: 'g5-math-01', name: 'x' }];
  const bad = [{ id: 'q1', no: 1, field: '算数', unitIds: ['nai'], tell: { template: '（　）と（　）', blanks: ['a'] }, hints: ['a', 'b'] }];
  const p = checkQuests(bad, units).join('\n');
  assert.match(p, /12本/); assert.match(p, /単元マップにない/); assert.match(p, /3段階でない/); assert.match(p, /数が合わない/);
  const d = checkDrill([{ id: 'd1', q: 'q', ans: '', unitId: 'g5-math-01', unit: 'x', level: 1 }, { id: 'd2', q: 'q', ans: '1', unitId: 'g5-math-01', unit: 'x', level: 1 }], units).join('\n');
  assert.match(d, /答えが空/); assert.match(d, /問題文の重なり/); assert.match(d, /600問/);
});
