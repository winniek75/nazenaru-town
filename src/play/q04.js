// クエスト4　さとう山ジャリ男。学習：とかす実験室　ボス戦：タイミングよくまぜる、リズムゲーム
import { createStage, createLesson, lights, pick, num } from './kit.js';
import { THREE, hero } from './lib.js';
import { sugar, sign } from './foes.js';

const glassMat = new THREE.MeshBasicMaterial({ color: 0xdff4ff, transparent: true, opacity: .14, depthWrite: false, side: THREE.DoubleSide }), waterMat = (c, o = .42) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false });
// ---- 学習：とかす実験室 ----
// 水100gにとける量（約）。砂糖：20℃ 200g、40℃ 235g、60℃ 287g　食塩：どの温度でも 36g
const CAP = { 砂糖: { 20: 200, 40: 235, 60: 287 }, 食塩: { 20: 36, 40: 36, 60: 37 } };
function dissolve(k) {
  const { V, P, INK, scene } = k; lights(scene, { sky: 0x2b6f86, hemi: [0xeafcff, 0x3a6a8a, 1.9] });
  k.add(k.batch((b) => { b.box(16, 8, .3, 0x358a9f, [0, 4, -3], undefined, .05, false); for (let i = -4; i < 5; i++) b.box(.08, 8, .05, 0x2b7a90, [i * 1.8, 4, -2.83], undefined, .01, false); b.box(14, .4, 5, 0xd9a066, [0, -.2, 0], undefined, .1); b.box(5, .16, .8, 0x8a5a34, [0, 4.6, -2.5], undefined, .04); for (let i = 0; i < 6; i++) { const c = [P.jp, P.money, P.sci, P.en, P.soc, P.math][i]; b.cyl(.2, .27, .6, c, [-1.9 + i * .76, 4.98, -2.5]); b.cyl(.1, .1, .22, 0xffffff, [-1.9 + i * .76, 5.36, -2.5]); } }));
  const H = hero(); H.root.position.set(-1.95, 0, -.5); H.root.rotation.y = .35; H.root.scale.setScalar(1.05); scene.add(H.root);
  const bk = new THREE.Group(); bk.position.set(.75, .55, 0); scene.add(bk); bk.add(k.batch((b) => { b.add(new THREE.TorusGeometry(1.15, .05, 8, 40), 0xffffff, [0, 2.7, 0], [Math.PI / 2, 0, 0]); b.cyl(1.15, 1.15, .08, 0xcfeaf5, [0, .02, 0]); for (let i = 1; i < 5; i++) b.box(.3, .035, .02, 0xffffff, [.35, i * .5, 1.12], undefined, .01, false); }, false)); const shell = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 2.7, 40, 1, true), glassMat); shell.position.y = 1.36; shell.renderOrder = 3; bk.add(shell);
  const water = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 1, 40), waterMat(0x4fb8ff, .32)); water.renderOrder = 2; bk.add(water); const burner = k.add(k.batch((b) => { b.cyl(.9, 1.1, .4, 0x55606f, [.75, .22, 0]); b.cyl(.6, .6, .1, INK, [.75, .45, 0]); })), flame = k.add(k.batch((b) => { for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; b.add(new THREE.ConeGeometry(.1, .36, 8), i % 2 ? P.soc : P.money, [.75 + Math.sin(a) * .5, .55, Math.cos(a) * .5]); } }, false));
  const pile = k.batch((b) => { for (let i = 0; i < 60; i++) { const a = i * 2.4, r = Math.sqrt(i / 60) * .95; b.box(.2, .2, .2, i % 3 ? 0xffffff : 0xe9dcff, [Math.sin(a) * r, .1 + (1 - r) * .55, Math.cos(a) * r], [a, a, 0], .03, i % 3 === 0); } }); pile.position.y = .06; bk.add(pile);
  const drops = Array.from({ length: 16 }, () => { const g = k.batch((b) => b.box(.15, .15, .15, 0xffffff, [0, 0, 0], undefined, .03)); g.visible = false; scene.add(g); return { g, t: 9 }; });
  let kind = '砂糖', w = 50, T = 20, put = 0, lvl = .5, left = 0, task = null, hopT = 0, taps = null;
  const cap = () => Math.floor(CAP[kind][T] * w / 100), rest = () => Math.max(0, put - cap()), tags = () => { k.label('w', `水 ${w}g・${T}℃`, V(2.25, 3.15, .4), 'cool'); k.label('s', `入れた${kind} ${put}g`, V(-.75, 3.6, .4)); if (rest() > 0) k.label('r', 'とけ残り!', V(.75, 1.25, 1.3), 'hot'); else k.unlabel('r'); };
  const fall = () => { drops.forEach((d, i) => { d.t = -i * .03; d.x = .75 + k.rnd(-.5, .5); d.z = k.rnd(-.4, .4); }); k.sfx('key'); hopT = .4; };
  const bar = (list) => k.panel(...list.map(([label, on, cls]) => k.btn(label, on, cls ?? 'go'))), until = (f) => new Promise((ok) => { task = () => { if (f()) { task = null; taps = null; k.panel(); ok(); } }; task(); });
  const reset = (a, b, c, d) => { kind = a; w = b; T = c; put = d; tags(); };
  return {
    async run() {
      k.look({ at: [.1, 2.15, 0], w: 5.4, h: 4.9, dir: [0, .22, 1] }, true); k.dots(5, 0); reset('砂糖', 50, 20, 0); k.tell('20℃の水が50g。砂糖を30gずつ入れて、とけ残りが出るまで、ためしてみよう!');
      taps = () => '#panel .go'; bar([['砂糖を30g入れる', () => { if (!task) return; put += 30; fall(); tags(); task(); }]]); await until(() => rest() > 0);
      k.sfx('miss'); k.tell(`${put}g入れたら、とけ残りが出た! 20℃の水50gにとける砂糖は、約100gまで。とける量には「限り」があるんだ。`); await k.next(); await k.choose(`入れた砂糖は${put}g。とけたのは100g。とけ残りは何g?`, [20, 100, put + 100], 20, `入れた${put}gから、とけた100gをひくと?`); k.dots(5, 1);
      k.tell('とけ残りをなくしたい! まずは、水をあたためてみよう。'); bar([['20℃あたためる', () => { if (T >= 60) return; T += 20; k.sfx('toss'); tags(); task?.(); }]]); await until(() => rest() === 0); k.sfx('right'); k.tell(`${T}℃で、ぜんぶとけた! 砂糖は、温度を上げると、とける量が大きくふえるよ。`); await k.next(); k.dots(5, 2);
      reset('砂糖', 50, 20, 120); k.tell('20℃にもどしたら、また20gのとけ残り。こんどは温度をそのままにして、水をふやしてみよう。'); bar([['水を50gふやす', () => { if (w >= 100) return; w += 50; k.sfx('toss'); tags(); task?.(); }]]); await until(() => rest() === 0); k.sfx('right'); k.tell('水を2倍にしたら、とける量も2倍。これでも、とけ残りをなくせるね!'); await k.next(); k.dots(5, 3);
      reset('食塩', 50, 20, 27); k.tell('つぎは「食塩」。50gの水に27g入れたら、とけ残った。あたためる? 水をふやす? すきなほうをためしてみよう。'); let hot = 0; taps = () => (hot ? '#panel .go:nth-child(2)' : '#panel .go'); bar([['20℃あたためる', () => { if (T >= 60) { k.tell('60℃にしても、とけ残ったまま。食塩は、温度を上げても、とける量がほとんどふえないんだ。水をふやしてみよう。'); hot = 2; return; } T += 20; hot = 1; k.sfx('toss'); tags(); k.tell(`${T}℃にしたけど、あまり変わらない…。`); }], ['水を50gふやす', () => { if (w >= 100) return; w += 50; k.sfx('toss'); tags(); task?.(); }]]); await until(() => rest() === 0); k.sfx('right'); k.tell('とけた! 食塩は「水をふやす」がきく。砂糖と食塩で、とけ方がちがうんだね。'); await k.next(); k.dots(5, 4);
      reset('砂糖', 100, 20, 40); k.tell('さいごは重さ。100gの水に砂糖を40gとかした。とけて見えなくなったけど…'); await k.choose('全体の重さは何g?', [140, 100, 60], 140, '砂糖は、見えなくなっても、なくなっていないよ。水100gと砂糖40gを?'); k.dots(5, 5); k.sfx('win'); hopT = 2; k.tell('140g! とけて見えなくなっても、重さはなくならない。これで準備ばっちり!'); await k.next('すすむ');
    },
    step(dt) {
      hopT = Math.max(0, hopT - dt); H.root.position.y = hopT > 0 ? Math.abs(Math.sin(k.time * 9)) * .25 : 0; H.right.rotation.z = hopT > 0 ? .3 : -.6; lvl += (w / 100 * 1.6 - lvl) * Math.min(1, dt * 3); water.scale.y = lvl; water.position.y = .06 + lvl / 2; const m = rest() / (kind === '食塩' ? 14 : 45); left += (m - left) * Math.min(1, dt * 2.6); pile.visible = left > .01; pile.scale.set(.8 + left * .2, Math.max(.05, .5 + left * 1.8), .8 + left * .2);
      flame.visible = T > 20; flame.scale.y = 1 + Math.sin(k.time * 17) * .18; flame.position.y = -.18 * (flame.scale.y - 1); for (const d of drops) { d.t += dt; d.g.visible = d.t > 0 && d.t < .55; if (d.g.visible) d.g.position.set(d.x, 4.2 - d.t * d.t * 9.5, d.z); }
    },
    auto: () => (task && !k.$('panel').hidden ? { css: taps?.() ?? '#panel .go', what: kind + T + w, w: 350 } : null),
  };
}

