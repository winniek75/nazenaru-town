// クエスト2のボス戦。ゆれる看板の中から、正しい言葉をねらってスタンプを撃つ。
import { THREE, V, P, INK, Batch, plate, text, at, wrap, hero, town, pool, emit, makePuff, makeConfetti } from './lib.js';
import { sfx } from './sound.js';

const $ = (id) => document.getElementById(id), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), rnd = (a, b) => a + Math.random() * (b - a);

// ヒマヒマ星人ポツーン。はじめはねころんで、スタンプが決まるたびに目がさめていく。
function potsun() {
  const root = new THREE.Group(), SKIN = 0x7fd6c2, DK = 0x3f9c93;
  const dish = new Batch(); dish.cyl(1.75, 1.15, .34, P.en, [0, -.1, 0]); dish.cyl(1.5, 1.75, .16, 0xd9b3ff, [0, .13, 0]); dish.cyl(.8, .45, .22, 0x6a3fb0, [0, -.36, 0]); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; dish.ball(.12, P.money, [Math.sin(a) * 1.62, -.08, Math.cos(a) * 1.62]); } dish.ball(.6, 0xffb3c9, [-.75, .42, 0], [1.1, .5, .9]); root.add(dish.done());
  const man = new THREE.Group(); root.add(man); const b = new Batch();
  b.add(new THREE.CapsuleGeometry(.42, .85, 8, 18), SKIN, [.35, .62, 0], [0, 0, Math.PI / 2 - .1], [1, 1, .9]); b.ball(.34, 0xc9f5e8, [.35, .58, .22], [1.25, .8, .6], undefined, false);
  b.rope([[.95, .55, .1], [1.3, .42, .22], [1.5, .34, .1]], .13, .11, SKIN); b.ball(.17, DK, [1.56, .36, .12]); b.rope([[.95, .6, -.15], [1.25, .85, -.1], [1.5, .55, -.12]], .13, .11, SKIN); b.ball(.17, DK, [1.55, .48, -.12]);
  b.rope([[-.05, .72, .3], [.25, .95, .5], [.6, .8, .5]], .1, .09, SKIN); b.ball(.13, DK, [.65, .77, .5]); man.add(b.done());
  const head = new THREE.Group(); head.position.set(-.72, 1.12, .1); man.add(head); const h = new Batch(); h.ball(.74, SKIN, [0, 0, 0], [1.14, .98, .95]); h.ball(.13, 0xff9db0, [-.47, -.16, .55], [1, .6, .4], undefined, false); h.ball(.13, 0xff9db0, [.47, -.16, .55], [1, .6, .4], undefined, false);
  for (const s of [-1, 1]) { h.ball(.22, 0xffffff, [s * .28, .08, .59], [1, 1.15, .5]); h.ball(.11, INK, [s * .26, .04, .69], [1, 1.2, .45], undefined, false); h.ball(.036, 0xffffff, [s * .26 + .04, .1, .74], undefined, undefined, false); } head.add(h.done());
  const lids = [-1, 1].map((s) => { const l = new Batch(); l.add(new THREE.SphereGeometry(.235, 18, 10, 0, Math.PI * 2, 0, Math.PI * .5), DK, [0, 0, 0], undefined, [1.02, 1.12, .62]); const g = l.done(); g.position.set(s * .28, .08, .6); head.add(g); return g; });
  const mk = (open) => { const m = new Batch(); if (open) m.ball(.16, 0x5a1030, [0, -.33, .64], [1, 1.15, .4]); else m.rope([[-.13, -.3, .66], [0, -.35, .69], [.13, -.3, .66]], .022, .022, INK, false); return m.done(); }, shut = mk(false), yawn = mk(true); head.add(shut, yawn);
  const ant = new THREE.Group(); ant.position.set(0, .66, 0); head.add(ant); const a = new Batch(); a.rope([[0, 0, 0], [.04, .3, 0], [0, .55, 0]], .045, .035, DK); a.ball(.15, P.money, [0, .66, 0]); ant.add(a.done());
  let wake = 0; return { root, set: (k) => { wake = k; }, step(t) { const y = Math.sin(t * .9) > .55 && wake < .7; yawn.visible = y; shut.visible = !y; lids.forEach((l) => { l.rotation.x = -wake * 1.5 + (y ? .25 : 0) - .1; l.position.y = .08; }); ant.rotation.z = (1 - wake) * 1.25 + Math.sin(t * (2 + wake * 7)) * .12; head.rotation.z = (1 - wake) * .2 + Math.sin(t * .9) * .05; man.rotation.z = wake * .12; } };
}
function person(i) {
  const b = new Batch(), C = [P.jp, P.math, P.money, P.sci, P.en, P.soc][i % 6], HR = [0x3a2350, 0x6b3416, 0x1a1233, 0x8a4a2c][i % 4]; b.add(new THREE.CylinderGeometry(.22, .34, .72, 18), C, [0, .58, 0]); for (const s of [-1, 1]) { b.ball(.11, INK, [s * .13, .1, .04], [1, .7, 1.35]); b.rope([[s * .2, .85, 0], [s * .38, .98, .05], [s * .46, 1.22, .08]], .07, .06, C); b.ball(.08, 0xf7c193, [s * .47, 1.28, .09]); }
  b.ball(.36, 0xf7c193, [0, 1.24, 0]); b.add(new THREE.SphereGeometry(.385, 20, 12, 0, Math.PI * 2, 0, Math.PI * .55), HR, [0, 1.27, -.03], [-.5, 0, 0]); if (i % 2) b.ball(.17, HR, [0, 1.65, -.12]); for (const s of [-1, 1]) b.ball(.042, INK, [s * .12, 1.22, .335], [1, 1.3, .5], undefined, false); b.rope([[-.08, 1.11, .33], [0, 1.07, .345], [.08, 1.11, .33]], .014, .014, 0x7a2340, false); return b.done();
}

