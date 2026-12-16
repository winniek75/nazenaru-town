// クエスト3　まいごトラック・ドコイッタ号。学習：地球儀ぐるぐる　ボス戦：道をつないで送り届けるパズル
import { createStage, createLesson, lights, mix, pick } from './kit.js';
import { THREE, hero } from './lib.js';
import { truck, sign } from './foes.js';
import world from './world.js';

const D = Math.PI / 180;
// ---- 学習：地球儀 ----
function globe(k) {
  const { V, P, INK, scene } = k; lights(scene, { sky: 0x3c2a7a, hemi: [0xe8e4ff, 0x6a4a9a, 2] });
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const x = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const fill = (rs, col) => { x.fillStyle = col; x.strokeStyle = '#1a1233'; x.lineWidth = 5; x.lineJoin = 'round'; for (const r of rs) { x.beginPath(); for (let i = 0; i < r.length; i += 2) x.lineTo((r[i] + 180) / 360 * 2048, (90 - r[i + 1]) / 180 * 1024); x.closePath(); x.fill(); x.stroke(); } };
  const lit = new Set(['jp']), paint = () => { x.fillStyle = '#3aa4f5'; x.fillRect(0, 0, 2048, 1024); x.fillStyle = 'rgba(255,255,255,.16)'; for (let i = 0; i < 12; i++) x.fillRect(i * 2048 / 12, 0, 3, 1024); for (let i = 1; i < 6; i++) x.fillRect(0, i * 1024 / 6, 2048, i === 3 ? 7 : 3); fill(world.land, '#7fd08a'); for (const [id, col] of [['jp', '#ff4f79'], ['us', '#ffd21f'], ['ca', '#ffd21f'], ['au', '#ffd21f']]) if (lit.has(id)) fill(world[id], col); tex.needsUpdate = true; }; paint();
  const spin = new THREE.Group(), ball = new THREE.Mesh(new THREE.SphereGeometry(2, 64, 40), new THREE.MeshBasicMaterial({ map: tex })); spin.add(ball); scene.add(spin); spin.position.y = 2.7;
  const stand = k.add(k.batch((b) => { b.ball(2.06, INK, [0, 2.7, -.12], undefined, undefined, false); b.cyl(.18, .18, .8, 0xa65a30, [0, .35, 0]); b.cyl(1.1, 1.3, .3, 0xa65a30, [0, 0, 0]); b.add(new THREE.TorusGeometry(2.28, .08, 8, 60, Math.PI), P.money, [0, 2.7, 0], [0, 0, -Math.PI / 2 - .2]); }, false));
  const on = (lon, lat, r = 2) => V(Math.cos(lat * D) * Math.sin((lon + 90) * D) * r, Math.sin(lat * D) * r, Math.cos(lat * D) * Math.cos((lon + 90) * D) * r).applyAxisAngle(V(0, 1, 0), 0), W0 = new THREE.Vector3();
  // 球の絵は経度−180度が左はし。点の位置を絵に合わせる
  const pos = (lon, lat, r) => { const a = (lon + 180) * D, t = (90 - lat) * D; return V(-Math.cos(a) * Math.sin(t) * r, Math.cos(t) * r, Math.sin(a) * Math.sin(t) * r); };
  const PLACE = { jp: ['日本', 138, 37], us: ['アメリカ', -100, 40], ca: ['カナダ', -108, 57], au: ['オーストラリア', 134, -25], br: ['ブラジル', -52, -10], eg: ['エジプト', 30, 27] }, pins = {};
  for (const [id, [, lon, lat]] of Object.entries(PLACE)) { const g = k.batch((b) => { b.ball(.17, P.jp, [0, .42, 0]); b.ball(.06, 0xffffff, [.04, .47, .13], undefined, undefined, false); b.cyl(.035, .02, .36, 0x1a1233, [0, .18, 0]); }, false), w = k.batch((b) => { for (const s of [-1, 0, 1]) { b.rope([[s * .05, 0, 0], [s * .1, .22, 0], [s * .18, .42, 0]], .02, .02, 0x9a7a1c); for (let i = 0; i < 4; i++) b.ball(.05, P.money, [s * (.14 + i * .02) + (i % 2 ? .035 : -.035), .34 + i * .06, 0], [.8, 1.3, .8], undefined, i % 2 === 0); } }, false); const h = new THREE.Group(); h.position.copy(pos(lon, lat, 2)); h.quaternion.setFromUnitVectors(V(0, 1, 0), h.position.clone().normalize()); h.add(g, w); w.visible = g.visible = false; spin.add(h); pins[id] = { h, g, w, lon, lat }; }
  let ry = 0, rx = .35, vy = 0, want = null, sx = 0, sy = 0, shown = [], goal = null, done = null, boats = [], pots = null;
  const front = (id) => { const p = pins[id]; return [-(p.lon + 90) * D, p.lat * D * .8]; }, near = (a) => { while (a - ry > Math.PI) a -= 2 * Math.PI; while (a - ry < -Math.PI) a += 2 * Math.PI; return a; };
  const drag = { down(e, a, b) { sx = a; sy = b; drag.moved = 0; want = null; return shown.length > 0; }, move(e, a, b) { vy = (a - sx) * .008; ry += vy; rx = k.clamp(rx + (b - sy) * .006, -.9, .9); drag.moved += Math.hypot(a - sx, b - sy); sx = a; sy = b; }, up(e, a, b) { if (drag.moved > 8) return; let best = null, bd = 52; for (const id of shown) { pins[id].h.getWorldPosition(W0); if (W0.z < .3) continue; const [x1, y1] = k.px(W0); const d = Math.hypot(x1 - a, y1 - b); if (d < bd) { bd = d; best = id; } } if (best) tap(best); } };
  function tap(id) { if (!goal) return; const n = PLACE[id][0]; if (id === goal) { goal = null; done?.(); } else { k.sfx('miss'); k.tell(`そこは「${n}」。${WHY[goal]}`); } }
  const WHY = { jp: '日本は、アジアの東のはしにある、細長い島の国だよ。', us: 'アメリカは、日本から太平洋を東へわたった所にあるよ。', ca: 'カナダは、アメリカのすぐ北にあるよ。', au: 'オーストラリアは、日本のずっと南にある、大きな島のような国だよ。' };
  const find = (id, list, say) => { k.tell(say); shown = list; for (const i in pins) pins[i].g.visible = list.includes(i); goal = id; k.onDrag(drag); return new Promise((f) => { done = f; }); };
  // 船の通り道
  function route(id) { const a = pos(pins[id].lon, pins[id].lat, 1).normalize(), b = pos(pins.jp.lon, pins.jp.lat, 1).normalize(), pts = Array.from({ length: 21 }, (_, i) => { const t = i / 20, v = a.clone().lerp(b, t).normalize(); return v.multiplyScalar(2.04 + Math.sin(t * Math.PI) * .22).toArray(); }); const line = k.batch((q) => q.rope(pts, .03, .03, 0xffffff), false), s = k.batch((q) => { q.box(.36, .14, .16, P.jp, [0, .07, 0], undefined, .05); q.box(.14, .14, .12, 0xffffff, [-.06, .19, 0], undefined, .03); }, false); spin.add(line, s); boats.push({ s, pts: pts.map((p) => V(...p)), t: 0 }); }
  async function found(id, i, msg) { k.sfx('right'); lit.add(id); paint(); pins[id].g.visible = false; if (id !== 'jp') { pins[id].w.visible = true; route(id); } shown = []; k.onDrag(null); want = front(id); k.label('name', PLACE[id][0], () => pins[id].h.getWorldPosition(W0).add(V(0, .75, .2)).clone(), 'big ok'); k.tell(msg); k.dots(6, i); await k.next(); k.unlabel('name'); }
  // 芽が出る条件の実験
  const lab = new THREE.Group(); lab.visible = false; lab.position.y = 1; scene.add(lab); lab.add(k.batch((b) => { b.box(7, .3, 2.6, 0xa65a30, [0, -.2, 0], undefined, .08); b.cyl(.95, .7, 1.05, 0xe0703c, [0, .5, 0]); b.cyl(1.05, 1.05, .22, 0xf08a52, [0, 1.02, 0]); b.cyl(.86, .86, .06, 0x5a3420, [0, 1.12, 0], undefined, false); }));
  const sprout = k.batch((b) => { b.rope([[0, 0, 0], [.04, .5, 0], [0, 1, 0]], .06, .05, 0x2fae5c); b.ball(.3, 0x4fd07c, [-.3, 1.05, 0], [1.2, .4, .7], [0, 0, .4]); b.ball(.3, 0x4fd07c, [.3, 1.05, 0], [1.2, .4, .7], [0, 0, -.4]); }); sprout.position.y = 1.12; lab.add(sprout); const seed = k.batch((b) => b.ball(.17, P.money, [0, 1.2, .25], [1.3, .8, .8])); lab.add(seed);
  const SW = [['水', P.math], ['空気', 0xdfe8ff], ['温度', P.jp]], on3 = [false, false, false]; let grow = 0, labOn = false;
  const icons = SW.map(([, c2], i) => { const g = k.batch((b) => { if (i === 0) { b.ball(.3, c2, [0, 0, 0]); b.add(new THREE.ConeGeometry(.26, .45, 14), c2, [0, .34, 0]); } else if (i === 1) for (const [a, e, r] of [[-.22, 0, .2], [.05, .08, .28], [.3, -.02, .18]]) b.ball(r, c2, [a, e, 0]); else { b.cyl(.09, .09, .8, 0xffffff, [0, .25, 0]); b.ball(.17, c2, [0, -.15, 0]); b.cyl(.05, .05, .5, c2, [0, .15, .06], undefined, false); } }); g.position.set((i - 1) * 1.75, 3.1, 0); lab.add(g); return g; });
  function switches(lock) { k.panel(Object.assign(document.createElement('div'), { className: 'row' })); $row(SW.map(([n], i) => { const b = k.btn('', () => { if (lock?.(i)) return; on3[i] = !on3[i]; k.sfx('key'); draw(); if (on3.every(Boolean) && pots) { const f = pots; pots = null; f(); } }); const draw = () => { b.textContent = `${n}：${on3[i] ? 'あり' : 'なし'}`; b.setAttribute('aria-pressed', String(on3[i])); b.style.background = on3[i] ? '#ffd84a' : ''; }; draw(); return b; })); }
  const $row = (bs) => k.$('panel').firstChild.replaceChildren(...bs);
  return {
    async run() {
      labOn = false; lab.visible = false; spin.visible = stand.visible = true; k.look({ at: [0, 2.6, 0], w: 5.2, h: 5.4, dir: [0, .1, 1] }, true); k.dots(6, 0); ry = 1.5; rx = .2;
      await find('jp', ['jp', 'au', 'br'], '地球儀を指でまわして、日本をさがそう。見つけたら、赤いピンをタップ!'); await found('jp', 1, 'ここが日本。日本で食べる小麦は、ほとんどが外国から来るよ。どこから来るのかな?');
      await find('us', ['us', 'br', 'eg'], '小麦のふるさと、その1。日本から太平洋を東へわたった「アメリカ」は?'); await found('us', 2, 'アメリカは、広い畑でたくさんの小麦を作っている。船で海をわたって、日本へ!');
      await find('ca', ['ca', 'us', 'eg'], 'その2。アメリカのすぐ北の「カナダ」は?'); await found('ca', 3, 'カナダも、小麦の大きなふるさと。夏がすずしく、広い平野があるよ。');
      await find('au', ['au', 'br', 'jp'], 'その3。日本のずっと南の「オーストラリア」は?'); await found('au', 4, 'オーストラリアは南半球。日本が夏のとき、あちらは冬。この3か国が、主なふるさとだよ。');
      for (const b of boats) b.s.removeFromParent(); boats = []; spin.visible = stand.visible = false; lab.visible = labOn = true; k.look({ at: [0, 2.6, 0], w: 5.6, h: 4.4, dir: [0, .15, 1] }, true);
      k.tell('小麦は「種」。運ぶとちゅうで芽が出ると、こまるよ。では、種が芽を出すのに必要なものは? ぜんぶ「あり」にして、芽を出してみよう!'); switches(); await new Promise((f) => { pots = f; }); k.panel(); k.sfx('right'); k.puff(V(0, 2.8, .5), 6); k.dots(6, 5); k.tell('芽が出た! 水・空気・ちょうどよい温度。3つそろうと、種は芽を出す。'); await k.next();
      const off = pick([0, 2]); on3[off] = false; k.tell(`もう一度、種をまいたよ。こんどは「${SW[off][0]}」だけ、なしにすると?`); grow = 0; await k.choose('芽は出る?', ['芽は出ない', '芽は出る'], '芽は出ない', '3つそろわないと、芽は出ないよ。1つ足りないと?'); k.dots(6, 6); k.sfx('win'); k.tell('そのとおり! 1つでも足りないと、芽は出ない。小麦を運ぶときに使える、だいじな知恵だよ。'); await k.next('すすむ');
    },
    step(dt) {
      if (want) { ry += (near(want[0]) - ry) * Math.min(1, dt * 4); rx += (want[1] - rx) * Math.min(1, dt * 4); } else if (!drag.held) { ry += vy; vy *= .94; } spin.rotation.set(rx, 0, 0); spin.children.forEach(() => {}); spin.quaternion.setFromEuler(new THREE.Euler(rx, ry, 0, 'XYZ')); if (shown.length && !drag.held) want = null;
      for (const id of shown) pins[id].g.scale.setScalar(1.25 + Math.sin(k.time * 5) * .12); for (const b of boats) { b.t = (b.t + dt * .16) % 1; const i = Math.min(19, Math.floor(b.t * 20)), p = b.pts[i].clone().lerp(b.pts[i + 1], b.t * 20 - i); b.s.position.copy(p); const up = p.clone().normalize(), fw = b.pts[i + 1].clone().sub(b.pts[i]).normalize(), m = new THREE.Matrix4().makeBasis(fw, up, fw.clone().cross(up)); b.s.quaternion.setFromRotationMatrix(m); }
      if (labOn) { const ok = on3.every(Boolean); grow += ((ok ? 1 : 0) - grow) * Math.min(1, dt * 3); sprout.scale.setScalar(Math.max(.001, grow)); seed.visible = grow < .4; icons.forEach((g, i) => { g.scale.setScalar(on3[i] ? 1.15 + Math.sin(k.time * 4 + i) * .06 : .6); g.position.y = 3.1 + (on3[i] ? Math.sin(k.time * 3 + i) * .08 : 0); }); }
    },
    auto() { if (goal) { const [a, b] = front(goal); ry = near(a); rx = b; vy = 0; spin.quaternion.setFromEuler(new THREE.Euler(rx, ry, 0, 'XYZ')); spin.updateMatrixWorld(true); pins[goal].h.getWorldPosition(W0); return { tap: k.px(W0).slice(0, 2), what: 'pin' }; } if (pots) return { css: `#panel button:nth-child(${on3.indexOf(false) + 1})`, what: 'switch' }; return null; },
  };
}