// ---- ボス戦：まぜまぜリズム ----
// スプーンが、光るつぶの上に来たときに「まぜる!」。のこったつぶは、もう一周すれば何度でもねらえる
const BEAT = [[0, 2, 4, 6], [0, 2, 4, 5, 6], [0, 1, 3, 4, 6, 7], [0, 3, 4, 6, 7, 8, 10], [0, 1, 2, 4, 6, 7, 8, 10]], DIV = [8, 8, 8, 12, 12];
function stir(k, shell) {
  const { V, P, INK, scene } = k; lights(scene, { sky: 0x7a3796, hemi: [0xffe9f5, 0x6a3a8a, 1.9], sun: [-4, 10, 6] });
  const R = 2.35, cup = k.add(k.batch((b) => { b.cyl(3.4, 3.1, .3, 0xffc1d8, [0, -.15, 0]); b.add(new THREE.TorusGeometry(3.15, .12, 10, 60), 0xffffff, [0, 1.5, 0], [Math.PI / 2, 0, 0]); b.box(40, .4, 40, 0x55246f, [0, -.7, 0], undefined, .02, false); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + .3; b.ball(.5, [P.jp, P.money, P.math][i % 3], [Math.sin(a) * 6.2, -.1, Math.cos(a) * 6.2], [1, .8, 1]); } }));
  const side = new THREE.Mesh(new THREE.CylinderGeometry(3.15, 3.0, 1.6, 60, 1, true), glassMat); side.position.y = .75; side.renderOrder = 3; scene.add(side); const syrup = new THREE.Mesh(new THREE.CylinderGeometry(3.05, 2.95, .9, 60), waterMat(0xff8fc0, .5)); syrup.position.y = .5; syrup.renderOrder = 2; scene.add(syrup);
  const foe = sugar(); scene.add(foe.root); const H = hero(); H.root.scale.setScalar(.62); scene.add(H.root); const spoon = k.add(k.batch((b) => { b.cyl(.07, .07, 2.6, 0xd8deee, [0, 1.5, 0]); b.ball(.34, 0xd8deee, [0, .2, 0], [1, 1.3, .4]); b.ball(.14, P.money, [0, 2.85, 0]); }));
  const ring = new THREE.Mesh(new THREE.RingGeometry(R - .06, R + .06, 80), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .65 })); ring.rotation.x = -Math.PI / 2; ring.position.y = 1.0; ring.renderOrder = 4; scene.add(ring);
  let notes = [], ang = 0, speed = 1.5, on = false, step = 0, hit = 0, combo = 0, shrink = 0, swing = 0, end = null, won = false;
  const at = (a, r, y) => V(Math.sin(a) * r, y, Math.cos(a) * r), clear = () => { notes.forEach((n) => k.drop(n.g)); notes = []; }, gap = (a, b) => { let d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
  const lay = (i) => { clear(); notes = BEAT[i % 5].map((b) => { const a = b / DIV[i % 5] * Math.PI * 2 + .6, g = k.batch((q) => { q.add(new THREE.OctahedronGeometry(.3), P.money, [0, 0, 0], undefined, [1, 1.25, 1]); q.ball(.1, 0xffffff, [-.07, .12, .16], undefined, undefined, false); }, false); g.position.copy(at(a, R, 1.15)); scene.add(g); return { a, g, off: 0 }; }); };
  function beat() {
    if (!on) return; swing = .22; const live = notes.filter((n) => !n.off), n = live.sort((a, b) => Math.abs(gap(a.a, ang)) - Math.abs(gap(b.a, ang)))[0]; if (!n) return; const d = Math.abs(gap(n.a, ang));
    if (d < .34) { n.off = 1; combo++; hit++; k.sfx(d < .15 ? 'pick' : 'key'); k.puff(n.g.position.clone(), 5, .8); shell.tip(d < .15 ? `ぴったり!　${combo}れんぞく` : `いいね!　${combo}れんぞく`); foe.root.scale.setScalar(.92); if (live.length === 1) { on = false; k.panel(); const f = end; end = null; f?.(); } }
    else { combo = 0; k.sfx('miss'); shell.tip('光るつぶの上に来たときに、まぜよう。もう一周まわるよ'); }
  }
  async function play(i) { lay(i); hit = combo = 0; speed = [1.25, 1.35, 1.45, 1.3, 1.4][i % 5]; ang = -.4; on = true; k.look({ at: [0, .9, 0], w: 7.2, h: 6.2, dir: [0, 1.0, 1] }); const b = k.btn('まぜる!', () => {}, 'go'); b.addEventListener('pointerdown', (e) => { e.preventDefault(); beat(); }); b.addEventListener('click', (e) => { if (e.detail === 0) beat(); }); b.style.minHeight = '84px'; k.panel(b); k.onKey = (e) => { if (e.code === 'Space' && !e.repeat) { e.preventDefault(); beat(); } }; k.onDown = beat; shell.tip('スプーンが光るつぶに重なったら、「まぜる!」'); await new Promise((f) => { end = f; }); }
  k.look({ at: [0, 1.1, 0], w: 6.8, h: 6, dir: [0, .75, 1] }, true);
  return {
    foe: () => [0, foe.root.position.y + 2.6 * (1 - shrink * .6), .2],
    async begin(i) {
      step = i; clear(); on = false; const id = k.run; shrink = i / k.count; k.look({ at: [0, 1.1, 0], w: 6.8, h: 6, dir: [0, .75, 1] }); await k.paper(); if (id !== k.run) return; const note = k.note(i); if (note) { shell.tip(note); await k.wait(4.2); }
      await play(i); if (id !== k.run) return; shell.shake(); k.sfx('smash'); shrink = (i + 1) / k.count; k.puff(V(0, 1.5, 1), 14, 1.6); shell.tip(''); shell.say(['ジャリ!? 底がゆれる!', 'あったかいのは、ニガテだジャリ', 'メモどおりに、まぜてくる…', 'ことばまで、きっちりジャリ', 'と、とける〜…'][i], 2.2); await k.wait(2.2); k.next();
    },
    finale() { won = true; clear(); shrink = 1; k.party(V(0, 4, 0), 3); k.look({ at: [0, 1, 0], w: 6, h: 5, dir: [0, .6, 1] }); shell.say('すわるところが、なくなるジャリ〜', 3); },
    step(dt) {
      foe.step(k.time, shrink); const s = foe.root.scale.x + (1 - foe.root.scale.x) * Math.min(1, dt * 6); foe.root.scale.setScalar(won ? Math.max(.02, foe.root.scale.x - dt * .35) : s); foe.root.position.y = .05; if (!shell.panelOpen) ang += dt * (on ? speed : .5); swing = Math.max(0, swing - dt); const p = at(ang, R, 1); spoon.position.set(p.x, .55 - Math.sin(swing / .22 * Math.PI) * .35, p.z); spoon.rotation.set(Math.cos(ang) * .25, 0, -Math.sin(ang) * .25); const h = at(ang, 3.6, 1.45); H.root.position.set(h.x, h.y + Math.abs(Math.sin(k.time * 7)) * .07, h.z); H.root.rotation.y = ang + Math.PI; syrup.rotation.y -= dt * .6;
      const near = notes.filter((n) => !n.off); for (const n of notes) { n.g.rotation.y = k.time * 2; if (n.off) { n.off += dt * 4; n.g.position.y += dt * 4; n.g.scale.setScalar(Math.max(.01, 2 - n.off)); n.g.visible = n.off < 2; } else { const d = Math.abs(gap(n.a, ang)); n.g.scale.setScalar(d < .34 ? 1.55 : 1 + Math.sin(k.time * 6) * .08); n.g.position.y = 1.15 + Math.sin(k.time * 3 + n.a) * .06; } } if (on) k.label('n', `のこり ${near.length}`, V(0, 3.2, 0), 'dark'); else k.unlabel('n');
    },
    auto: () => (on && notes.some((n) => !n.off && gap(n.a, ang) < .16 && gap(n.a, ang) > -.1) ? { key: 'Space', what: 'beat', w: 60 } : null),
  };
}
export const lesson = (o) => createLesson(o, 'とかす実験室', dissolve), stage = (shell) => createStage(shell, stir);
