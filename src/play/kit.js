// クエスト3〜12の、学習ゲームとボス戦に共通の道具。カメラ、文字の札、タップ、時間、演出、問題の出し方。
import { THREE, V, P, INK, Batch, plate, text, at, pool, emit, makePuff, makeConfetti } from './lib.js';
import { sfx } from './sound.js';

const $ = (id) => document.getElementById(id), rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const make = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
export { $, rnd, clamp, make };
export const mix = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((x) => x[1]);
export const pick = (a) => a[Math.floor(Math.random() * a.length)];
export const num = (n) => n.toLocaleString('en-US');

// 部屋のあかり。背景の色は sky
export function lights(scene, { sky = 0xffc46b, hemi = [0xfff0dc, 0xa0607a, 1.7], sun = [-4, 9, 7], size = 8 } = {}) {
  if (sky != null) scene.background = new THREE.Color(sky); scene.add(new THREE.HemisphereLight(...hemi));
  const s = new THREE.DirectionalLight(0xfff0cf, 2.5); s.position.set(...sun); s.castShadow = true; s.shadow.mapSize.set(1024, 1024); Object.assign(s.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: .5, far: 34 }); s.shadow.normalBias = .03; scene.add(s, s.target); return s;
}

export function createKit(canvas) {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(36, 1, .1, 200);
  const puffs = pool(scene, 24, makePuff), conf = pool(scene, 48, makeConfetti), labels = new Map(), timers = [];
  let W = 1, H = 1, active = false, time = 0, run = 0, free = { x: 0, y: 0, w: 1, h: 1 }, tick = 0, snap = true, targets = [], drag = null;
  const view = { at: V(0, 1, 0), w: 6, h: 6, dir: V(0, .3, 1) }, now = { at: V(0, 1, 0), d: 12, dir: V(0, .3, 1).normalize(), cx: 0, cy: 0 };
  // 画面のうち、文字の紙やボタンにかくれない所
  function measure() {
    const vis = (id) => { const e = $(id); if (!e || e.offsetParent === null && getComputedStyle(e).position !== 'fixed') return null; const b = e.getBoundingClientRect(); return b.width && b.height ? b : null; };
    let t = 12, b = H - 12, l = 0, r = W; const wide = W > H, box = canvas.getBoundingClientRect();
    for (const id of ['aim', 'foeBox', 'lt']) { const q = vis(id); if (q) { if (wide && H < 480 && id === 'lt') l = Math.max(l, q.right - box.left); else t = Math.max(t, q.bottom - box.top + 6); } }
    if (k.shell) { const tip = $('tip'), home = vis('home'), side = home && tip.offsetParent && !wide; tip.style.cssText = side ? `top:${home.top - box.top}px;bottom:auto;left:${home.right - box.left + 8}px;right:12px;transform:none;width:auto;max-width:none` : wide ? `top:${vis('aim') ? t + 2 : 12}px;bottom:auto;left:${(vis('foeBox')?.right ?? 200) - box.left + 10}px;right:120px;transform:none;width:auto;max-width:none` : `top:${t + 2}px;bottom:auto`; const q = vis('tip'); k.top = (q && !wide ? q.bottom - box.top : t) + 4; }
    const calc = vis('paper'); if (calc) { if (wide) r = Math.min(r, calc.left - box.left); else b = Math.min(b, calc.top - box.top - 4); }
    for (const id of ['panel', 'aimb', 'ask', 'do']) { const q = vis(id); if (!q) continue; if (wide && (id === 'panel' || (q.width < W * .5 && q.height > H * .24))) r = Math.min(r, q.left - box.left); else if (wide && H < 480 && q.left - box.left > W * .5) r = Math.min(r, q.left - box.left); else b = Math.min(b, q.top - box.top - 6); }
    if (b - t < H * .2) b = t + H * .2; if (r - l < W * .3) l = Math.max(0, r - W * .3); free = { x: l, y: t, w: r - l, h: b - t };
  }
  const k = {
    THREE, V, P, INK, Batch, plate, text, at, scene, cam, sfx, rnd, clamp, $, make,
    get W() { return W; }, get H() { return H; }, get time() { return time; }, get run() { return run; }, get tall() { return W / H < .9; },
    // カメラ。at を中心に、幅 w・高さ h が画面のあいている所におさまるように引く
    look(o, cut = false) { if (o.at) view.at.set(...o.at); if (o.dir) view.dir.set(...o.dir); if (o.w) view.w = o.w; if (o.h) view.h = o.h; if (cut) snap = true; },
    // 文字の札。pos は座標か、座標を返す関数
    label(id, txt, pos, cls = '') { let e = labels.get(id); if (!e) { e = { n: make('div', 'tag') }; $('tags').append(e.n); labels.set(id, e); } if (e.txt !== txt) { e.n.textContent = e.txt = txt; e.w = 0; } if (e.cls !== cls) { e.n.className = `tag ${cls}`; e.cls = cls; e.w = 0; } e.pos = pos; e.n.hidden = false; return e.n; },
    unlabel(...ids) { for (const [id, e] of [...labels]) if (!ids.length || ids.some((x) => id === x || (x.endsWith('*') && id.startsWith(x.slice(0, -1))))) { e.n.remove(); labels.delete(id); } },
    px(p) { const q = (typeof p === 'function' ? p() : p).clone().project(cam); return [(q.x * .5 + .5) * W, (.5 - q.y * .5) * H, q.z]; },
    // タップできるもの [{ pos, r(px), on }]。いちばん近いものが反応する
    taps(list) { targets = list ?? []; },
    tapPx: (t) => { const [x, y] = k.px(t.pos); return [x, y]; },
    // 指の位置を、面の上の点にする。axis='z' なら z=c の面、'y' なら y=c の面
    point(e, axis = 'z', c = 0) { const b = canvas.getBoundingClientRect(), ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), cam); const pl = new THREE.Plane(axis === 'z' ? V(0, 0, 1) : V(0, 1, 0), -c); return ray.ray.intersectPlane(pl, V(0, 0, 0)); },
    onDrag(d) { drag = d; }, onKey: null, onDown: null,
    // 時間。べつの場面に移ったら、待っていた続きは動かない
    wait: (s) => new Promise((f) => timers.push({ t: s, run, f })),
    fresh() { run++; timers.length = 0; targets = []; drag = null; k.onKey = k.onDown = null; return run; },
    puff(p, n = 6, s = 1, color) { for (let i = 0; i < n; i++) { const q = emit(puffs, p.clone().add(V(rnd(-.2, .2), rnd(-.1, .2), rnd(0, .3)).multiplyScalar(s)), V(rnd(-1.8, 1.8), rnd(.2, 2), rnd(-.6, 1.2)).multiplyScalar(s), V(0, 0, 0), rnd(.35, .6)); q.s = s * rnd(.6, 1.1); } },
    party(c = V(0, 5, 0), w = 3) { for (let i = 0; i < conf.length; i++) emit(conf, c.clone().add(V(rnd(-w, w), rnd(0, 3), rnd(-w * .5, w * .5))), V(0, -rnd(.5, 1.4), 0), V(rnd(-6, 6), rnd(-6, 6), rnd(-6, 6)), rnd(3, 5)); },
    panel(...nodes) { const p = $('panel'); p.replaceChildren(...nodes.filter(Boolean)); p.hidden = !nodes.length; }, btn(label, on, cls = 'sub') { const b = make('button', cls, label); b.type = 'button'; b.addEventListener('click', () => { if (!b.disabled) on(b); }); return b; },
    add(o) { scene.add(o); return o; },
    batch(f, shadow = true) { const b = new Batch(); f(b); return b.done(shadow); },
    drop(o) { if (!o) return; scene.remove(o); o.removeFromParent(); o.traverse((x) => { x.geometry?.dispose(); if (x.material?.map) { x.material.map.dispose(); x.material.dispose(); } }); },
    set active(v) { if (v && !active) snap = true; active = v; $('tags').hidden = false; for (const e of labels.values()) e.n.hidden = !v; }, get active() { return active; },
    size(w, h) { W = w; H = h; snap = true; tick = 0; },
    step(dt) {
      time += dt; for (let i = 0; i < timers.length; i++) { const q = timers[i]; if (q.run !== run) { timers.splice(i--, 1); continue; } if ((q.t -= dt) <= 0) { timers.splice(i--, 1); q.f(); } }
      for (const q of puffs) if (q.life > 0) { q.life -= dt; q.g.position.addScaledVector(q.v, dt); q.g.scale.setScalar(Math.max(.01, (q.s ?? 1) * q.life / q.max)); if (q.life <= 0) q.g.visible = false; }
      for (const q of conf) if (q.life > 0) { q.life -= dt; q.v.x = Math.sin(time * 3 + q.w.x) * .6; q.g.position.addScaledVector(q.v, dt); q.g.rotation.x += q.w.x * dt; q.g.rotation.z += q.w.z * dt; if (q.life <= 0) q.g.visible = false; }
    },
    render(r, shake = 0) {
      if (tick-- <= 0) { measure(); tick = 8; }
      const tv = Math.tan(cam.fov * Math.PI / 360), d = Math.max(view.w / (2 * tv * (W / H) * (free.w / W)), view.h / (2 * tv * (free.h / H))), q = snap ? 1 : .09, cx = W / 2 - (free.x + free.w / 2), cy = H / 2 - (free.y + free.h / 2);
      now.at.lerp(view.at, q); now.dir.lerp(view.dir, q); now.d += (d - now.d) * q; now.cx += (cx - now.cx) * q; now.cy += (cy - now.cy) * q; snap = false;
      cam.aspect = W / H; cam.position.copy(now.at).addScaledVector(now.dir.clone().normalize(), now.d); if (shake) { cam.position.x += Math.sin(time * 71) * shake; cam.position.y += Math.sin(time * 93) * shake; } cam.lookAt(now.at); cam.setViewOffset(W, H, now.cx, now.cy, W, H); cam.updateMatrixWorld(); r.render(scene, cam);
      for (const e of labels.values()) { const [x, y, z] = k.px(e.pos); e.w ||= e.n.offsetWidth; e.h = e.n.offsetHeight; e.n.style.visibility = z > 1 ? 'hidden' : ''; e.n.style.transform = `translate(${clamp(x - e.w / 2, 4, Math.max(4, W - e.w - 4))}px,${y - e.h / 2}px)`; }
    },
  };
  // ---- 指とキー ----
  const pxy = (e) => { const b = canvas.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  canvas.addEventListener('pointerdown', (e) => {
    if (!active || k.locked?.()) return; const [x, y] = pxy(e); if (drag?.down?.(e, x, y)) { drag.held = true; canvas.setPointerCapture(e.pointerId); return; }
    let best = null, bd = 1e9; for (const t of targets) { const [a, b] = k.px(t.pos), d = Math.hypot(a - x, b - y); if (d < (t.r ?? 46) && d < bd) { best = t; bd = d; } } if (best) best.on(best); else k.onDown?.(x, y, e);
  });
  canvas.addEventListener('pointermove', (e) => { if (active && drag?.held) drag.move?.(e, ...pxy(e)); }); for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, (e) => { if (drag?.held) { drag.held = false; drag.up?.(e, ...pxy(e)); } });
  addEventListener('keydown', (e) => { if (active && !k.locked?.() && !e.target.closest?.('button,input')) k.onKey?.(e); });
  return k;
}

