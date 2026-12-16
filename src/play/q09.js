// クエスト9　テキトー斎先生。学習：記録たんてい　ボス戦：天気を見て仕入れる、お店の経営
import { createStage, createLesson, lights, num, make, pick, mix } from './kit.js';
import { THREE, hero, person, melon, bakery, sky, ground } from './lib.js';
import { sensei, sign } from './foes.js';
import { records } from '../engine/vary-more.js';

const sunny = (b, x, y, z, s = 1) => { b.ball(.3 * s, 0xffc21f, [x, y, z], [1, 1, .5]); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; b.box(.1 * s, .2 * s, .06, 0xff9d2e, [x + Math.sin(a) * .48 * s, y + Math.cos(a) * .48 * s, z], [0, 0, -a], .02, false); } }, rainy = (b, x, y, z, s = 1) => { for (const [a, c, r] of [[-.24, .08, .2], [.02, .18, .27], [.28, .06, .19]]) b.ball(r * s, 0x8fa0c4, [x + a * s, y + c * s, z], [1, 1, .6]); for (const a of [-.22, .02, .26]) b.rope([[x + a * s, y - .15 * s, z], [x + (a - .08) * s, y - .4 * s, z]], .045 * s, .03 * s, 0x2f9bff, false); };
// ---- 学習：記録たんてい ----
// [曜日, 1=晴れ 0=雨, クリームパン, シチュー, 品切れ]
const WEEK = [['月', 1, 38, 12], ['火', 1, 41, 10], ['水', 0, 16, 31], ['木', 1, 36, 14], ['金', 0, 18, 28], ['土', 1, 50, 15, 1], ['日', 0, 15, 34]];
function detective(k) {
  const { V, P, INK, scene } = k; lights(scene, { sky: 0x2f5a6e, hemi: [0xfff3df, 0x4a5a8a, 1.9] }); k.add(k.batch((b) => { b.box(22, 12, .3, 0x3a6f86, [0, 4, -.6], undefined, .05, false); b.box(6.3, 6.1, .2, 0x8a4a2c, [0, 3.15, -.3], undefined, .12); b.box(5.95, 5.75, .1, 0xd9a066, [0, 3.15, -.18], undefined, .06, false); b.box(16, .4, 4, 0x6b3416, [0, -.6, 1], undefined, .05); }));
  const H = hero(); H.root.position.set(1.9, -.4, 1.3); H.root.rotation.y = -.35; scene.add(H.root); const glass = k.batch((b) => { b.add(new THREE.TorusGeometry(.34, .06, 8, 26), P.money, [0, 0, 0]); b.cyl(.06, .06, .5, 0x6b3416, [.3, -.42, 0], [0, 0, .6]); }); glass.position.set(.42, .95, .55); H.root.add(glass);
  const pos = (i) => (i < 4 ? V(-2.1 + i * 1.4, 4.45, 0) : V(-1.4 + (i - 4) * 1.4, 2.5, 0)), cards = WEEK.map((w, i) => { const g = new THREE.Group(); g.add(k.batch((b) => { b.box(1.26, 1.75, .08, CREAM(w), [0, 0, 0], undefined, .06); (w[1] ? sunny : rainy)(b, 0, .36, .1, .78); b.ball(.07, P.jp, [0, .82, .08]); })); g.add(k.at(k.plate(1.2, 1.7, (x) => { k.text(x, w[0], .2, .2, .24, '#1a1233'); k.text(x, `クリーム ${w[2]}`, .6, 1.1, .155, '#b3225f'); k.text(x, `シチュー ${w[3]}`, .6, 1.36, .155, '#1565c9'); if (w[4]) k.text(x, '品切れ', .82, .2, .15, '#d6204e'); }, 260), [0, 0, .06])); g.position.copy(pos(i)); scene.add(g); const ring = k.batch((b) => b.add(new THREE.TorusGeometry(.82, .06, 8, 36), P.jp, [0, 0, .15], undefined, [.85, 1.12, 1]), false); ring.visible = false; g.add(ring); return { g, w, i, on: false, ring, bad: 0 }; });
  function CREAM(w) { return w[1] ? 0xfff7d6 : 0xdfe8ff; } let goal = null, task = null, jump = 0; const clouds = k.batch((b) => rainy(b, 0, 0, 0, 2.2), false); const map = new THREE.Group(); map.visible = false; scene.add(map); map.add(k.batch((b) => { b.box(6, 3.6, .12, 0x8fd06a, [0, 3.2, .25], undefined, .12); for (const [x, c] of [[-2, P.soc], [0, P.jp], [2, P.en]]) { b.box(.8, .55, .4, 0xfff1d6, [x, 2.45, .5], undefined, .06); b.add(new THREE.ConeGeometry(.65, .45, 4), c, [x, 2.95, .5], [0, Math.PI / 4, 0]); } })); map.add(clouds); let cx = -2;
  const find = (list, say, why) => { goal = list; cards.forEach((c) => { c.on = false; c.ring.visible = false; }); k.tell(say); const left = () => k.label('left', `みつけた ${cards.filter((c) => c.on).length}／${list.length}`, V(-1.7, .2, 1.4), 'dark'); left(); return new Promise((f) => { task = f; k.taps(cards.map((c) => ({ pos: () => c.g.position, r: 52, on: () => { if (!task || c.on) return; if (goal.includes(c.i)) { c.on = true; c.ring.visible = true; k.sfx('pick'); jump = .4; left(); if (cards.filter((q) => q.on).length === goal.length) { const g = task; task = null; k.taps([]); k.wait(.4).then(g); } } else { c.bad = .5; k.sfx('miss'); k.tell(why(c.w)); } } }))); }); };
  return {
    async run() {
      k.look({ at: [0, 2.7, 0], w: 6.5, h: 6.4, dir: [0, .06, 1] }, true); map.visible = false; cards.forEach((c) => { c.g.visible = true; }); k.dots(5, 0);
      await find([2, 4, 6], '店のカレンダーに、売れた数の記録がある。まずは「雨の日」を、ぜんぶタップ!', (w) => `${w[0]}曜は、晴れのマーク。雨のマークの日をさがそう。`); k.sfx('right'); k.tell('雨の日は、水・金・日の3日。では、この3日に同じことは何かな? 数字を見くらべよう。'); await k.next(); k.dots(5, 1);
      await k.choose('雨の日に、多く売れているのは?', ['シチュー', 'クリームパン'], 'シチュー', '水曜は、クリーム16、シチュー31。どっちが多い?'); k.tell('どの雨の日も、シチューのほうが多い! 1日だけでなく、何日も見ると「きまり」が見えてくる。'); await k.next(); k.dots(5, 2);
      await find([5], 'つぎは、クリームパンが「品切れ」になった日をさがそう。', (w) => `${w[0]}曜には、品切れのしるしがないよ。右上を見てみよう。`); k.sfx('right'); k.tell('土曜だ! 50個が、ぜんぶ売れてしまった。ほしかったのに、買えなかった人がいたかもしれないね。'); await k.next(); await k.choose('つぎの「晴れの土曜」は、どうする?', ['50個より多く用意する', '10個だけ用意する', '用意しない'], '50個より多く用意する', '50個では足りなかった。記録を生かすなら?'); k.dots(5, 3);
      k.unlabel('left'); cards.forEach((c) => { c.g.visible = false; }); map.visible = true; cx = -2; k.label('w', '西の町', V(-2, 1.75, .8)); k.label('c', '店のある町', V(0, 1.75, .8), 'ok'); k.label('e', '東の町', V(2, 1.75, .8)); k.tell('さいごは天気。いま、雨雲は西の町の上。日本の天気は、およそ西から東へ変わるよ。'); await k.choose('雨雲は、つぎにどこへ来る?', ['店のある町', '西のほうへもどる'], '店のある町', '西から東へ動くよ。西の町の、東どなりは?'); k.sfx('roll'); cx = 0; await k.wait(1.4); k.dots(5, 4); k.tell('来た! 明日は雨になりそう。天気と記録を合わせれば、用意する数が決められる。'); await k.next();
      k.dots(5, 5); k.sfx('win'); jump = 2; k.tell('これで名たんてい! 勘ではなく、記録で決める。テキトー斎先生に、見せてあげよう!'); await k.next('すすむ');
    },
    step(dt) { jump = Math.max(0, jump - dt); H.root.position.y = -.4 + (jump > 0 ? Math.abs(Math.sin(k.time * 9)) * .3 : 0); H.right.rotation.z = -.9; for (const c of cards) { c.bad = Math.max(0, c.bad - dt); c.g.rotation.z = c.bad ? Math.sin(c.bad * 40) * .08 : Math.sin(k.time + c.i) * .012; } clouds.position.x += (cx - clouds.position.x) * Math.min(1, dt * 1.6); clouds.position.y = 4.15 + Math.sin(k.time * 2) * .06; clouds.position.z = .7; },
    auto() { if (!task) return null; const c = cards.find((q) => goal.includes(q.i) && !q.on); return c ? { tap: k.px(c.g.position).slice(0, 2), what: 'card' + goal.length, w: 200 } : null; },
  };
}

