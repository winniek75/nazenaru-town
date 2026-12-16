// 同じクエストをもう一度遊ぶときに、問題を入れ替える。
// 1回目は台本どおり（num は null）。2回目からは num にもとづいて、問題・答え・ヒントをまとめて作り直す。
import MORE from './vary-more.js';

const pick = (a) => a[Math.floor(Math.random() * a.length)];
const f = (n) => n.toLocaleString('en-US');
const NO = ['①', '②', '③', '④'];

// ---- クエスト1　割引・売上・利益 ----
// P=値札 p=割引% N=個数 C=原価。cut から c3 までは学習ゲームで使う数字
export const FIRST1 = { P: 200, p: 20, N: 12, C: 90, cut: 30, big: 200, last: 30, c1: 60, t3: 150, c3: 90 };
function next1(old) {
  for (;;) {
    const v = { P: pick([200, 300, 400]), p: pick([10, 20, 30]), N: pick([11, 12, 13, 14, 15]), cut: pick([20, 30, 40, 60]), big: pick([200, 300, 400]), last: pick([20, 30, 40]), c1: pick([30, 40, 60, 70]), t3: pick([120, 130, 140, 150]) };
    const S = sell(v); v.C = S - pick([30, 40, 50, 60, 70, 80]); v.c3 = v.t3 - pick([30, 40, 50]);
    if ((v.P === old.P && v.p === old.p) || v.N === old.N || S - v.C === sell(old) - old.C) continue; // 直前と同じ問題を出さない
    if ((v.big === v.P && v.last === v.p) || v.t3 === S || v.cut === old.cut || v.c1 === old.c1) continue; // ボス戦の答えを、学習ゲームで見せない
    return v;
  }
}
export const sell = (v) => v.P * (100 - v.p) / 100;
const memo1 = (v) => [`値札：メロンパン ${f(v.P)}コイン`, `さっき出した値段：1個 ${f(sell(v))}コイン`, `メモ：1個つくるのに${f(v.C)}コインかかる`];
function build1(quest, play, v) {
  const S = sell(v), off = v.P - S, sales = S * v.N, gain = S - v.C, b = v.N - 10, rate = v.p / 100;
  const big = v.C > 100 ? Math.floor((v.C - 10) / 100) * 100 : 50, rest = v.C - big, pcts = v.p === 30 ? [10, 30, 50] : [10, 20, 50];
  const q = {
    ...quest,
    listen: { script: quest.listen.script.replace('12個', `${v.N}個`).replace('20パーセント', `${v.p}パーセント`), checks: [{ ...quest.listen.checks[0], a: `${v.p}%` }] },
    read: `値札「メロンパン ${v.P}コイン」。メモ「1個つくるのに${v.C}コインかかる」。`,
    think: [{ q: `${v.P}コインの${v.p}%引きは何コイン?`, a: `${f(S)}コイン` }, { q: `${v.N}個ぜんぶ売れたら売上は?`, a: `${f(sales)}コイン` }, { q: `${S}コインで売ると、1個の利益は?`, a: `${f(gain)}コイン` }],
    tell: { ...quest.tell, blanks: [quest.tell.blanks[0], { ...quest.tell.blanks[1], answer: String(gain) }] },
  };
  const p = {
    ...play, checks: [{ c: pcts.map((x) => `${x}%`), ok: [pcts.indexOf(v.p)] }],
    think: [
      { n: S, unit: 'コイン', hints: [`値札は${v.P}コイン。「${v.p}%引き」は、${v.P}コインから${v.p}%ぶん安くすること`, `${v.P}の${v.p}%は、${v.P}×${rate}`, `${v.P}×${rate}=${off}。${v.P}から${off}を引くと?`] },
      { n: sales, unit: 'コイン', hints: [`1個のねだんは、さっき出した${S}コイン。売れた数は${v.N}個`, `売上は、1個のねだん×個数。${S}×${v.N}`, `${S}×10=${f(S * 10)}。${S}×${b}=${f(S * b)}。たすと?`] },
      { n: gain, unit: 'コイン', hints: [`メモを見よう。1個つくるのに${v.C}コインかかる`, `利益は、売値−かかったお金。${S}−${v.C}`, `${S}−${big}=${S - big}。そこから、あと${rest}を引くと?`] },
    ],
    tell: [play.tell[0], { ...play.tell[1], n: gain }],
  };
  return { quest: q, play: p };
}

