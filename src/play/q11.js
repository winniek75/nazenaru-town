// クエスト11　おこづかい0秒マン。学習：お店めぐり　ボス戦：カードで進む30日のすごろく（サイコロは使わない）
import { createStage, createLesson, lights, mix, num } from './kit.js';
import { THREE, hero, shop, person } from './lib.js';
import { zero, sign } from './foes.js';

const WAY = [['使う', 0xff4f79], ['ためる', 0x2f9bff], ['ふやす', 0xffd21f], ['わける', 0x19c58a]];
// ---- 学習：お店めぐり ----
const CASE = [[0, 'のどがかわいた。お茶を1本買って、飲む。', 'いま必要なものにお金を出すのが「使う」。'], [1, '来年の旅行のために、今月は使わずにとっておく。', '先のために、とっておくのが「ためる」。'], [2, 'もっとたくさん作れるように、新しい道具を買う。', '道具を買って、あとで利益をふやす。お店の「ふやす」だね。'], [3, '図書館に新しい本が入るように、寄付をする。', 'みんなのためにお金を出すのが「わける」。'], [1, '自転車がパンクしたときのために、少しとっておく。', '「もしも」にそなえるのも「ためる」。'], [0, 'えんぴつがなくなったので、新しいのを買う。', 'いま必要なものを買うのは「使う」。']];
function tour(k) {
  const { V, P, INK, scene } = k; lights(scene, { sky: 0x57c0ff, hemi: [0xffffff, 0x7a8ad0, 1.8], sun: [-5, 10, 8] }); k.add(k.batch((b) => { b.box(30, .4, 12, 0x8fd06a, [0, -.22, 0], undefined, .05); b.box(8, .1, 1.6, 0xf0d49a, [0, 0, .9], undefined, .05); b.box(1.4, .1, 6, 0xf0d49a, [0, .005, 0], undefined, .05); for (const [x, y] of [[-3, 6.4], [2.6, 7]]) for (const [a, c, r] of [[0, 0, .6], [.7, .1, .45], [-.7, .05, .45]]) b.ball(r, 0xffffff, [x + a, y + c, -6], [1, .7, .5], undefined, false); }));
  const at4 = [[-1.75, -1.9], [1.75, -1.9], [-1.75, 2.5], [1.75, 2.5]], houses = WAY.map(([n, c], i) => { const g = k.batch((b) => { b.box(1.5, 1.2, 1.1, 0xfff1d6, [0, .6, 0], undefined, .08); b.add(new THREE.ConeGeometry(1.28, .85, 4), c, [0, 1.62, 0], [0, Math.PI / 4, 0]); b.box(.42, .7, .08, INK, [0, .36, .55], undefined, .06); if (i === 0) { b.box(.4, .5, .16, P.jp, [.5, .9, .6], undefined, .06); b.add(new THREE.TorusGeometry(.12, .03, 6, 14, Math.PI), INK, [.5, 1.15, .6]); } else if (i === 1) { b.ball(.24, 0xff9db0, [.5, .9, .6], [1.2, .9, .8]); b.ball(.08, 0xffc2d0, [.5, .88, .8]); } else if (i === 2) { for (let j = 0; j < 3; j++) b.cyl(.13, .13, .1 + j * .14, P.money, [.3 + j * .2, .75 + j * .07, .6]); } else { b.ball(.15, P.jp, [.43, .95, .6]); b.ball(.15, P.jp, [.6, .95, .6]); b.add(new THREE.ConeGeometry(.21, .3, 12), P.jp, [.515, .78, .6], [Math.PI, 0, 0]); } }); g.position.set(at4[i][0], 0, at4[i][1]); scene.add(g); return g; });
  const H = hero(); H.root.scale.setScalar(.72); scene.add(H.root); const coin = k.batch((b) => { b.cyl(.26, .26, .09, 0xffc21f, [0, 0, 0], [Math.PI / 2, 0, 0]); b.cyl(.17, .17, .11, 0xffe27a, [0, 0, 0], [Math.PI / 2, 0, 0], false); }); scene.add(coin); let goal = -1, task = null, p = V(0, 0, .9), to = p.clone(), jump = 0, bounce = [0, 0, 0, 0];
  return {
    async run() {
      k.look({ at: [0, .9, .3], w: 5.9, h: 5.8, dir: [0, .62, 1] }, true); const list = [CASE[0], CASE[1], CASE[2], CASE[3], ...mix(CASE.slice(4))]; k.dots(list.length, 0); WAY.forEach(([n], i) => k.label(`w${i}`, n, V(at4[i][0], 2.35, at4[i][1]), ['hot', 'cool', 'ok', ''][i])); k.tell('お金の使い道は4つ。「使う」「ためる」「ふやす」「わける」。コインを、合うお店へとどけよう!'); await k.next('はじめる');
      for (let i = 0; i < list.length; i++) { const [w, s, why] = list[i]; goal = w; p.set(0, 0, .9); to.copy(p); k.tell(s); k.taps(houses.map((h, j) => ({ pos: V(at4[j][0], .9, at4[j][1]), r: 66, on: () => { if (!task) return; if (j === goal) { const f = task; task = null; to.set(at4[j][0] * .62, 0, at4[j][1] + (j < 2 ? 1.1 : -.9)); k.wait(.75).then(() => { bounce[j] = .6; k.sfx('coin'); k.puff(V(at4[j][0], 2, at4[j][1]), 5, .7); f(); }); } else { k.sfx('miss'); bounce[j] = .2; k.tell(`「${WAY[j][0]}」かな? ${s} これは、だれのため? いつのため?`); } } }))); await new Promise((f) => { task = f; }); k.taps([]); jump = .6; k.sfx('right'); k.tell(why); k.dots(list.length, i + 1); await k.next(); }
      k.sfx('win'); jump = 2; k.tell('4つとも、大切な使い道。ぜんぶを1つに使わず、わけて考えるのがコツだよ。さあ、30日のすごろくだ!'); await k.next('すすむ');
    },
    step(dt) { const d = to.clone().sub(p), l = d.length(); if (l > .03) { p.addScaledVector(d, Math.min(1, dt * 4.2 / l)); H.root.rotation.y = Math.atan2(d.x, d.z); } else H.root.rotation.y = 0; jump = Math.max(0, jump - dt); H.root.position.set(p.x, l > .03 ? Math.abs(Math.sin(k.time * 12)) * .1 : jump > 0 ? Math.abs(Math.sin(k.time * 9)) * .3 : 0, p.z); H.right.rotation.z = -.2; coin.position.set(p.x + .1, 1.95 + Math.sin(k.time * 4) * .05, p.z); coin.rotation.y = k.time * 3; coin.visible = !!task || l > .03; houses.forEach((h, i) => { bounce[i] = Math.max(0, bounce[i] - dt); h.scale.y = 1 + Math.sin(bounce[i] * 20) * bounce[i] * .25; }); },
    auto: () => (task ? { tap: k.px(V(at4[goal][0], .9, at4[goal][1])).slice(0, 2), what: 'shop' + goal, w: 400 } : null),
  };
}