// ---- ボス戦：天気を見て仕入れるお店 ----
function manage(k, shell) {
  const { V, P, INK, scene } = k, R = records(shell.v.num); scene.add(k.at(sky(), [4, 11, -30])); scene.add(ground()); const sun = lights(scene, { sky: null, hemi: [0xffe6d2, 0x7a4a9a, 1.6] }); scene.add(k.at(bakery(), [0, 0, -3.8]));
  const foe = sensei(); foe.root.position.set(1.95, 0, -.5); foe.root.rotation.y = -.4; foe.root.scale.setScalar(.92); scene.add(foe.root); const H = hero(); H.root.position.set(-2.1, 0, -.1); H.root.rotation.y = .3; scene.add(H.root);
  const shelf = [-.95, .95].map((x, t) => { const g = new THREE.Group(); g.position.set(x, 0, .5); scene.add(g); g.add(k.batch((b) => { b.box(1.6, .7, 1.1, t ? 0xd9743a : 0x3f7fe0, [0, .35, 0], undefined, .08); b.box(1.7, .1, 1.2, 0xfff1d6, [0, .74, 0], undefined, .04); })); const buns = Array.from({ length: 12 }, (_, i) => { const q = k.batch((b) => { if (t) { b.ball(.2, 0xb9682a, [0, 0, 0], [1.35, .7, .85]); b.ball(.03, 0xffe0a0, [.1, .13, .05], undefined, undefined, false); } else melon(b, [0, 0, 0], .68); }); q.position.set(-.52 + (i % 4) * .35, .92 + Math.floor(i / 8) * .25, -.25 + (Math.floor(i / 4) % 2) * .42); g.add(q); return q; }); return { g, buns }; });
  const rain = Array.from({ length: 60 }, () => { const g = new THREE.Mesh(new THREE.BoxGeometry(.03, .5, .03), new THREE.MeshBasicMaterial({ color: 0x9fd0ff })); g.position.set(k.rnd(-5, 5), k.rnd(0, 8), k.rnd(-2, 4)); g.visible = false; scene.add(g); return g; }), icon = { sun: k.batch((b) => sunny(b, 0, 0, 0, 1.5), false), rain: k.batch((b) => rainy(b, 0, 0, 0, 1.7), false) }; for (const i of Object.values(icon)) { i.position.set(-2.0, 3.55, .2); i.scale.setScalar(.8); i.visible = false; scene.add(i); }
  const guests = Array.from({ length: 12 }, (_, i) => { const g = person(i); g.scale.setScalar(.85); g.visible = false; scene.add(g); return { g, t: -1 }; }); let mode = 'idle', step = 0, sky0 = 'sun', stock = [0, 0], want = [0, 0], set = [20, 20], day = 0, end = null, jump = 0, full = [60, 60];
  const tags = () => ['メロンパン', 'カレーパン'].forEach((n, t) => k.label(`s${t}`, `${n} ${Math.ceil(stock[t])}`, V(t ? .95 : -.95, .35, 1.4), t ? 'hot small' : 'cool small')), weather = (w) => { sky0 = w; icon.sun.visible = w !== 'rain'; icon.rain.visible = w === 'rain'; rain.forEach((r) => { r.visible = w === 'rain'; }); sun.intensity = w === 'rain' ? 1.3 : 2.5; };
  // 数をえらぶ。5個ずつ
  function steppers(label, on) { const rows = ['メロンパン', 'カレーパン'].map((n, t) => { const r = make('div', 'stepper'), b = make('b', '', String(set[t])), ch = (d) => { set[t] = k.clamp(set[t] + d, 0, 120); b.textContent = set[t]; k.sfx('key'); stock[t] = set[t]; tags(); }; const m = k.btn('−', () => ch(-5), ''), p = k.btn('+', () => ch(5), ''); m.setAttribute('aria-label', `${n}をへらす`); p.setAttribute('aria-label', `${n}をふやす`); r.append(make('span', '', n), m, b, p); return r; }); stock = [...set]; tags(); k.panel(...rows, k.btn(label, on, 'go')); }
  async function open(need) { // 1日の営業。need は、その日に買いに来る数
    mode = 'open'; k.panel(); want = need; stock = [...set]; full = stock.map((s) => Math.max(1, s)); const from = [...set]; day = 0; k.sfx('roll'); shell.tip('いらっしゃいませ!'); guests.forEach((g, i) => { g.t = -i * .34; }); await new Promise((f) => { end = f; }); mode = 'result'; stock = from.map((s, t) => Math.max(0, s - need[t])); tags(); return from.map((s, t) => s - need[t]);
  }
  async function business(kind, need, say) {
    weather(kind); const id = k.run; k.look({ at: [0, 1.95, .2], w: 5.6, h: 5.6, dir: [0, .22, 1] });
    for (;;) { mode = 'plan'; shell.tip(say); await new Promise((f) => steppers('店を開ける!', f)); if (id !== k.run) return; const d = await open(need); if (id !== k.run) return; const over = d.filter((x) => x > 0).reduce((a, b) => a + b, 0), less = -d.filter((x) => x < 0).reduce((a, b) => a + b, 0); if (over <= 5 && less <= 5) { k.sfx('right'); jump = 1.5; k.party(V(0, 4, 0), 2); shell.tip(over + less ? `売れ残り${over}個、品切れ${less}個。とても上手!` : '売れ残りも品切れもゼロ! ぴったり!'); await k.wait(2.4); return; } k.sfx('miss'); shell.say(over > less ? 'あまったのう。たぶん、こんなもんじゃ' : '足りんのう。だいたいで、ええじゃろ', 3); shell.tip(`${over ? `売れ残り${over}個。` : ''}${less ? `品切れで、買えなかった人が${less}人。` : ''}記録を見て、決め直そう!　晴れ＝メロン${R.sun[0]}・カレー${R.sun[1]}／雨＝メロン${R.rain[0]}・カレー${R.rain[1]}`); await k.wait(4.6); if (id !== k.run) return; }
  }
  // 「何を何個用意する?」は、数をえらんで答える
  function ask() { mode = 'ask'; weather('rain'); set = [40, 40]; k.ask(step, () => { set = [...R.rain]; after(); }); steppers('これで用意する!', async () => { if (mode !== 'ask') return; mode = 'judge'; const r = await k.submit(set.map(String)); if (r === 'correct') return after(); mode = 'ask'; }); }
  async function after() { const id = k.run, d = await open(R.rain); if (id !== k.run) return; k.sfx('right'); jump = 1.5; k.party(V(0, 4, 0), 2); shell.tip(d.every((x) => x === 0) ? '売れ残りも品切れもゼロ! 記録どおり、ぴったり!' : ''); shell.say('勘より、当たるとは…!', 2.6); await k.wait(2.8); done(); }
  const done = () => { weather('sun'); icon.sun.visible = false; k.unlabel(); mode = 'idle'; k.next(); };
  k.look({ at: [0, 1.9, 0], w: 5.6, h: 5, dir: [0, .22, 1] }, true);
  return {
    foe: () => [foe.root.position.x - .5, 3.15, foe.root.position.z],
    async begin(i) {
      const id = k.run; step = i; mode = 'idle'; guests.forEach((g) => { g.t = -99; g.g.visible = false; }); weather(i === 0 ? 'sun' : 'rain'); stock = [20, 20]; k.look({ at: [0, 1.9, .2], w: 5.6, h: 5.2, dir: [0, .22, 1] }); if (i === 2) return ask();
      await k.paper(); if (id !== k.run) return; if (k.note()) { shell.tip(k.note()); await k.wait(4); } shell.tip('');
      if (i === 0) { set = [20, 20]; shell.say('たぶん、20個ずつでええじゃろ', 5); await business('sun', R.sun, `雨は明日から。きょうは晴れ! 記録では、晴れの日はメロンパン${R.sun[0]}個、カレーパン${R.sun[1]}個。5個ずつ変えて用意しよう`); }
      else if (i === 3) { set = [20, 20]; shell.say('まつり? だいたいで、ええじゃろ', 5); await business('sun', R.sun.map((x) => x * 2), `あさっては晴れで、商店街のまつり。お客さんは、いつもの晴れの日の2倍!（晴れ＝メロン${R.sun[0]}・カレー${R.sun[1]}）`); }
      else { jump = 1; shell.say('ほう、カレーパンとな…', 2); await k.wait(2.2); }
      if (id === k.run) done();
    },
    finale() { mode = 'win'; weather('sun'); k.unlabel(); k.party(V(0, 5, 0), 3); jump = 99; shell.say('数字は、ウソをつかんのじゃな!', 3.4); },
    step(dt) {
      foe.step(k.time, mode === 'win' ? 1 : step / k.count); jump = Math.max(0, jump - dt); H.root.position.y = jump > 0 ? Math.abs(Math.sin(k.time * 8)) * .3 : 0; H.right.rotation.z = jump > 0 ? .2 : -1.1; icon.sun.rotation.z = k.time * .5; icon.rain.position.y = 3.6 + Math.sin(k.time * 2) * .08; for (const r of rain) if (r.visible) { r.position.y -= dt * 11; if (r.position.y < 0) r.position.y = 8; }
      if (mode === 'open' && !shell.panelOpen) { day += dt / 4.6; for (const t of [0, 1]) stock[t] = Math.max(0, set[t] - want[t] * Math.min(1, day)); tags(); if (Math.floor(day * 14) !== Math.floor((day - dt / 4.6) * 14)) k.sfx('coin'); if (day >= 1.06) { const f = end; end = null; f?.(); } }
      guests.forEach((g, i) => { if (g.t < -50) return; g.t += dt; g.g.visible = g.t > 0 && g.t < 3; if (!g.g.visible) return; const x = -4.5 + g.t * 3, s = i % 2 ? .95 : -.95, near = Math.abs(x - s) < .5; g.g.position.set(x, Math.abs(Math.sin(k.time * 11 + i)) * .12, 1.75 + (i % 3) * .28); g.g.rotation.y = near ? Math.PI : 1.4; }); shelf.forEach((s, t) => { const n = Math.ceil(Math.min(1, stock[t] / Math.max(60, full[t])) * 12); s.buns.forEach((b, i) => { b.visible = i < n; }); });
    },
    auto() { const plan = mode === 'ask' ? (window.__bad ? R.sun : R.rain) : mode === 'plan' ? (step === 3 ? R.sun.map((x) => x * 2) : R.sun) : null; if (!plan) return mode === 'open' ? { what: 'open', w: 200 } : null; const t = [0, 1].find((q) => set[q] !== plan[q]); return t == null ? { css: '#panel .go', what: 'ready' } : { css: `#panel .stepper:nth-child(${t + 1}) button:nth-of-type(${set[t] < plan[t] ? 2 : 1})`, what: 'set', w: 40 }; },
  };
}
export const lesson = (o) => createLesson(o, '記録たんてい', detective), stage = (shell) => createStage(shell, manage);