// ---- クエスト2　事実と意見・平均 ----
// s=チラシの4文　fact=事実の番号　fix=理由つきに直す文の番号　mark=たしかめられるところ
export const FLYERS = [
  { item: 'メロンパン', s: ['メロンパンは毎朝6時に焼いています。', '世界一おいしいと思います。', '1個160コインです。', 'きっとあなたも好きになるはずです。'], fact: [0, 2], mark: ['毎朝6時', '160コイン'], fix: 1, good: '外はサクサク、中はふんわりなので、おいしいと思います。', why: '外はサクサク、中はふんわりなので', bad: ['とにかく世界一おいしいと思います。', 'ぜったいにおいしいはずです。'] },
  { item: 'チョコパン', s: ['チョコパンは、町でいちばんだと思います。', '1個180コインです。', 'きっと毎日食べたくなるはずです。', '中に板チョコが2まい入っています。'], fact: [1, 3], mark: ['180コイン', '2まい'], fix: 0, good: 'とけたチョコがたっぷりなので、町でいちばんだと思います。', why: 'とけたチョコがたっぷりなので', bad: ['だれが何と言っても、町でいちばんだと思います。', 'いちばんに決まっているはずです。'] },
  { item: 'カレーパン', s: ['カレーパンは、昼の11時に焼きあがります。', 'からさがちょうどいいと思います。', 'きっと行列ができるはずです。', 'じゃがいもが入っています。'], fact: [0, 3], mark: ['昼の11時', 'じゃがいも'], fix: 1, good: 'りんごであまみを足したので、からさがちょうどいいと思います。', why: 'りんごであまみを足したので', bad: ['すごくすごく、からさがちょうどいいと思います。', 'みんなも、ちょうどいいと言うはずです。'] },
  { item: '食パン', s: ['きっと朝が楽しみになるはずです。', '1ふくろに6まい入っています。', 'やさしい味だと思います。', '前の日の夜に生地を作っています。'], fact: [1, 3], mark: ['6まい', '前の日の夜'], fix: 2, good: 'さとうをひかえめにしたので、やさしい味だと思います。', why: 'さとうをひかえめにしたので', bad: ['とってもとっても、やさしい味だと思います。', 'やさしい味のはずです。'] },
];
const DAYS = ['月', '火', '水', '木'];
export const FIRST2 = { set: 0, days: [28, 35, 27] };
const sum = (a) => a.reduce((x, y) => x + y, 0);
function next2(old) {
  for (;;) {
    const set = pick(FLYERS.map((_, i) => i)), avg = pick([20, 24, 25, 30, 32, 35, 40]), n = pick([3, 4]);
    const days = Array.from({ length: n - 1 }, () => avg + pick([-8, -6, -5, -3, -2, 2, 3, 5, 6, 8])); days.push(avg * n - sum(days));
    if (set === old.set || avg === sum(old.days) / old.days.length) continue; // 直前と同じチラシ・同じ平均を出さない
    if (days[n - 1] < 10 || days.includes(avg) || new Set(days).size < n) continue;
    return { set, days };
  }
}
const salesMemo = (v) => `${FLYERS[v.set].item}の売れた数。${v.days.map((d, i) => `${DAYS[i]}曜${d}個`).join('、')}。`;
const memo2 = (v) => ['', '', `売上メモ：${v.days.map((d, i) => `${DAYS[i]}${d}個`).join('、')}`, '', `直す文：「${FLYERS[v.set].s[FLYERS[v.set].fix]}」`];
function build2(quest, play, v) {
  const F = FLYERS[v.set], n = v.days.length, total = sum(v.days), avg = total / n, op = [0, 1, 2, 3].filter((i) => !F.fact.includes(i)), name = (a) => a.map((i) => NO[i]).join('と');
  const b = F.s.map((s, i) => `${NO[i]}「${s}」`), add = v.days.join('+');
  const q = {
    ...quest, read: `チラシの下書き。${b.join('')}売上メモ。「${salesMemo(v)}」`,
    think: [
      { ...quest.think[0], a: name(F.fact) }, { ...quest.think[1], a: name(op) },
      { q: `売上メモの${n}日間、1日平均では何個売れた?`, a: `${avg}個`, note: `${add}=${total}。${total}÷${n}=${avg}。平均は「ぜんぶ合わせて、日数で等しく分けた数」。` },
      { ...quest.think[3], a: `「1日平均${avg}個売れています。」` }, { q: `${NO[F.fix]}を、理由つきの文に直すなら?選択肢から選ぶ。`, a: `「${F.good}」` },
    ],
  };
  const wrongAvg = Math.max(...v.days); // いちばん多い日を平均とまちがえる子がいる
  const p = {
    ...play,
    think: [
      { c: NO, ok: F.fact, b, hints: ['事実は、時計や数えることなどで、たしかめられる文', '「〜と思います」「〜はずです」は、たしかめられない', `${NO[F.fact[0]]}の「${F.mark[0]}」と${NO[F.fact[1]]}の「${F.mark[1]}」は、たしかめられる?`] },
      { c: NO, ok: op, b, hints: ['意見は、書いた人の考えや気持ち', '文の終わりに注目。「〜と思います」「〜はずです」', `事実の${name(F.fact)}をのぞくと、のこりは?`] },
      { c: [`${total}個`, `${avg}個`, `${wrongAvg}個`], ok: [1], hints: ['平均は、ぜんぶ合わせてから、日数で等しく分けた数', `ぜんぶ合わせると、${add}=${total}`, `${total}個を${n}日で分けると、${total}÷${n}=?`] },
      { c: [`「${avg}個も売れて、すごいと思います。」`, `「きっと明日も${avg}個売れるはずです。」`, `「1日平均${avg}個売れています。」`], ok: [2], hints: play.think[3].hints },
      { c: [`「${F.bad[0]}」`, `「${F.good}」`, `「${F.bad[1]}」`], ok: [1], hints: ['理由つきの文には「〜なので」「〜だから」が入る', '3つのうち「〜なので」があるのはどれ?', `「${F.why}」が理由になっている`] },
    ],
    tell: v.set === 0 ? play.tell : [{ any: true, c: TELL[v.set][0] }, { any: true, c: TELL[v.set][1] }],
  };
  return { quest: q, play: p };
}
const TELL = {
  1: [['とけたチョコ', '2まいの板チョコ', 'おやつにぴったりの大きさ'], ['あまくて元気が出る', 'どこを食べてもチョコがある', 'べんきょうのあとに食べやすい']],
  2: [['昼11時の焼きたて', 'ちょうどいいからさ', 'ごろごろのじゃがいも'], ['お昼ごはんにできる', '子どもも食べやすい', 'おなかがいっぱいになる']],
  3: [['6まい入り', 'やさしい味', '前の日から作る生地'], ['家族で分けられる', '毎朝食べてもあきない', 'ふっくら焼きあがる']],
};