// ---- ボス戦：30日すごろく ----
// マスの種類　買:使う　修:ためる　板:ふやす　花:わける　売:売上がふえる　問:問題　空:何もない
const BOARD = '売買売花売問買売修売花問売板買売花問買売売修売問花売買売花問';
const INFO = { 売: [0xffd21f, '売上'], 買: [0xff4f79, '買い物'], 修: [0x2f9bff, '故障'], 板: [0xff9d2e, '道具'], 花: [0x19c58a, '花だん'], 問: [0xb46bff, '問題'] };
function sugoroku(k, shell) {
  const { V, P, INK, scene } = k, kit = shell.v.num; lights(scene, { sky: 0x2a2468, hemi: [0xfff0ff, 0x5a4a9a, 1.9], sun: [-5, 12, 7], size: 9 });
  const spot = (n) => { const i = n - 1, r = Math.floor(i / 6), c = i % 6; return V((r % 2 ? 5 - c : c) * 1.12 - 2.8, 0, 2.35 - r * 1.2); }, START = V(-2.8, 0, 3.55);
  k.add(k.batch((b) => { b.box(7.4, .4, 7.6, 0x55246f, [0, -.3, .35], undefined, .25); b.box(7.0, .1, 7.2, 0x7a4aa8, [0, -.1, .35], undefined, .2, false); for (let n = 1; n < 30; n++) { const p = spot(n), q = spot(n + 1), m = p.clone().add(q).multiplyScalar(.5); b.box(Math.abs(p.x - q.x) + .25, .05, Math.abs(p.z - q.z) + .25, 0xfff1d6, [m.x, -.02, m.z], undefined, .02, false); } for (let i = 0; i < 12; i++) b.ball(.1, [P.money, P.jp, P.math][i % 3], [-6 + (i * 5.1) % 12, (i * 1.7) % 6, -7], undefined, undefined, false); b.cyl(.5, .5, .1, 0xffffff, [START.x, 0, START.z]); }));
  const tiles = [...BOARD].map((t, i) => { const p = spot(i + 1), [c] = INFO[t], g = k.batch((b) => { b.box(.96, .16, 1.0, c, [0, .05, 0], undefined, .1); if (t === '売') { b.cyl(.2, .2, .08, 0xffe27a, [.0, .2, -.12]); b.cyl(.2, .2, .08, 0xffc21f, [.05, .28, -.12]); } else if (t === '買') { b.box(.36, .34, .2, 0xfff1d6, [0, .32, -.1], undefined, .05); b.add(new THREE.TorusGeometry(.1, .03, 6, 12, Math.PI), INK, [0, .49, -.1]); } else if (t === '修') { b.cyl(.05, .05, .5, 0xd8deee, [0, .3, -.1], [0, 0, .6]); b.ball(.12, 0xd8deee, [-.16, .5, -.1]); } else if (t === '板') { b.box(.6, .07, .42, INK, [0, .22, -.1], undefined, .03); for (const x of [-.15, .15]) b.ball(.11, 0xe09a3c, [x, .3, -.1], [1, .6, 1]); } else if (t === '花') { b.cyl(.03, .03, .3, 0x1d8a60, [0, .26, -.1]); for (let j = 0; j < 5; j++) { const a = j / 5 * 6.28; b.ball(.08, 0xffffff, [Math.sin(a) * .11, .45 + Math.cos(a) * .11, -.1]); } b.ball(.07, P.money, [0, .45, -.05]); } else b.ball(.22, 0xfff1d6, [0, .32, -.1]); }); if (t === '問') g.add(k.at(k.plate(.4, .4, (x) => k.text(x, '?', .2, .21, .36, '#b3225f')), [0, .34, .13])); g.add(k.at(k.plate(.4, .22, (x) => k.text(x, String(i + 1), .2, .12, .19, '#1a1233', '#fff1d6')), [-.25, .145, .37], [-Math.PI / 2, 0, 0])); g.position.copy(p); scene.add(g); return { g, t, p, n: i + 1 }; });
  const H = hero(); H.root.scale.setScalar(.5); scene.add(H.root); const foe = zero(); foe.root.scale.setScalar(.5); scene.add(foe.root);
  let mode = 'idle', step = 0, here = 0, his = 0, hop = null, purse = [0, 0, 0, 0], gain = 0, helped = 0, fp = START.clone(), jump = 0; const hand = [1, 2, 3];
  const make = k.make, wallet = () => { const box = make('div', 'wallet'); WAY.forEach(([n, c], i) => { const e = make('span', '', n), b = make('b', '', num(purse[i])); e.style.background = '#' + new THREE.Color(c).getHexString(); e.append(b); box.append(e); }); return box; };
  const place = () => (here ? spot(here) : START.clone()), stopAt = () => Math.min(30, (step + 1) * 6);
  // 1マス進むごとに、つぎへ
  async function walk(n, who) { for (let i = 0; i < n; i++) { if (who === 'me') { const a = place(); here++; hop = { a, b: place(), t: 0 }; k.sfx('key'); await k.wait(.27); hop = null; } } }
  async function land() {
    const t = BOARD[here - 1], pay = (i, n) => { const a = Math.min(purse[i], n); purse[i] -= a; return a; }; let s = '';
    if (t === '売') { const v = 200 + gain; purse[0] += v; s = gain ? `売上アップ! 天板のおかげで、いつもより多い。+${num(v)}コイン` : `パンがよく売れた! +${num(v)}コイン`; k.sfx('coin'); jump = .6; }
    else if (t === '買') { const a = pay(0, 200); s = a === 200 ? '店の新しいふきんを買った。「使う」から−200コイン' : '買いたい物があるけれど、「使う」のお金が足りない。つぎまで、がまんしよう'; k.sfx('pick'); }
    else if (t === '修') { const a = pay(1, 500); if (a === 500) { s = 'かまが故障! でも「ためる」から500コイン出して、すぐ直せた!'; k.sfx('right'); jump = .8; } else { helped++; purse[1] += 0; s = 'かまが故障! 「ためる」が足りない…。商店街のみんなが、助けてくれた。つぎは、そなえておこう'; k.sfx('miss'); shell.shake(); } }
    else if (t === '板') { if (purse[2] >= kit.cost) { purse[2] -= kit.cost; gain = 300; s = `「ふやす」で新しい天板を買った! これから、売上のマスで+300コイン多くもらえる`; k.sfx('win'); jump = 1; } else if (purse[2] > 0) { const v = purse[2]; purse[2] = 0; gain = Math.max(50, Math.round(v * .1 / 50) * 50); s = `「ふやす」の${num(v)}コインで、小さな道具を買った! 売上のマスで+${gain}コイン多くもらえる`; k.sfx('right'); jump = .8; } else { s = '新しい天板がほしいけれど、「ふやす」のお金がない。いまの道具でがんばろう'; k.sfx('miss'); } }
    else if (t === '花') { const a = pay(3, 100); s = a === 100 ? '花だんに100コイン寄付した。町がきれいになって、人がふえた! +50コイン' : '花だんの前を通った。「わける」のお金があれば、寄付できたね'; if (a === 100) { purse[0] += 50; k.sfx('pick'); jump = .5; } }
    else return; shell.tip(s); cards(true); await k.wait(3.1); shell.tip('');
  }
  function cards(off) { const left = stopAt() - here, row = make('div', 'cards'); hand.forEach((n) => { const b = k.btn('', () => play(n), 'card3 num'); b.append(make('b', '', `${n}`), document.createTextNode('マス')); b.disabled = off || n > left; row.append(b); }); k.panel(wallet(), row); }
  async function play(n) { if (mode !== 'move') return; mode = 'walk'; cards(true); foe.dash(1); await walk(n, 'me'); await land(); if (here >= stopAt()) { foe.dash(0); shell.say(['もう使っちゃった! 早いだろ!', 'えっ、ためてたのか…', '道具って、あとから効くんだな', '税金って、消防車にもなるのか', 'わけるのも、かっこいいかも'][step], 2.6); k.sfx('right'); await k.wait(1.4); const f = end; end = null; f?.(); return; } mode = 'move'; cards(); }
  let end = null; const top = () => ({ at: [0, .3, .5], w: 7.3, h: 8, dir: [0, 1.35, 1] }); k.look(top(), true); H.root.position.copy(START);
  return {
    foe: () => [foe.root.position.x, foe.root.position.y + 1.6, foe.root.position.z],
    async begin(i) {
      const id = k.run; step = i; mode = 'idle'; here = i * 6; his = Math.min(30, here + 3); hop = null; k.look(top()); await k.paper(); if (id !== k.run) return;
      if (i === 0 || purse.every((x) => x === 0)) { const a = shell.given(0); purse = (a ?? ['750', '750', '750', '750']).map(Number); if (i > 2 && !gain) gain = 50; }
      if (k.note() && i > 0) { shell.tip(k.note()); await k.wait(4.2); if (id !== k.run) return; } his = Math.min(30, stopAt() - 1); foe.dash(1); if (i === 0) shell.say('おれは、ぜんぶ使ってダッシュだ!', 3);
      mode = 'move'; shell.tip('カードをえらんで進もう。止まるマスを、よく見て!'); cards(); await new Promise((f) => { end = f; }); if (id !== k.run) return; k.panel(); if (i === k.count - 1) { k.party(V(0, 4, 0), 3); jump = 2; shell.tip(`30日、走りきった! のこったお金は、ぜんぶで${num(purse.reduce((a, b) => a + b, 0))}コイン`); await k.wait(3.6); } mode = 'idle'; k.next();
    },
    finale() { mode = 'win'; k.panel(); jump = 99; k.party(V(0, 4, 0), 3); shell.say('か、考えてから使うだと…?', 3.4); },
    step(dt) {
      jump = Math.max(0, jump - dt); if (hop) { hop.t = Math.min(1, hop.t + dt / .25); H.root.position.lerpVectors(hop.a, hop.b, hop.t); H.root.position.y = .15 + Math.sin(hop.t * Math.PI) * .6; H.root.rotation.y = Math.atan2(hop.b.x - hop.a.x, hop.b.z - hop.a.z); } else { const p = place(); H.root.position.set(p.x, .15 + (jump > 0 ? Math.abs(Math.sin(k.time * 9)) * .35 : 0), p.z + .12); H.root.rotation.y = 0; } H.right.rotation.z = jump > 0 ? .2 : -1.1;
      const q = his ? spot(Math.max(1, his)) : START, d = q.clone().add(V(.1, 0, -.15)).sub(fp), l = d.length(); if (l > .05) fp.addScaledVector(d, Math.min(1, dt * 3 / l)); foe.step(k.time, mode === 'win' ? 1 : 0); foe.root.position.set(fp.x, .42, fp.z); foe.root.rotation.y = l > .05 ? Math.atan2(d.x, d.z) : .2;
      const go = mode === 'move'; tiles.forEach((t) => { const on = go && hand.some((n) => here + n === t.n && here + n <= stopAt()); t.g.position.y = on ? .08 + Math.abs(Math.sin(k.time * 4)) * .14 : 0; if (on) k.label(`t${t.n - here}`, INFO[t.t][1], () => t.p.clone().add(V(0, .95, 0)), 'small'); }); if (!go) k.unlabel('t*'); else for (const n of hand) if (here + n > stopAt()) k.unlabel(`t${n}`);
    },
    auto: () => (mode === 'move' ? { css: `.cards button:nth-child(${Math.min(stopAt() - here, 1 + (here % 2))})`, what: 'move', w: 300 } : null),
  };
}
export const lesson = (o) => createLesson(o, 'お店めぐり', tour), stage = (shell) => createStage(shell, sugoroku);
