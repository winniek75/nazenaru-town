// クエスト3〜12の入れ替え。num.k は「考える」の問題ごとに、台本（0）か pools.js の何番目を出すか。ほかの名前は計算に使う数字。
import POOL from './pools.js';

const pick = (a) => a[Math.floor(Math.random() * a.length)], f = (n) => n.toLocaleString('en-US');
const other = (a, old) => pick(a.filter((x) => x !== old)); // 直前と同じものを出さない
const kinds = (id, n, old) => Array.from({ length: n }, (_, i) => { const m = POOL[id]?.[i]?.length ?? 0; return m ? other(Array.from({ length: m + 1 }, (_, j) => j), old?.[i] ?? 0) : 0; });
const take = ({ q, a, note, power, open }) => Object.fromEntries(Object.entries({ power, q, a, open, note }).filter(([, v]) => v != null));
const input = ({ n, unit, c, ok, nums, labels, sum, parts, hints, b }) => Object.fromEntries(Object.entries({ n, unit, c, ok, nums, labels, sum, parts, hints, b }).filter(([, v]) => v != null));
// 問題の入れ替えをまとめて行う。own は、その場で数字から作る問題
function swap(quest, play, v, own = {}, more = {}) {
  const all = quest.think.map((t, i) => own[i] ?? (v.k[i] ? POOL[quest.id][i][v.k[i] - 1] : null));
  return {
    quest: { ...quest, ...(more.read ? { read: more.read } : {}), ...(more.tell ? { tell: more.tell } : {}), think: quest.think.map((t, i) => (all[i] ? take(all[i]) : t)) },
    play: { ...play, think: play.think.map((t, i) => (all[i] ? input(all[i]) : t)), tell: more.told ?? play.tell },
  };
}
const num = (q, a, n, unit, hints, note, power) => ({ q, a, n, unit, hints, note, power });
const zeros = (n) => Array(n).fill(0);