export function createShoot(shell) {
  const { canvas } = shell; let active = false, mode = 'idle', time = 0, W = 1, H = 1, half = 2.2, busy = null;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(46, 1, .1, 120), Z = 1.4; town(scene, { cart: false });
  const foe = potsun(); foe.root.position.set(.25, 4, -1.4); foe.root.traverse((o) => { o.receiveShadow = false; }); scene.add(foe.root); const me = hero(); me.root.rotation.y = Math.PI; me.root.scale.setScalar(.6); me.root.traverse((o) => { o.receiveShadow = false; }); scene.add(me.root);
  // スタンプ大砲
  const gb = new Batch(); gb.cyl(.3, .38, .95, P.math, [0, .42, 0]); gb.cyl(.38, .38, .14, P.money, [0, .88, 0]); gb.cyl(.24, .24, .04, INK, [0, .955, 0], undefined, false); gb.ball(.42, 0x2d63c4, [0, 0, 0]); const gun = new THREE.Group(); gun.add(gb.done()); const wb = new Batch(); for (const s of [-1, 1]) wb.add(new THREE.TorusGeometry(.3, .09, 10, 22), INK, [s * .42, .34, 0], [0, Math.PI / 2, 0]); wb.box(.8, .16, .3, 0x8a4a2c, [0, .36, 0]); const carriage = new THREE.Group(); carriage.add(wb.done(), gun); gun.position.y = .52; carriage.scale.setScalar(.72); scene.add(carriage);
  const ink = pool(scene, 3, () => { const b = new Batch(); b.ball(.2, P.jp, [0, 0, 0]); b.ball(.1, 0xffc2d0, [.06, .08, .1], undefined, undefined, false); return b.done(false); });
  const puffs = pool(scene, 14, makePuff), conf = pool(scene, 36, makeConfetti), crowd = Array.from({ length: 10 }, (_, i) => { const g = person(i); g.visible = false; scene.add(g); return { g, on: false, x: 0, z: 0, tx: (i - 4.5) * .72, tz: -2.6 - (i % 2) * .7, d: i * .13 }; });
  // あくびの雲。弾をすいこむ
  const clouds = [0, 1].map((i) => { const b = new Batch(); for (const [x, y, s] of [[-.5, 0, .36], [0, .13, .48], [.5, 0, .38], [.2, -.14, .36], [-.22, -.12, .36]]) b.ball(s, 0xe9dcff, [x, y, 0], [1, .85, .6]); const g = b.done(false); g.add(at(plate(1, .4, (x) => text(x, 'ふぁ〜', .5, .21, .29, '#6a3fb0')), [0, .02, .34])); g.visible = false; scene.add(g); return { g, r: 0, v: i ? -1 : 1, x: 0, hit: 0 }; });
  const cross = new THREE.Mesh(new THREE.RingGeometry(.2, .27, 28), new THREE.MeshBasicMaterial({ color: 0xff4f79 })); cross.visible = false; scene.add(cross);
  let boards = [], step = 0, cool = 0, wake = 0, kx = 0, ky = 2, keyed = false; const held = new Set();
  const speed = () => [.55, .65, .8, .7, .75][step] ?? .7;

  function makeBoard(str, i, n, small) {
    const bw = small ? 1.9 : Math.min(3.95, half * 2 * .84), chars = small ? 8 : Math.max(9, Math.floor((bw - .3) / .245)), L = wrap(str, chars), bh = small ? .92 : .34 + Math.max(2, L.length) * .29, g = new THREE.Group(), b = new Batch();
    b.box(bw + .12, bh + .12, .12, INK, [0, 0, -.06], undefined, .1, false); for (const s of [-1, 1]) b.ball(.15, [P.money, P.soc, P.sci, P.en][i % 4], [s * (bw / 2 - .25), bh / 2 + .12, -.04]); g.add(b.done(false));
    const draw = (bg) => plate(bw, bh, (x) => { x.fillStyle = bg; x.beginPath(); x.roundRect(0, 0, bw, bh, .1); x.fill(); L.forEach((t, k) => text(x, t, bw / 2, bh / 2 + (k - (L.length - 1) / 2) * .29 + .01, small ? .44 : .225, '#1a1233')); }, 200);
    const a = draw('#fff1d6'), ok = draw('#ffd84a'); ok.visible = false; a.position.z = ok.position.z = .02; g.add(a, ok); scene.add(g); return { g, a, ok, bw, bh, i, hit: false, out: 0, vy: 0, ph: i * 1.7, x: 0, y: 0 };
  }
  const clear = () => { for (const b of boards) { scene.remove(b.g); b.g.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); }); } boards = []; };
  function layout() { const n = boards.length, gap = n > 3 ? 1.0 : 1.2; boards.forEach((b, k) => { b.y = 2.6 + ((n - 1) / 2 - k) * gap; }); }

  async function begin(i) {
    active = true; step = i; mode = 'look'; clear(); clouds.forEach((c) => { c.g.visible = false; }); const spec = shell.v.play.think[i], small = (spec.b ?? spec.c).every((c) => c.length < 6); wake = i / shell.v.quest.think.length; foe.set(wake);
    crowd.forEach((c, k) => { if (k < i * 2) { c.on = true; c.g.visible = true; c.x = c.tx; c.z = c.tz; } });
    const order = spec.b ? spec.c.map((_, k) => k) : spec.c.map((_, k) => [Math.random(), k]).sort((a, b) => a[0] - b[0]).map((x) => x[1]); boards = order.map((k, r) => Object.assign(makeBoard(spec.b?.[k] ?? spec.c[k], k, spec.c.length, small), { row: r })); layout(); shell.state.tried.forEach((t) => { try { JSON.parse(t).forEach((x) => { const b = boards.find((q) => q.i === Number(x)); if (b && !spec.ok.includes(b.i)) b.out = 1; }); } catch { /* 前の答えが読めないだけ */ } });
    aimUI(true); $('aimq').textContent = shell.v.quest.think[i].q; $('aimm').textContent = shell.v.memo[i] ?? ''; $('aimm').hidden = !shell.v.memo[i]; count(); $('fire').hidden = false; shell.tip(''); $('fire').focus({ preventScroll: true });
  }
  const aimUI = (v) => { $('aim').hidden = $('aimb').hidden = !v; if (!v) $('fire').hidden = true; };
  const left = () => shell.v.play.think[step].ok.length - boards.filter((b) => b.hit).length;
  const count = () => { const n = shell.v.play.think[step].ok.length; $('aimn').textContent = n > 1 ? `あと${left()}まい` : ''; };
  function go() { if (mode !== 'look') return; mode = 'shoot'; $('fire').hidden = true; sfx('pick'); shell.tip('正しい看板をタップして、スタンプ!'); clouds.forEach((c, k) => { c.g.visible = step > 0 || k === 0; c.x = c.v > 0 ? -half - 1 : half + 1; c.r = (k * 2 + 1) % boards.length; c.hit = 0; }); }
  function shoot(x, y) { if (mode !== 'shoot' || cool > 0 || shell.panelOpen) return; cool = .42; sfx('toss'); const q = emit(ink, V(0, 0, 0), V(0, 0, 0), V(0, 0, 0), 9); q.t = 0; q.from = gun.localToWorld(V(0, 1, 0)); q.to = V(x, y, Z + .1); const d = q.to.clone().sub(carriage.position); gun.rotation.set(-Math.atan2(Math.abs(d.z), d.y) * .55, 0, -Math.atan2(d.x, d.y)); me.right.rotation.x = -1; }
  async function land(q) {
    q.life = 0; q.g.visible = false; if (mode !== 'shoot') return; const { x, y } = q.to;
    const c = clouds.find((k) => k.g.visible && k.hit <= 0 && Math.abs(k.g.position.x - x) < .85 && Math.abs(k.g.position.y - y) < .42); if (c) { c.hit = .7; sfx('miss'); shell.tip('あくびにすいこまれた! 雲のいない所をねらおう'); return; }
    const b = boards.find((k) => !k.out && !k.hit && Math.abs(k.g.position.x - x) < k.bw / 2 + .05 && Math.abs(k.g.position.y - y) < k.bh / 2 + .05); for (let i = 0; i < 4; i++) { const p = emit(puffs, V(x, y, Z + .3), V(rnd(-1.5, 1.5), rnd(-1, 1.5), .5), V(0, 0, 0), .4); p.s = .8; } if (!b) return;
    const spec = shell.v.play.think[step];
    if (spec.ok.includes(b.i)) {
      b.hit = true; b.a.visible = false; b.ok.visible = true; b.pop = .4; sfx('bonk'); count(); if (left() > 0) { sfx('pick'); shell.tip('その調子! もう1まい'); return; }
      const r = shell.answer(spec.ok); if (r === 'correct') done();
    } else {
      mode = 'wrong'; b.out = .01; b.vy = 2; shell.shake(); shell.tip(''); const r = shell.answer([b.i]); if (r === 'wrong') { shell.tip('ざんねん、ちがうみたい。やる気が1つ減った'); foe.set(Math.max(0, wake - .15)); if (shell.state.status === 'lost') { aimUI(false); await shell.lost(); return begin(step); } } mode = 'shoot';
    }
  }
  function done() {
    mode = 'done'; aimUI(false); sfx('smash'); setTimeout(() => sfx('right'), 160); shell.pow('正解!'); shell.shake(); const t = shell.v.quest.think[step]; wake = (step + 1) / shell.v.quest.think.length; foe.set(wake); shell.say(['む…? なんだか気になる', 'ちょっと、読んでみるポツーン', '数字があると、信じられる', 'お、お客さんが来た!?', 'ひ、人がならんでる…!'][step], 2.6);
    clouds.forEach((c) => { c.g.visible = false; }); boards.forEach((b) => { if (!b.hit) { b.out = .01; b.vy = 1 + Math.random(); } }); crowd.forEach((c, k) => { if (k < (step + 1) * 2 && !c.on) { c.on = true; c.g.visible = true; c.x = (k % 2 ? 1 : -1) * 6; c.z = -1.4; } });
    busy = { t: t.note ? 4.6 : 2.6, f: () => { clear(); mode = 'idle'; shell.tip(''); shell.advance(); } }; shell.tip(t.note ?? `${t.a}`);
  }
  // 答えを見たとき
  const revealed = () => { boards.forEach((b) => { if (shell.v.play.think[step].ok.includes(b.i)) { b.hit = true; b.a.visible = false; b.ok.visible = true; b.out = 0; } }); done(); };
  function finale() { mode = 'win'; clear(); foe.set(1); for (let i = 0; i < 36; i++) emit(conf, V(rnd(-3, 3), rnd(4, 7), rnd(-1, 3)), V(0, -rnd(.3, 1), 0), V(rnd(-6, 6), rnd(-6, 6), rnd(-6, 6)), rnd(3, 5)); crowd.forEach((c, i) => { if (!c.on) { c.on = true; c.g.visible = true; c.x = (i % 2 ? 1 : -1) * 6; c.z = -1.4; } }); shell.say('ヒマじゃない星に、帰るポツーン…', 3.5); }

  function tick(dt) {
    time += dt; cool = Math.max(0, cool - dt); if (busy && (busy.t -= dt) <= 0) { const f = busy.f; busy = null; f(); } const still = shell.panelOpen || mode === 'look';
    foe.step(time); const fy = mode === 'win' ? (foe.root.position.y + dt * 1.6) : 4.15 + Math.sin(time * 1.1) * .1; foe.root.position.y = mode === 'win' ? Math.min(14, fy) : fy; foe.root.rotation.y = Math.sin(time * .6) * .12; foe.root.rotation.z = Math.sin(time * .8) * .03;
    boards.forEach((b) => { const amp = Math.max(.25, half - b.bw / 2 + (b.bw < 2.2 ? -.1 : .25)); if (!still && !b.hit) b.ph += dt * speed() * (b.row % 2 ? 1 : -1) * (1 + b.row * .12); const tx = mode === 'look' ? 0 : Math.sin(b.ph) * amp; b.x += (tx - b.x) * Math.min(1, dt * (b.hit ? 0 : 6)); if (b.out) { if (b.out < 1 && b.vy) { b.vy -= dt * 14; b.y += b.vy * dt; b.g.rotation.z += dt * 2.4; if (b.y < -2) { b.out = 1; b.g.visible = false; } } else b.g.visible = false; } b.pop = Math.max(0, (b.pop ?? 0) - dt); b.g.position.set(b.x, b.y + Math.sin(time * 1.6 + b.row) * .04, Z + (b.hit ? .25 : 0)); b.g.scale.setScalar(1 + Math.sin(b.pop / .4 * Math.PI) * .18); });
    clouds.forEach((c, k) => { if (!c.g.visible) return; c.hit = Math.max(0, c.hit - dt); if (!still) c.x += c.v * dt * (.75 + step * .08); if (Math.abs(c.x) > half + 1.3) { c.x = -Math.sign(c.x) * (half + 1.2); c.r = Math.floor(Math.random() * boards.length); } const y = (boards[c.r]?.y ?? 2) + .1; c.g.position.set(c.x, y + Math.sin(time * 2 + k) * .08, Z + .55); c.g.scale.setScalar((half < 3 ? .72 : .9) * (1 + Math.sin(c.hit / .7 * Math.PI) * .35)); });
    for (const q of ink) if (q.life > 0 && q.to) { q.t += dt / .3; const k = Math.min(1, q.t); q.g.position.lerpVectors(q.from, q.to, k); q.g.position.y += Math.sin(k * Math.PI) * .5; q.g.scale.setScalar(1.1 - k * .25); if (k >= 1) land(q); }
    for (const q of puffs) if (q.life > 0) { q.life -= dt; q.g.position.addScaledVector(q.v, dt); q.g.scale.setScalar(Math.max(.01, (q.s ?? 1) * q.life / q.max)); if (q.life <= 0) q.g.visible = false; }
    for (const q of conf) if (q.life > 0) { q.life -= dt; q.v.x = Math.sin(time * 3 + q.w.x) * .6; q.g.position.addScaledVector(q.v, dt); q.g.rotation.x += q.w.x * dt; q.g.rotation.z += q.w.z * dt; if (q.life <= 0) q.g.visible = false; }
    crowd.forEach((c, i) => { if (!c.on) return; const dx = c.tx - c.x, dz = c.tz - c.z, d = Math.hypot(dx, dz); if (d > .06) { const v = Math.min(d, dt * 3.4); c.x += dx / d * v; c.z += dz / d * v; c.g.rotation.y = Math.atan2(dx, dz); c.g.position.set(c.x, Math.abs(Math.sin(time * 11 + i)) * .16, c.z); } else { c.g.rotation.y = mode === 'win' ? 0 : Math.sin(time + i) * .25; c.g.position.set(c.x, Math.abs(Math.sin(time * (mode === 'win' ? 7 : 3) + i)) * (mode === 'win' ? .28 : .05), c.z); } });
    carriage.position.set(.3, 0, 4.6); me.root.position.set(-.42, mode === 'win' ? Math.abs(Math.sin(time * 6)) * .2 : Math.sin(time * 2) * .015, 4.4); me.root.rotation.y = mode === 'win' ? .1 : Math.PI - .35; me.right.rotation.z = mode === 'win' ? .2 : -.9; me.right.rotation.x += (0 - me.right.rotation.x) * Math.min(1, dt * 6); me.left.rotation.z = mode === 'win' ? -2.2 : 0;
    if (held.size && mode === 'shoot') { keyed = true; kx = clamp(kx + ((held.has('r') ? 1 : 0) - (held.has('l') ? 1 : 0)) * dt * 4, -half, half); ky = clamp(ky + ((held.has('u') ? 1 : 0) - (held.has('d') ? 1 : 0)) * dt * 4, .3, 4.6); } cross.visible = keyed && mode === 'shoot'; cross.position.set(kx, ky, Z + .9);
    const tall = W / H < .8, s = shell.shakeAmount; cam.position.set(Math.sin(time * 71) * s, (tall ? 3.5 : 3.2) + Math.sin(time * 93) * s, 11.4); cam.lookAt(0, (tall ? 2.75 : 2.5), 0); cam.position.x += Math.sin(time * 71) * s; shell.placeSay(foe.root.position.x, foe.root.position.y + 1.9, foe.root.position.z, cam);
  }
  // ---- 入力 ----
  const ray = new THREE.Raycaster(), pl = new THREE.Plane(V(0, 0, 1), -Z - .05), hit = V(0, 0, 0);
  canvas.addEventListener('pointerdown', (e) => { if (!active || mode !== 'shoot') return; const b = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), cam); if (ray.ray.intersectPlane(pl, hit)) { keyed = false; shoot(hit.x, hit.y); } });
  $('fire').addEventListener('click', go);
  const card = async () => { if (!['look', 'shoot'].includes(mode)) return; const m = mode; if (await shell.hintCard()) revealed(); else mode = m; };
  $('aimhint').addEventListener('click', card); $('aimre').addEventListener('click', () => shell.review());
  const M = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd' };
  addEventListener('keydown', (e) => { if (!active || shell.panelOpen) return; if (M[e.code] && mode === 'shoot') { held.add(M[e.code]); e.preventDefault(); } if (e.code === 'Space' && mode === 'shoot') { e.preventDefault(); if (!e.repeat) shoot(kx, ky); } }); addEventListener('keyup', (e) => held.delete(M[e.code]));
  return { begin, finale, step: tick, render(r) { r.render(scene, cam); }, size(w, h) { W = w; H = h; cam.aspect = w / h; cam.fov = w / h < .62 ? 47 + (.62 - w / h) * 34 : h < 480 ? 37 : 43; cam.updateProjectionMatrix(); half = (11.4 - Z) * Math.tan(cam.fov * Math.PI / 360) * cam.aspect; half = Math.min(half, 2.9); }, stop() { active = false; aimUI(false); },
    state: () => ({ mode, step, boards: boards.map((b) => { const p = b.g.position.clone().project(cam); return { i: b.i, x: (p.x / 2 + .5) * W, y: (.5 - p.y / 2) * H, hit: b.hit, out: !!b.out }; }), clouds: clouds.filter((c) => c.g.visible).map((c) => { const p = c.g.position.clone().project(cam); return [(p.x / 2 + .5) * W, (.5 - p.y / 2) * H]; }) }) };
}