// ---- 学習ゲーム ----
// def(k) は { run(), step(dt)?, auto()? } を返す。run が終わったら読み解くへ進む
export function createLesson({ canvas, onDone, v }, name, def) {
  const k = createKit(canvas); let on = false, total = 0, asked = null;
  k.tell = (s) => { $('tell').textContent = s; };
  k.dots = (n, i) => { total = n; $('dots').replaceChildren(...Array.from({ length: n }, (_, j) => make('span', j < i ? 'on' : ''))); $('dots').setAttribute('aria-label', `${n}問のうち${i}問クリア`); };
  const show = (q, list, cls) => { $('askq').textContent = q; $('askq').hidden = !q; $('opts').className = cls; $('opts').replaceChildren(...list); $('ask').hidden = false; };
  k.next = (label = 'つぎへ') => { const id = k.run; return new Promise((f) => { asked = { next: true }; show('', [k.btn(label, () => { $('ask').hidden = true; asked = null; sfx('key'); if (id === k.run) f(); }, 'go')], ''); }); };
  // えらぶ問題。まちがえたら why を見て、そのままやり直す
  k.choose = (q, o, ok, why, keep = false) => { const id = k.run; return new Promise((f) => { asked = { ok: String(ok) }; const long = o.some((x) => String(x).length > (o.length > 2 ? 3 : 5) && typeof x !== 'number'); show(q, (keep ? o : mix(o)).map((x) => k.btn(typeof x === 'number' ? num(x) : x, (b) => { if (id !== k.run) return; if (x === ok) { sfx('right'); $('ask').hidden = true; asked = null; f(x); } else { sfx('miss'); b.disabled = true; k.tell(typeof why === 'function' ? why(x) : why); } }, long ? 'opt3 long' : 'opt3')), long ? 'col' : ''); }); };
  k.hideAsk = () => { $('ask').hidden = true; asked = null; };
  const game = def(k, v);
  function stop() { on = false; k.fresh(); k.unlabel(); k.panel(); k.hideAsk(); k.active = false; $('learn').hidden = true; }
  async function start() { $('lname').textContent = `学習　${name}`; for (const i of ['cutlab', 'labL', 'labR', 'do', 'ask', 't0', 't1', 't2', 't3']) $(i).hidden = true; $('learn').hidden = false; on = true; k.active = true; const id = k.fresh(); k.run0 = id; await game.run(); if (on) { stop(); onDone(); } }
  $('skip').addEventListener('click', () => { if (on) { stop(); onDone(); } });
  return { start, step(dt) { k.step(dt); game.step?.(dt); }, render: (r) => k.render(r), size: k.size, get on() { return on; }, state: () => ({ game: on ? 'kit' : null, name, asked, total, auto: on && !asked ? game.auto?.() ?? null : null }) };
}