// 3　あと何日ぶんあるかで、船がいいか飛行機がいいかが変わる
const q3 = {
  first: { k: zeros(5), days: 30 }, next: (o) => ({ k: kinds('t1-q03', 5, o.k), days: other([30, 25, 40, 5, 4, 6], o.days) }),
  memo: (v) => ['', '', `店の小麦粉：あと${v.days}日ぶん／船は安くて20日、飛行機はとても高くて2日`, '', ''],
  build(quest, play, v) {
    const ship = v.days > 20, d = v.days;
    return swap(quest, play, v, { 2: { q: `小麦粉は、あと${d}日ぶんある。どうやって運ぶ?`, a: ship ? '船' : '飛行機', c: ['船', '飛行機'], ok: [ship ? 0 : 1],
      hints: ['運び方メモを見よう', '船は20日、飛行機は2日で着く', ship ? `${d}日ぶんあるから、20日かかっても間に合う。安いのは?` : `${d}日ぶんしかない。20日かかると、どうなる?`],
      note: ship ? '間に合うなら、安く運べる船をえらぶ。大きな船は、一度にたくさん運べる。' : '船だと、とちゅうで小麦粉がなくなってしまう。高くても、早く着くほうをえらぶことがある。' } }, { read: quest.read.replace('あと30日ぶん', `あと${d}日ぶん`) });
  },
};
// 4　入れた砂糖の量と、とかす砂糖の量
const q4 = {
  first: { k: zeros(5), put: 250, s: 50 }, next: (o) => ({ k: kinds('t1-q04', 5, o.k), put: other([220, 230, 250, 260, 280], o.put), s: other([30, 40, 50, 60, 80], o.s) }),
  memo: () => ['メモ②：20℃の水100gに、砂糖は約200gとける', '', '', '', ''],
  build: (quest, play, v) => swap(quest, play, v, {
    0: num(`20℃の水100gに砂糖を${v.put}g入れた。とけ残りはおよそ何g?`, `約${v.put - 200}g`, v.put - 200, 'g', ['メモの②を見よう。20℃の水100gにとける砂糖の量は?', `20℃の水100gにとける砂糖は約200g。入れたのは${v.put}g`, `${v.put}−200`]),
    4: num(`砂糖${v.s}gを水100gにとかした。全体の重さは?`, `${100 + v.s}g`, 100 + v.s, 'g', ['とけて見えなくなっても、砂糖はなくなっていない', '全体の重さは、水の重さ+砂糖の重さ', `100+${v.s}`], 'とけて見えなくなっても重さはなくならない'),
  }),
};
// 5　売値・原価・個数
const RENT = 3000;
const q5 = {
  first: { p: 160, c: 90, n: 10 }, next(o) { for (;;) { const v = { p: pick([150, 160, 180, 200]), c: pick([70, 80, 90, 100, 110]), n: pick([10, 20, 30]) }, g = v.p - v.c; if (g >= 40 && g <= 90 && g !== o.p - o.c && v.n !== o.n && v.p !== o.p) return v; } },
  memo: (v) => [`メモ：売値${v.p}コイン／原価${v.c}コイン`, `メモ：売値${v.p}コイン`, `1個の利益は、さっき出した${v.p - v.c}コイン`, `1個の利益は${v.p - v.c}コイン／家賃${f(RENT)}コイン`],
  build(quest, play, v) {
    const g = v.p - v.c, need = Math.ceil(RENT / g), low = need - 1, exact = RENT % g === 0;
    return swap(quest, play, { k: zeros(4) }, {
      0: num('1個売ったときの利益は?', `${g}コイン`, g, 'コイン', [`メモを見よう。売値は${v.p}コイン、原価は${v.c}コイン`, '利益は、売値−原価', `${v.p}−${v.c}`]),
      1: num(`${v.n}個売ったときの売上は?`, `${f(v.p * v.n)}コイン`, v.p * v.n, 'コイン', ['売上は「売れたお金ぜんぶ」', '売上は、売値×個数', `${v.p}×${v.n}`], `売上${f(v.p * v.n)}コインが、ぜんぶ店にのこるわけではない。ここから原価をはらう。`),
      2: num(`${v.n}個売ったときの利益は?`, `${f(g * v.n)}コイン`, g * v.n, 'コイン', ['利益は「原価を引いたのこり」', `1個の利益は${g}コイン。それが${v.n}個ぶん`, `${g}×${v.n}`], `売上は${f(v.p * v.n)}コインでも、利益は${f(g * v.n)}コイン。のこりの${f(v.c * v.n)}コインは、材料などに使ったお金。`),
      3: num(`家賃${f(RENT)}コインを利益ではらうには、少なくとも何個売る?`, `${need}個`, need, '個', [`1個の利益は${g}コイン。${f(RENT)}コインになるまで何個?`, `${f(RENT)}÷${g}${exact ? '' : '。わり切れない'}`, exact ? `${g}×${need / 10}=${f(RENT / 10)}。0を1つふやすと?` : `${low}個で${f(low * g)}コイン。まだ足りない。あと1個売ると?`], exact ? `${need}個で、ちょうど${f(RENT)}コイン` : `${low}個では${f(low * g)}コインで足りない`),
    }, { read: quest.read.replace('160コイン', `${v.p}コイン`).replace('1個90コイン', `1個${v.c}コイン`) });
  },
};
// 6　原価が変わると、値下げしたときの利益が変わる
const q6 = {
  first: { k: zeros(4), c: 90 }, next: (o) => ({ k: kinds('t1-q06', 4, o.k), c: other([90, 80, 85, 75, 70], o.c) }),
  memo: (v) => [`うちのメモ：売値160コイン／原価${v.c}コイン`, `100コインに下げると、1個の利益は${100 - v.c}コイン／家賃${f(RENT)}コイン`, '', ''],
  build(quest, play, v) {
    const g = 100 - v.c, G = 160 - v.c, need = RENT / g, keep = Math.ceil(RENT / G);
    return swap(quest, play, v, {
      0: { q: 'うちも100コインに下げると、1個の利益は?', a: `${g}コイン`, c: [`${G - g}コイン`, `${g}コイン`, `${v.c}コイン`], ok: [1], hints: [`100コインで売っても、原価は${v.c}コインのまま`, '利益は、売値−原価', `100−${v.c}`], note: `160コインなら、1個の利益は${G}コイン。100コインだと${g}コインにへる。`, power: '算数' },
      1: { q: `その利益で家賃${f(RENT)}コインをはらうには、何個売る?`, a: `${need}個`, c: [`${keep}個`, `${need / 10}個`, `${need}個`], ok: [2], hints: [`1個の利益は${g}コイン。家賃は${f(RENT)}コイン`, `${f(RENT)}÷${g}`, `${g}×${need / 10}=${f(RENT / 10)}では足りない。${g}×${need}は?`], note: `160コインのままなら${keep}個`, power: '金融' },
    }, { read: quest.read.replace('原価90コイン', `原価${v.c}コイン`), tell: { ...quest.tell, blanks: [quest.tell.blanks[0], { answer: String(need) }] }, told: [play.tell[0], { n: need }] });
  },
};
// 7　1個のねだん、売れた数、目標
const q7 = {
  first: { k: zeros(5), p: 160, x: 45, goal: 50 }, next: (o) => ({ k: kinds('t1-q07', 5, o.k), p: other([120, 150, 160, 180, 200], o.p), x: other([15, 25, 35, 45], o.x), goal: other([40, 50, 60, 70], o.goal) }),
  memo: (v) => [`売上の表：10個で${f(v.p * 10)}、20個で${f(v.p * 20)}、30個で${f(v.p * 30)}コイン`, `売上の表：10個で${f(v.p * 10)}、20個で${f(v.p * 20)}コイン`, '', `きまり：y=${v.p}×x`, `きまり：y=${v.p}×x`],
  build(quest, play, v) {
    const { p, x, goal } = v, ten = Math.floor(x / 10) * 10, one = x - ten, y = p * goal;
    return swap(quest, play, v, {
      0: { ...quest.think[0], ...play.think[0], hints: ['表を横に見よう。10個→20個→30個', `10個で${f(p * 10)}。20個で${f(p * 20)}。${f(p * 10)}の何倍?`, play.think[0].hints[2]] },
      1: { q: quest.think[1].q, a: `y=${p}×x`, c: [`y=x+${p}`, `y=${p}÷x`, `y=${p}×x`], ok: [2], hints: [`1個ぶんの値段はいくら? ${f(p * 10)}÷10`, `売上は、${p}×個数`, '個数がx、売上がy。かけ算の式になる'] },
      3: num(`${x}個売れたら売上は?`, `${f(p * x)}コイン`, p * x, 'コイン', [`式は y=${p}×x。xに${x}を入れる`, `${p}×${x}`, `${p}×${ten}=${f(p * ten)}。${p}×${one}=${f(p * one)}。たすと?`]),
      4: num(`売上${f(y)}コインを目標にすると、何個焼けばいい?`, `${goal}個`, goal, '個', [`式は y=${p}×x。yが${f(y)}のときのxをさがす`, `${f(y)}÷${p}`, `${p}×${goal / 10}=${f(y / 10)}。だから${p}×${goal}は?`]),
    }, { read: quest.read.replace('1,600', f(p * 10)).replace('3,200', f(p * 20)).replace('4,800', f(p * 30)) });
  },
};
const q8 = { first: { k: zeros(5) }, next: (o) => ({ k: kinds('t1-q08', 5, o.k) }), memo: () => ['', '敬語の表：言う→おっしゃる(相手)・申す(自分)／行く→いらっしゃる(相手)・まいる(自分)／する→なさる(相手)・いたす(自分)', '敬語の表：言う→おっしゃる(相手)・申す(自分)／行く→いらっしゃる(相手)・まいる(自分)／する→なさる(相手)・いたす(自分)', '', ''], build: (q, p, v) => swap(q, p, v) };
// 9　晴れの日と雨の日の記録 [メロンパン, カレーパン]
const REC = [{ sun: [40, 20], rain: [20, 30] }, { sun: [50, 30], rain: [25, 40] }, { sun: [45, 25], rain: [15, 35] }, { sun: [35, 20], rain: [10, 25] }, { sun: [60, 30], rain: [30, 45] }];
export const records = (v) => REC[v.r];
const q9 = {
  first: { k: zeros(4), r: 0 }, next: (o) => ({ k: kinds('t1-q09', 4, o.k), r: other([0, 1, 2, 3, 4], o.r) }),
  memo: (v) => { const { sun, rain } = REC[v.r], t = `記録：晴れ＝メロン${sun[0]}・カレー${sun[1]}／雨＝メロン${rain[0]}・カレー${rain[1]}`; return ['空のメモ：天気は、およそ西から東へ変わる', t, t, '']; },
  build(quest, play, v) {
    const { sun, rain } = REC[v.r], t = `雨の日は、メロンパン${rain[0]}個、カレーパン${rain[1]}個`;
    return swap(quest, play, v, {
      1: { ...quest.think[1], ...play.think[1], hints: [play.think[1].hints[0], t, `${rain[0]}と${rain[1]}、多いのは?`] },
      2: { ...quest.think[2], ...play.think[2], a: `メロンパン${rain[0]}個、カレーパン${rain[1]}個`, nums: rain, hints: [...play.think[2].hints.slice(0, 2), `雨の日の記録は、メロンパン${rain[0]}個、カレーパン${rain[1]}個`] },
    }, { read: quest.read.replace('メロンパン40個、カレーパン20個', `メロンパン${sun[0]}個、カレーパン${sun[1]}個`).replace('メロンパン20個、カレーパン30個', `メロンパン${rain[0]}個、カレーパン${rain[1]}個`) });
  },
};
const q10 = { first: { k: zeros(5) }, next: (o) => ({ k: kinds('t1-q10', 5, o.k) }), memo: () => ['メモ：燃える前の酸素は約21%。火が消えたあとは約17%', 'メモ：火が消えたあと、酸素は約17%にへり、二酸化炭素は約3%にふえた', '', '', ''], build: (q, p, v) => swap(q, p, v) };
// 11　天板のねだんと、1日にふえる数（1個の利益は70コイン）
const q11 = {
  first: { k: zeros(5), cost: 2100, more: 10 }, next(o) { const [days, more] = pick([[2, 10], [3, 10], [4, 10], [2, 15], [2, 20]].filter(([d, m]) => d * m * 70 !== o.cost && d * m * 70 <= 3000)); return { k: kinds('t1-q11', 5, o.k), cost: days * more * 70, more }; },
  memo: (v) => ['', '', `カード：天板${f(v.cost)}コイン。1日に${v.more}個多く焼ける。1個の利益は70コイン`, '町のメモ：税金は、学校、道路、消防など、みんなのために使われる', ''],
  build(quest, play, v) {
    const g = v.more * 70, d = v.cost / g;
    return swap(quest, play, v, { 2: { q: `天板は${f(v.cost)}コイン。1日の利益が${f(g)}コインふえる。何日で、もとがとれる?`, a: `${d}日`, c: [`${d * 10}日`, `${d + 4}日`, `${d}日`], ok: [2], hints: [`1日に${f(g)}コインずつ、もどってくる`, `${f(v.cost)}÷${f(g)}`, `${f(g)}×${d}は?`], note: `${d + 1}日目からは、ふえたぶんが店にのこる。これが「ふやす」の使い方。` } }, { read: quest.read.replace('天板2,100コイン', `天板${f(v.cost)}コイン`).replace('1日に10個', `1日に${v.more}個`) });
  },
};
// 12　ふえる割合と、まつりの費用
const q12 = {
  first: { k: zeros(6), pct: 20, days: 2 }, next: (o) => ({ k: kinds('t1-q12', 6, o.k), pct: other([10, 20, 30, 40, 50], o.pct), days: pick([2, 3, 4]) }),
  memo: (v) => [`計画メモ：チラシで、来る人が${v.pct}%ふえる`, `計画メモ：ふえた人は1人1個買う。1個の利益は70コイン`, '', '', '', ''],
  build(quest, play, v) {
    const n = v.pct, g = n * 70, cost = g * v.days;
    return swap(quest, play, v, {
      0: num(`100人が${n}%ふえると何人?`, `${100 + n}人`, 100 + n, '人', [`カピカピパン男爵「100人の${n}%は、100×${n / 100}で${n}人じゃ。もとの100人に、たすのじゃぞ」`], undefined, '算数'),
      1: num(`ふえた${n}人が1人1個ずつ買うと、1日の利益はいくらふえる?`, `${f(g)}コイン`, g, 'コイン', [`スッカラカン太郎「1個の利益は70コインだカラン。${n}個ぶんだカラン」`], `${f(cost)}÷${f(g)}=${v.days}。まつりの費用${f(cost)}コインは、${v.days}日で取りもどせる。`, '金融'),
    }, { read: quest.read.replace('20%', `${n}%`).replace('2,800コイン', `${f(cost)}コイン`), tell: { ...quest.tell, blanks: [{ answer: String(n) }, { answer: String(v.days) }] }, told: [{ n }, { n: v.days }] });
  },
};
export default Object.fromEntries([q3, q4, q5, q6, q7, q8, q9, q10, q11, q12].map((k, i) => [`t1-q${String(i + 3).padStart(2, '0')}`, { voice: true, ...k }]));
