// クエストの進行。画面に触れない。どの関数も、新しい状態と、記録する出来事を返す。
export const HEARTS = 3;

// 台本と答え方から、1歩ずつの並びを作る。聞く→読み解く→考える→伝える。
export function buildSteps(quest, play) {
  const steps = [];
  quest.listen.checks.forEach((c, i) => steps.push({ phase: 'listen', i, q: c.q, a: c.a, input: play.checks[i] }));
  steps.push({ phase: 'read', i: 0, q: quest.read, input: null });
  quest.think.forEach((t, i) => steps.push({ phase: 'think', i, q: t.q, a: t.a, note: t.note, power: t.power, input: play.think[i] }));
  quest.tell.blanks.forEach((b, i) => steps.push({ phase: 'tell', i, q: quest.tell.template, a: b.answer ?? b.note, input: play.tell[i] }));
  return steps;
}

// 数字の読み取り。全角、カンマ、前後の単位を許す。数字が2か所以上に分かれていたら読まない。
export function toNumber(text) {
  const s = String(text ?? '').normalize('NFKC').replace(/[,\s]/g, (m) => (m === ',' ? '' : ' ')).trim();
  const found = s.match(/-?\d+(?:\.\d+)?/g);
  if (!found || found.length !== 1) return null;
  return Number(found[0]);
}

export function isEmpty(input) {
  if (input == null) return true;
  if (Array.isArray(input)) return input.length === 0 || input.every((v) => String(v ?? '').trim() === '');
  return String(input).trim() === '';
}

export function isCorrect(spec, input) {
  if (isEmpty(input)) return false;
  if (spec.c) {
    const picked = [...new Set([].concat(input).map(Number))].sort((a, b) => a - b);
    if (picked.some((k) => !Number.isInteger(k) || k < 0 || k >= spec.c.length)) return false;
    if (spec.any) return picked.length === 1;
    const ok = [...spec.ok].sort((a, b) => a - b);
    return picked.length === ok.length && picked.every((k, i) => k === ok[i]);
  }
  if (spec.n != null) return toNumber([].concat(input)[0]) === spec.n;
  if (spec.nums) { const v = [].concat(input); return v.length === spec.nums.length && spec.nums.every((n, i) => toNumber(v[i]) === n); }
  if (spec.sum != null) {
    const v = [].concat(input).map(toNumber);
    return v.length === spec.parts.length && v.every((n) => n != null && n >= 0 && Number.isInteger(n)) && v.reduce((a, b) => a + b, 0) === spec.sum;
  }
  return false;
}

const keyOf = (input) => JSON.stringify([].concat(input).map((v) => (typeof v === 'number' ? v : String(v).normalize('NFKC').replace(/[,\s]/g, ''))).sort());
const ev = (type, state, data = {}) => ({ type, questId: state.questId, data: { ...data, state } });

export function startQuest(quest) {
  const state = { questId: quest.id, step: 0, hearts: HEARTS, hits: 0, combo: 0, maxCombo: 0, hintsShown: 0, hintsUsed: 0, misses: 0, retries: 0, tried: [], told: [], status: 'play' };
  return { state, events: [ev('quest_start', state)] };
}

export function answer(state, quest, play, input) {
  if (state.status !== 'play') return { state, events: [], result: 'ignored' };
  const steps = buildSteps(quest, play);
  const step = steps[state.step];
  const advance = (next) => {
    next.step += 1; next.tried = []; next.hintsShown = 0;
    if (next.step >= steps.length) next.status = 'won';
    return next;
  };
  if (step.phase === 'read') {
    const next = advance({ ...state });
    return { state: next, events: [ev('read_done', next)], result: 'correct' };
  }
  if (isEmpty(input)) return { state, events: [], result: 'empty' };
  const key = keyOf(input);
  if (state.tried.includes(key)) return { state, events: [], result: 'repeat' };

  if (isCorrect(step.input, input)) {
    const next = { ...state };
    if (step.phase === 'tell') next.told = [...(state.told ?? []), input];
    if (step.phase === 'think') { next.hits += 1; next.combo += 1; next.maxCombo = Math.max(next.maxCombo, next.combo); }
    advance(next);
    const events = [ev('answer', next, { phase: step.phase, i: step.i, correct: true, input })];
    if (next.status === 'won') events.push(ev('quest_clear', next, { hintsUsed: next.hintsUsed, misses: next.misses, retries: next.retries, maxCombo: next.maxCombo }));
    return { state: next, events, result: 'correct' };
  }
  const next = { ...state, tried: [...state.tried, key], misses: state.misses + 1 };
  if (step.phase === 'think') { next.combo = 0; next.hearts -= 1; if (next.hearts <= 0) { next.hearts = 0; next.status = 'lost'; } }
  const events = [ev('answer', next, { phase: step.phase, i: step.i, correct: false, input })];
  if (next.status === 'lost') events.push(ev('quest_lost', next));
  return { state: next, events, result: 'wrong' };
}

// いまの問題のヒントの数。「考える」の問題だけにある。
export function hintCount(state, quest, play) {
  const step = buildSteps(quest, play)[state.step];
  return step?.phase === 'think' ? step.input.hints?.length ?? 0 : 0;
}

export function useHint(state, quest, play) {
  if (state.status !== 'play' || state.hintsShown >= hintCount(state, quest, play)) return { state, events: [] };
  const next = { ...state, hintsShown: state.hintsShown + 1, hintsUsed: state.hintsUsed + 1 };
  return { state: next, events: [ev('hint', next, { level: next.hintsShown })] };
}

// 負けたあとのやり直し。同じ問題から、やる気を満タンにして、ヒントを1つ見せて始める。
export function retry(state) {
  if (state.status !== 'lost') return { state, events: [] };
  const next = { ...state, status: 'play', hearts: HEARTS, tried: [], combo: 0, hintsShown: Math.max(state.hintsShown, 1), retries: state.retries + 1 };
  return { state: next, events: [ev('quest_retry', next)] };
}

// いま見せるヒントの文。いまの問題のものだけ。
export function hintsFor(state, quest, play) {
  const step = buildSteps(quest, play)[state.step];
  return step?.phase === 'think' ? (step.input.hints ?? []).slice(0, state.hintsShown) : [];
}

// 記録から、途中のクエストの状態をとりもどす。なければ null。
export function resume(quest, log) {
  const mine = log.filter((e) => e.questId === quest.id && e.data?.state);
  const last = mine.at(-1);
  if (!last || last.type === 'quest_clear') return null;
  return last.data.state;
}

export function clearedIds(log) { return [...new Set(log.filter((e) => e.type === 'quest_clear').map((e) => e.questId))]; }