// ---- ボス戦：道つなぎ ----
// 方角は 0=上 1=右 2=下 3=左。I はまっすぐ、L は曲がり角。回すと向きが変わる
const OPEN = { I: [[0, 2], [1, 3]], L: [[0, 1], [1, 2], [2, 3], [3, 0]] }, STEP = [[0, -1], [1, 0], [0, 1], [-1, 0]], COLS = 5, ROWS = 4;
function solve(grid, sx, gx) { // 下の sx から入って、上の gx へ出る道をさがす
  const seen = new Set(); const go = (x, y, from) => { if (x < 0 || x >= COLS || y < 0 || y >= ROWS) return null; const key = y * COLS + x, t = grid[key]; if (!t || seen.has(key)) return null; seen.add(key); for (const r of mix(OPEN[t].map((_, i) => i))) { const o = OPEN[t][r]; if (!o.includes(from)) continue; const out = o.find((d) => d !== from); if (y === 0 && out === 0 && x === gx) { seen.delete(key); return [[x, y, r]]; } const rest = go(x + STEP[out][0], y + STEP[out][1], (out + 2) % 4); if (rest) { seen.delete(key); return [[x, y, r], ...rest]; } } seen.delete(key); return null; };
  return go(sx, ROWS - 1, 2);
}
function build(goals, sx, holes) { for (let n = 0; n < 3000; n++) { const g = Array.from({ length: COLS * ROWS }, () => (Math.random() < .42 ? 'I' : 'L')); for (let i = 0; i < holes; i++) g[COLS + Math.floor(Math.random() * COLS * 2)] = null; if (goals.every((x) => solve(g, sx, x))) return g; } return Array.from({ length: COLS * ROWS }, () => 'L'); }

