// tools/ のもとデータから content/ の JSON を作る。 npm run content
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SUBJECT = { 算数: 'math', 国語: 'jp', 理科: 'sci', 社会: 'soc' };
const pad = (n) => String(n).padStart(2, '0');

// 単元マップ
const counter = {};
const units = readFileSync(join(root, 'tools/units.src.txt'), 'utf8').trim().split('\n').map((line) => {
  const [grade, subject, name, guideline, difficulty, theme, domain, content] = line.split('|');
  const key = `g${grade}-${SUBJECT[subject]}`;
  counter[key] = (counter[key] || 0) + 1;
  return { id: `${key}-${pad(counter[key])}`, grade: Number(grade), subject, name, guideline, difficulty, theme, domain, content };
});
writeFileSync(join(root, 'content/units.json'), JSON.stringify(units, null, 1) + '\n');

// 小5算数ドリル
const src = JSON.parse(readFileSync(join(root, 'tools/drill_g5_math.src.json'), 'utf8'));
const seq = {};
const drill = src.map((d) => {
  const unitId = `g5-math-${pad(d.unit_no)}`;
  seq[unitId] = (seq[unitId] || 0) + 1;
  return { id: `${unitId}-${pad(seq[unitId])}`, unitId, unit: d.unit, level: d.level, type: d.type, q: d.q, ans: String(d.ans), p: d.p };
});
mkdirSync(join(root, 'content/drill'), { recursive: true });
writeFileSync(join(root, 'content/drill/g5-math.json'), JSON.stringify(drill) + '\n');
console.log(`単元 ${units.length} 件、ドリル ${drill.length} 問を書き出した`);