// ---- 共通 ----
const KIT = { 't1-q01': { first: FIRST1, next: next1, build: build1, memo: memo1, voice: false }, 't1-q02': { first: FIRST2, next: next2, build: build2, memo: memo2, voice: true }, ...MORE };
export const canVary = (id) => id in KIT;
// 次に遊ぶときの num。old は前に遊んだときの num（台本どおりだったら null）
export const nextNum = (id, old) => (canVary(id) ? KIT[id].next(old ?? KIT[id].first) : null);
// num から、問題一式を作る。voice は、用意してある指令の音声が使えるか（数字を読み上げる音声は、数字を変えると使えない）
export function variant(quest, play, num) {
  const kit = KIT[quest.id];
  if (!kit) return { quest, play, memo: [], num: null, voice: true };
  return { ...(num ? kit.build(quest, play, num) : { quest, play }), memo: kit.memo(num ?? kit.first), num: num ?? kit.first, voice: !num || kit.voice };
}
// 記録から、つぎに遊ぶときの num を決める。初めてなら null
export function numFor(id, log) {
  const mine = log.filter((e) => e.questId === id && e.data?.state);
  const last = mine.at(-1);
  if (!last) return null;
  return last.type === 'quest_clear' ? nextNum(id, last.data.state.num ?? null) : last.data.state.num ?? null;
}
