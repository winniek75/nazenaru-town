// コンテンツの検査。問題点を文字列の配列で返す（空なら合格）。
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const FIELDS = ['国語', '社会', '算数', '理科', '金融', 'ボス戦'];
const POWERS = ['国語', '社会', '算数', '理科', '金融', '英語'];

function load(dir, rel, problems) {
  const p = join(dir, rel);
  if (!existsSync(p)) { problems.push(`${rel} がない`); return null; }
  try { return JSON.parse(readFileSync(p, 'utf8')); }
  catch (e) { problems.push(`${rel} が読めない: ${e.message}`); return null; }
}
const filled = (v) => typeof v === 'string' && v.trim() !== '';

export function checkUnits(units) {
  const out = [];
  if (!Array.isArray(units)) return ['units.json が配列でない'];
  if (units.length !== 103) out.push(`単元は103件のはずが ${units.length} 件`);
  const ids = new Set();
  for (const u of units) {
    if (ids.has(u.id)) out.push(`単元IDの重なり: ${u.id}`);
    ids.add(u.id);
    for (const k of ['id', 'subject', 'name', 'guideline', 'difficulty', 'theme', 'domain', 'content'])
      if (!filled(u[k])) out.push(`単元 ${u.id} の ${k} が空`);
    if (![5, 6].includes(u.grade)) out.push(`単元 ${u.id} の学年が5・6でない`);
    if (!['高', '中', '低'].includes(u.difficulty)) out.push(`単元 ${u.id} のつまずきやすさが不正`);
  }
  return out;
}

export function checkQuests(quests, units) {
  const out = [];
  if (!Array.isArray(quests)) return ['quests.json が配列でない'];
  if (quests.length !== 12) out.push(`クエストは12本のはずが ${quests.length} 本`);
  const unitIds = new Set((units || []).map((u) => u.id));
  const count = Object.fromEntries(FIELDS.map((f) => [f, 0]));
  const ids = new Set();
  quests.forEach((q, i) => {
    const tag = q.id || `#${i + 1}`;
    if (ids.has(q.id)) out.push(`クエストIDの重なり: ${q.id}`);
    ids.add(q.id);
    if (q.no !== i + 1) out.push(`${tag} の番号が順番どおりでない`);
    if (!(q.field in count)) out.push(`${tag} の分野が不正: ${q.field}`); else count[q.field]++;
    for (const k of ['title', 'reward', 'read', 'win', 'lose', 'english'])
      if (!filled(q[k])) out.push(`${tag} の ${k} が空`);
    if (!filled(q.enemy?.name)) out.push(`${tag} の敵の名前が空`);
    if (!Array.isArray(q.weakness) || q.weakness.length === 0 || q.weakness.some((w) => !POWERS.includes(w)))
      out.push(`${tag} の弱点のパワーが不正`);
    // 4つの動き
    if (!filled(q.listen?.script)) out.push(`${tag} の「聞く」(字幕になる指令文)が空`);
    if (!Array.isArray(q.listen?.checks) || q.listen.checks.length === 0) out.push(`${tag} の聞き取り問題がない`);
    if (!Array.isArray(q.think) || q.think.length < 3) out.push(`${tag} の「考える」が3問より少ない`);
    for (const t of [...(q.listen?.checks || []), ...(q.think || [])])
      if (!filled(t.q) || !filled(t.a)) out.push(`${tag} に問題文か答えが空の問題がある`);
    if (!filled(q.tell?.template) || !Array.isArray(q.tell?.blanks) || q.tell.blanks.length === 0)
      out.push(`${tag} の「伝える」が不完全`);
    else {
      const holes = (q.tell.template.match(/（　）/g) || []).length;
      if (holes !== q.tell.blanks.length) out.push(`${tag} の「伝える」の空らん ${holes} と答え ${q.tell.blanks.length} の数が合わない`);
    }
    // ヒント3段階（ボスの「助っ人」形式は別扱い）
    if (q.hintStyle === 'helpers') {
      if (!filled(q.hintNote)) out.push(`${tag} の助っ人ヒントの説明が空`);
    } else if (!Array.isArray(q.hints) || q.hints.length !== 3 || q.hints.some((h) => !filled(h)))
      out.push(`${tag} のヒントが3段階でない`);
    // 単元
    if (!Array.isArray(q.unitIds)) out.push(`${tag} の unitIds がない`);
    else {
      for (const id of q.unitIds) if (!unitIds.has(id)) out.push(`${tag} の単元ID ${id} が単元マップにない`);
      if (q.field !== '金融' && q.unitIds.length === 0) out.push(`${tag} に単元がひもづいていない`);
    }
  });
  for (const f of FIELDS) if (count[f] !== 2) out.push(`分野「${f}」は2本のはずが ${count[f]} 本`);
  return out;
}

export function checkDrill(drill, units) {
  const out = [];
  if (!Array.isArray(drill)) return ['g5-math.json が配列でない'];
  if (drill.length !== 600) out.push(`ドリルは600問のはずが ${drill.length} 問`);
  const unitName = new Map((units || []).map((u) => [u.id, u.name]));
  const perUnit = new Map(); const seenQ = new Set(); const seenId = new Set();
  for (const d of drill) {
    if (seenId.has(d.id)) out.push(`問題IDの重なり: ${d.id}`); seenId.add(d.id);
    if (!filled(d.q)) out.push(`${d.id} の問題文が空`);
    if (!filled(d.ans)) out.push(`${d.id} の答えが空`);
    if (seenQ.has(d.q)) out.push(`問題文の重なり: ${d.q}`); seenQ.add(d.q);
    if (!unitName.has(d.unitId)) out.push(`${d.id} の単元ID ${d.unitId} が単元マップにない`);
    else if (unitName.get(d.unitId) !== d.unit) out.push(`${d.id} の単元名が単元マップとちがう`);
    if (![1, 2, 3].includes(d.level)) out.push(`${d.id} のレベルが1〜3でない`);
    perUnit.set(d.unitId, (perUnit.get(d.unitId) || 0) + 1);
  }
  if (perUnit.size !== 20) out.push(`ドリルの単元は20のはずが ${perUnit.size}`);
  for (const [u, n] of perUnit) if (n !== 30) out.push(`${u} は30問のはずが ${n} 問`);
  return out;
}

export function checkContent(dir) {
  const problems = [];
  const units = load(dir, 'units.json', problems);
  const quests = load(dir, 'theme1/quests.json', problems);
  const drill = load(dir, 'drill/g5-math.json', problems);
  if (units) problems.push(...checkUnits(units));
  if (quests) problems.push(...checkQuests(quests, units));
  if (drill) problems.push(...checkDrill(drill, units));
  return problems;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const problems = checkContent(join(process.cwd(), 'content'));
  if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
  console.log('コンテンツの検査: 問題なし');
}