function roads(k, shell) {
  const { V, P, INK, scene } = k; lights(scene, { sky: 0x2f7fd0, hemi: [0xfff6e6, 0x5a6ab0, 1.9], sun: [-5, 12, 7], size: 9 });
  const S = 1.3, cx = (x) => (x - (COLS - 1) / 2) * S, cz = (y) => (y - (ROWS - 1) / 2) * S, foe = truck(); foe.root.scale.setScalar(.62); scene.add(foe.root);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.MeshBasicMaterial({ color: 0x3aa4f5 })); sea.rotation.x = -Math.PI / 2; sea.position.y = -.5; scene.add(sea); const waves = k.add(k.batch((b) => { for (let i = 0; i < 70; i++) { const a = i * 2.4, r = 5 + (i % 12) * 1.1; b.rope([[Math.sin(a) * r - .3, -.46, Math.cos(a) * r], [Math.sin(a) * r, -.46, Math.cos(a) * r + .12], [Math.sin(a) * r + .3, -.46, Math.cos(a) * r]], .03, .03, 0xbfe6ff, false); } }, false));
  const base = k.add(k.batch((b) => { b.box(COLS * S + 1.1, .5, ROWS * S + 3.6, 0x8fd06a, [0, -.36, -.2], undefined, .25); b.box(COLS * S + 1.5, .34, ROWS * S + 4, 0xf0d49a, [0, -.5, -.2], undefined, .17); }));
  const ship = k.batch((b) => { b.box(.62, .3, 1.0, P.jp, [0, .2, 0], undefined, .14); b.box(.5, .1, .85, 0xfff1d6, [0, .37, 0], undefined, .04); b.box(.36, .3, .3, 0xffffff, [0, .55, .2], undefined, .06); b.cyl(.09, .09, .3, P.math, [0, .8, .22]); b.ball(.15, P.money, [0, .45, -.2], [1.2, .8, 1.2]); }), car = k.batch((b) => { b.box(.56, .4, .42, P.math, [0, .36, -.3], undefined, .1); b.box(.6, .5, .62, 0xfff1d6, [0, .42, .24], undefined, .06); for (const s of [-1, 1]) for (const z of [-.3, .3]) b.cyl(.14, .14, .12, INK, [s * .28, .15, z], [0, 0, Math.PI / 2]); b.ball(.14, P.money, [0, .72, .24], [1.2, .7, 1.2]); });
  scene.add(ship, car); let cells = [], goals = [], sx = 2, mode = 'idle', me = ship, path = [], pt = 0, step = 0, aim = null, hops = null;
  const mk = (t) => { const g = k.batch((b) => { b.box(S * .95, .22, S * .95, 0xfff1d6, [0, 0, 0], undefined, .1); const R = .17, pts = t === 'I' ? [[0, .13, -S / 2 + .03], [0, .13, 0], [0, .13, S / 2 - .03]] : [[0, .13, -S / 2 + .03], [.04, .13, -.2], [.2, .13, -.04], [S / 2 - .03, .13, 0]]; b.rope(pts, .25, .25, 0x5a4a86); b.rope(pts.map(([a, , c]) => [a, .16, c]), R * .16, R * .16, P.money, false); }); g.scale.y = .6; return g; }; // 道は、上から見て読める形にする
  const rock = () => k.batch((b) => { b.box(S * .95, .22, S * .95, 0x6fb84f, [0, 0, 0], undefined, .1); b.add(new THREE.ConeGeometry(.42, .8, 7), 0x8a7a9a, [-.1, .45, 0]); b.add(new THREE.ConeGeometry(.28, .55, 7), 0x9a8aac, [.25, .33, .15]); b.ball(.12, 0xffffff, [-.1, .8, 0], [1, .6, 1], undefined, false); });
  const clear = () => { cells.forEach((c) => c && k.drop(c.g)); goals.forEach((g) => k.drop(g.g)); cells = []; goals = []; k.unlabel(); };
  const turn = (c, n = 1) => { c.r = (c.r + n) % OPEN[c.t].length; c.turns += n; c.hop = .25; k.sfx('key'); };
  // いまの向きのまま、どこへ着くか
  function trace() { const out = [[sx, ROWS]]; let x = sx, y = ROWS - 1, from = 2; for (let n = 0; n < 40; n++) { if (x < 0 || x >= COLS || y < 0 || y >= ROWS) break; const c = cells[y * COLS + x]; if (!c?.t || !OPEN[c.t][c.r].includes(from)) break; out.push([x, y]); const d = OPEN[c.t][c.r].find((q) => q !== from); if (y === 0 && d === 0) { const g = goals.find((q) => q.x === x); out.push([x, -1]); return { out, goal: g ?? null }; } x += STEP[d][0]; y += STEP[d][1]; from = (d + 2) % 4; } return { out, goal: null }; }
  function lay(i) {
    clear(); const spec = k.spec(i), n = spec.c.length, xs = n === 2 ? [1, 3] : [0, 2, 4]; step = i; me = i === k.count - 1 ? car : ship; ship.visible = car.visible = false; me.visible = true; sx = 2; const grid = build(xs, sx, Math.min(2, i)); if (n === 3) sx = 2;
    cells = grid.map((t, j) => { const x = j % COLS, y = Math.floor(j / COLS), g = t ? mk(t) : rock(); g.position.set(cx(x), 0, cz(y)); scene.add(g); const r = t ? Math.floor(Math.random() * OPEN[t].length) : 0; return { t, g, x, y, r, turns: r, hop: 0 }; });
    const tried = k.tried(); goals = mix(spec.c.map((_, j) => j)).map((j, q) => { const x = xs[q], out = tried.includes(j), col = [P.jp, P.sci, P.en][q], g = k.batch((b) => { b.box(.95, .8, .8, out ? 0x9a94a8 : col, [0, .4, 0], undefined, .08); b.add(new THREE.ConeGeometry(.82, .6, 4), out ? 0x6a6478 : 0x55246f, [0, 1.1, 0], [0, Math.PI / 4, 0]); b.box(.3, .48, .06, INK, [0, .24, .41], undefined, .05); }); g.position.set(cx(x), 0, cz(-1) - .25); scene.add(g); k.label(`g${j}`, spec.c[j], V(cx(x), 1.75, cz(-1) - .3), out ? 'dark small' : 'ok'); return { x, j, g, out }; });
    me.position.set(cx(sx), .1, cz(ROWS) + .1); me.rotation.y = 0; k.label('start', 'ここから', V(cx(sx) + .95, .2, cz(ROWS) + .2), 'small dark');
    if (trace().goal) turn(cells[(ROWS - 1) * COLS + sx]);
    k.taps(cells.filter((c) => c.t).map((c) => ({ pos: () => c.g.position, r: 44, on: () => { if (mode === 'play') { turn(c); k.unlabel('cut'); } } })));
  }
  const bar = () => k.panel(k.btn('出発!', depart, 'go'));
  function depart() { if (mode !== 'play') return; const { out, goal } = trace(); path = out; pt = 0; mode = 'go'; aim = goal; k.panel(); shell.tip(''); k.sfx('roll'); }
  async function arrive() {
    if (!aim || aim.out) { mode = 'back'; const [x, y] = path.at(-1); k.puff(V(cx(x), .6, cz(Math.min(y, ROWS - .5))), 6, .7); k.sfx('miss'); shell.tip(aim ? 'そこは、さっきためした所。べつの所へつなごう' : '道がとぎれてる! マスをタップして、向きを変えよう'); await k.wait(.9); me.position.set(cx(sx), .1, cz(ROWS) + .1); me.rotation.y = 0; mode = 'play'; bar(); return; }
    mode = 'judge'; const j = aim.j, r = await k.submit([j]); if (r === 'correct') return win(); if (r === 'lost') { mode = 'play'; lay(step); return bar(); } k.puff(V(cx(aim.x), 1, cz(-1)), 8); await k.wait(1); lay(step); mode = 'play'; bar();
  }
  async function win() { mode = 'won'; k.unlabel('start'); const ok = k.spec().ok[0], g = goals.find((q) => q.j === ok); if (g) { k.party(V(cx(g.x), 2, cz(-1)), 1.6); hops = g; } shell.say(['あ、あっちだったのか!', 'ぬれてない! いい感じだブー', 'なるほど、えらべるんだね', '道は1つじゃないんだブー', '港のつぎは、工場か!'][step], 2.6); shell.tip(k.note()); await k.wait(k.note() ? 4.6 : 2.4); hops = null; mode = 'idle'; k.next(); }
  k.look({ at: [0, .5, -.5], w: 7.1, h: 8.2, dir: [0, 1.5, 1] }, true); ship.position.set(0, .1, 3); car.visible = false;
  return {
    foe: () => [foe.root.position.x, foe.root.position.y + 1.9, foe.root.position.z],
    begin(i) { lay(i); mode = 'play'; k.look({ at: [0, .5, -.55], w: 7.1, h: 8.4, dir: [0, 1.5, 1] }); k.ask(i, win); bar(); shell.tip(i === 0 ? 'マスをタップすると、道がまわる。答えの所まで、つなごう!' : ''); },
    finale() { clear(); mode = 'win'; k.party(V(0, 4, 0), 3); foe.root.position.set(0, 0, .5); foe.root.rotation.y = .3; foe.root.scale.setScalar(1.15); k.look({ at: [0, 1.4, 0], w: 5, h: 5, dir: [0, .5, 1] }); ship.visible = car.visible = false; shell.say('港はこっちか!', 3); },
    step(dt) {
      foe.step(k.time, step / k.count + (mode === 'win' ? .3 : 0)); if (mode !== 'win') { const a = k.time * .7; foe.root.position.set(-2.1 + Math.sin(a) * .75, -.1, cz(ROWS) + .25); foe.root.rotation.y = Math.PI / 2 * Math.max(-1, Math.min(1, Math.cos(a) * 3)) * .75; foe.root.visible = true; }
      waves.position.z = Math.sin(k.time) * .15; for (const c of cells) if (c.t) { c.g.rotation.y += (-c.turns * Math.PI / 2 - c.g.rotation.y) * Math.min(1, dt * 16); c.hop = Math.max(0, c.hop - dt); c.g.position.y = Math.sin(c.hop / .25 * Math.PI) * .25; } if (hops) hops.g.position.y = Math.abs(Math.sin(k.time * 8)) * .3;
      if (mode === 'go') { pt += dt * 4.2; const i = Math.min(path.length - 1, Math.floor(pt)), a = path[i], b = path[Math.min(path.length - 1, i + 1)], f = Math.min(1, pt - i); me.position.set(cx(a[0] + (b[0] - a[0]) * f), .14 + Math.abs(Math.sin(pt * 6)) * .04, cz(a[1] + (b[1] - a[1]) * f)); if (b !== a) me.rotation.y = Math.atan2(-(b[0] - a[0]), -(b[1] - a[1])); if (pt >= path.length - 1 + .05) { mode = 'stop'; arrive(); } }
    },
    auto(bad) { if (mode !== 'play') return null; const spec = k.spec(), g = goals.find((q) => !q.out && (window.__bad ? !spec.ok.includes(q.j) : spec.ok.includes(q.j))); if (!g) return null; if (trace().goal === g) return { css: '#panel .go', what: 'depart' }; const key = cells.map((c) => c.t ?? '-').join('') + g.x; if (roads.key !== key) { roads.key = key; roads.sol = solve(cells.map((c) => c.t), sx, g.x); } const t = roads.sol.find(([x, y, r]) => cells[y * COLS + x].r !== r); return t ? { tap: k.px(cells[t[1] * COLS + t[0]].g.position).slice(0, 2), what: 'turn' } : null; },
  };
}
export const lesson = (o) => createLesson(o, '地球儀ぐるぐる', globe), stage = (shell) => createStage(shell, roads);