// ---- ボス戦 ----
// def(k, shell) は { begin(i), step(dt), finale(), auto()? } を返す
export function createStage(shell, def) {
  const k = createKit(shell.canvas); let step = 0, shown = null; k.locked = () => shell.panelOpen; k.shell = shell;
  k.q = (i = step) => shell.v.quest.think[i]; k.spec = (i = step) => shell.v.play.think[i]; k.count = shell.v.quest.think.length;
  // 問題を上の帯に出す。答えは、ゲームの中で出してもらう
  k.ask = (i, onReveal, left = '') => { $('aim').hidden = $('aimb').hidden = false; $('aimq').textContent = k.q(i).q; $('aimm').textContent = shell.v.memo[i] ?? ''; $('aimm').hidden = !shell.v.memo[i]; $('aimn').textContent = left; shown = onReveal; };
  k.unask = () => { $('aim').hidden = $('aimb').hidden = true; shown = null; };
  // ゲームの中で出した答えを判定する。'correct' 'wrong' 'lost'
  k.submit = async (input) => { const r = shell.answer(input); if (r === 'correct') { k.unask(); sfx('right'); shell.pow('正解!'); return r; } if (r === 'repeat') { shell.tip('それは、さっきためした答え。'); return r; } shell.shake(); shell.tip('ざんねん、ちがうみたい。やる気が1つ減った'); if (shell.state.status === 'lost') { const f = shown; k.unask(); await shell.lost(); shell.tip(''); k.ask(step, f); return 'lost'; } return 'wrong'; };
  // 問題の紙で答えてもらう。正解か、答えを見たら進む
  k.paper = async () => { shell.tip(''); const r = await shell.ask(); return r; };
  k.note = () => k.q().note ?? ''; k.tried = () => shell.state.tried.flatMap((t) => { try { return JSON.parse(t).map(Number); } catch { return []; } });
  k.next = () => { k.unask(); k.panel(); shell.tip(''); shell.advance(); };
  const hint = async () => { if (shown && await shell.hintCard()) { const f = shown; k.unask(); f(); } };
  $('aimhint').addEventListener('click', () => { if (k.active) hint(); }); $('aimre').addEventListener('click', () => { if (k.active) shell.review(); });
  const game = def(k, shell);
  return {
    begin(i) { step = i; k.active = true; k.fresh(); k.panel(); k.unlabel(); k.unask(); game.begin(i); }, finale() { k.active = true; k.fresh(); k.panel(); k.unlabel(); k.unask(); game.finale(); },
    step(dt) { k.step(dt); game.step?.(dt); }, render(r) { k.render(r, shell.shakeAmount); const f = game.foe?.(); if (f) shell.placeSay(...f, k.cam, k.top); }, size: k.size, stop() { k.unask(); k.panel(); k.unlabel(); },
    state: () => ({ mode: 'kit', step, auto: game.auto?.() ?? null, calls: undefined }),
  };
}
