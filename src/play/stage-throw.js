// クエスト1のボス戦。計算が合うと焼きたてパンが出る。走って拾い、男爵に投げて盾を割る。
import { THREE, V, P, INK, Batch, plate, text, at, melon, baron, hero, price, town, pool, emit, makePuff, makeConfetti } from './lib.js';
import { think, sfx } from './sound.js';

const $ = (id) => document.getElementById(id), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), rnd = (a, b) => a + Math.random() * (b - a);

export function createThrow(shell) {
  const { canvas, box } = shell; let active = false;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(46, 1, .1, 120), add = (o) => { scene.add(o); return o; };
  const { lamps } = town(scene);
  add(at(plate(1.06, 1.3, (x, w) => { text(x, 'メロンパン', w / 2, .2, .17, '#fff1d6'); text(x, String(shell.v.num.P), w / 2, .58, .4, '#ffd84a'); text(x, 'コイン', w / 2, .9, .18, '#fff1d6'); }), [-2.58, .88, -3.045], [-.16, .42, 0]));
  const B = baron(), H = hero(); add(B.root); add(H.root); for (const m of [B, H]) m.root.traverse((o) => { o.receiveShadow = false; }); B.root.scale.setScalar(1.05); H.root.scale.setScalar(.9);
  const loafB = new Batch(); melon(loafB, [0, 0, 0], 1.25, [.3, 0, .1]); const loaf = add(loafB.done()); let tag = null;
  // 目印の輪と矢印
  const ring = add(new THREE.Mesh(new THREE.RingGeometry(.5, .64, 32), new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: .95 }))); ring.rotation.x = -Math.PI / 2; ring.position.y = .03;
  const ab = new Batch(); ab.add(new THREE.ConeGeometry(.24, .34, 4), P.money, [0, 0, 0], [Math.PI, 0, 0]); ab.box(.17, .28, .17, P.money, [0, .28, 0]); const arrow = add(ab.done(false));
  const puffs = pool(scene, 14, makePuff), conf = pool(scene, 36, makeConfetti);
  const bits = pool(scene, 16, (i) => { const b = new Batch(); b.box(.75 - (i % 3) * .18, .15, .1, i % 4 === 0 ? 0xffd84a : i % 2 ? 0x8f99b6 : 0xc9d1e6); return b.done(false); });
  const rocks = pool(scene, 3, () => { const b = new Batch(); b.add(new THREE.DodecahedronGeometry(.34), 0xc98343); for (let i = 0; i < 6; i++) b.ball(.06, 0x6b3416, [Math.sin(i * 2) * .28, Math.cos(i * 3) * .28, Math.cos(i * 2) * .2], undefined, undefined, false); return b.done(); });
  const puff = (x, z, s = 1) => { const q = emit(puffs, V(x, .12, z), V(rnd(-.4, .4), rnd(.3, .7), rnd(-.1, .5)), V(0, 0, 0), .5); q.s = s; };

  // ---- 遊びの状態 ----
  const me = { x: 0, z: 3.6, vx: 0, vz: 0, face: Math.PI, slip: 0, swing: 0, run: 0 }, bo = { x: 0, z: -1.2, tx: 0, tz: -1.2, wait: 1, vx: 0, vz: 0, stun: 0, wind: 0, run: 0 };
  const bread = { s: 'none', t: 0, T: 1, a: V(0, 0, 0), b: V(0, 0, 0), x: 0, z: 0, aim: false };
  let mode = 'idle', round = 0, miss = 0, freeze = 0, shake = 0, time = 0, off = 0, slow = 1, after = null, rockT = 3;
  const keys = new Set(), stick = { id: null, x: 0, y: 0, ox: 0, oy: 0 };
  const later = (t, f) => { after = { t, f }; };
  const say = (s, t = 2) => { $('say').textContent = s; $('say').hidden = false; say.t = t; };
  function tip(s) { $('tip').textContent = s; $('tip').hidden = !s; }
  function act() { const b = $('act'); b.disabled = bread.s !== 'hand'; }
  function newTag(n) { if (tag) { scene.remove(tag); tag.material.map.dispose(); tag.material.dispose(); tag.geometry.dispose(); } tag = add(price(n)); }

  // 問題に答えるあいだは、町がほぼ止まる。正解すると、答えの値札がついたパンが落ちてくる。
  async function begin(i) {
    active = true; round = i; B.shields.forEach((s, k) => { s.visible = k >= i; }); mode = 'calc'; bread.s = 'none'; keys.clear(); drop(); act(); tip(''); think(true);
    $('stick').hidden = $('act').hidden = false; $('act').textContent = '投げる';
    await shell.ask(); think(false); mode = 'act'; miss = 0; rockT = 2.6; newTag(shell.v.play.think[i].n);
    bread.s = 'ground'; const side = me.x > 0 ? -1 : 1; bread.x = clamp(me.x + side * rnd(1.5, 2.1), -2.1, 2.1); bread.z = clamp(rnd(2.2, 4), 1.8, 4.2); bread.drop = 1; tip('焼きたてパンだ! 走って取ろう'); say(['そ、そのねだんは…!', '売り上げ計算だと!?', 'もうけが出るだと!?'][i]);
  }
  // ---- 動き ----
  function toss() {
    if (mode !== 'act' || bread.s !== 'hand' || me.slip > 0) return; sfx('toss'); me.swing = .32; H.hand.getWorldPosition(bread.a); bread.aim = miss >= 3; bread.b.set(bo.x, 1.2, bo.z + .5); const d = Math.hypot(bo.x - me.x, bo.z - me.z); bread.T = clamp(d * .085, .36, .62); bread.t = 0; bread.s = 'fly'; me.face = Math.atan2(bo.x - me.x, bo.z - me.z); act(); tip('');
  }
  function smash() {
    think(false); const s = B.shields[round], p = V(0, 0, 0); s.getWorldPosition(p); s.visible = false; mode = 'break'; bread.s = 'none'; loaf.visible = false; if (tag) tag.visible = false; sfx('smash'); freeze = shell.shakeOn ? .11 : 0; shake = 1; bo.stun = 1.5; shell.hud(round + 1);
    const c = V(bo.x, 1.4, bo.z + .9); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28; emit(bits, (i % 2 ? c : p).clone().add(V(Math.cos(a) * .3, Math.sin(a) * .3, 0)), V(Math.cos(a) * rnd(2, 4.6), rnd(2.4, 6), rnd(.5, 3.4)), V(rnd(-9, 9), rnd(-9, 9), rnd(-9, 9)), 1.3); }
    for (let i = 0; i < 6; i++) puff(bo.x + rnd(-.9, .9), bo.z + rnd(0, .9), 1.5); shell.pow('バキッ!'); rocks.forEach((q) => { q.life = 0; q.g.visible = false; });
    say(['わ、わしの盾が〜!', 'ぬぬっ、やるな…!', 'カピ…カピ…売り切れだと…!'][round], 2.2); round++;
    later(round < 3 ? 1.9 : 1.5, () => { mode = 'idle'; shell.advance(); });
  }
  function finale() { mode = 'win'; for (let i = 0; i < 36; i++) emit(conf, V(rnd(-2.5, 2.5) + me.x * .5, rnd(3.6, 6.4), rnd(-1, 3.4)), V(rnd(-.5, .5), -rnd(.3, 1), 0), V(rnd(-6, 6), rnd(-6, 6), rnd(-6, 6)), rnd(3, 5)); say('わしの出番がない〜!', 3.5); }

  function step(dt) {
    time += dt; if (after) { after.t -= dt; if (after.t <= 0) { const f = after.f; after = null; f(); } }
    // 主人公
    let ix = (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0) + stick.x, iz = (keys.has('d') ? 1 : 0) - (keys.has('u') ? 1 : 0) + stick.y; const l = Math.hypot(ix, iz); if (l > 1) { ix /= l; iz /= l; } if (mode !== 'act' && mode !== 'break' || me.slip > 0) ix = iz = 0;
    const k = 1 - Math.exp(-dt * 13); me.vx += (ix * 4.3 - me.vx) * k; me.vz += (iz * 4.3 - me.vz) * k; me.x = clamp(me.x + me.vx * dt, -2.65, 2.65); me.z = clamp(me.z + me.vz * dt, 1.1, 5); me.slip = Math.max(0, me.slip - dt); me.swing = Math.max(0, me.swing - dt);
    const sp = Math.hypot(me.vx, me.vz); me.run += dt * (3 + sp * 3.1); if (sp > .5 && me.swing <= 0) { let d = Math.atan2(me.vx, me.vz) - me.face; d = Math.atan2(Math.sin(d), Math.cos(d)); me.face += d * (1 - Math.exp(-dt * 14)); } if (sp > 3 && (me.pf = (me.pf ?? 0) - dt) < 0) { me.pf = .2; puff(me.x, me.z, .7); }
    const g = Math.min(1, sp / 3); H.root.position.set(me.x, Math.abs(Math.sin(me.run)) * .1 * g, me.z); H.root.rotation.set(g * .16, me.slip > 0 ? me.face + me.slip * 14 : me.face, 0); H.legs.forEach((e, i) => { e.rotation.x = Math.sin(me.run + i * Math.PI) * .95 * g; }); H.left.rotation.x = Math.sin(me.run) * .8 * g;
    const hold = bread.s === 'hand'; if (mode === 'win') { H.right.rotation.set(0, 0, .25 + Math.sin(time * 9) * .15); H.left.rotation.set(0, 0, -2.3 - Math.sin(time * 9) * .15); H.root.position.y = Math.abs(Math.sin(time * 6)) * .25; H.root.rotation.y = .1; me.face = 0; } else { H.left.rotation.z = 0; H.right.rotation.z += ((hold || me.swing > 0 ? 0 : -1.75) - H.right.rotation.z) * Math.min(1, dt * 16); H.right.rotation.x = me.swing > 0 ? Math.sin((1 - me.swing / .32) * Math.PI) * 1.7 : hold ? 0 : -Math.sin(me.run) * .6 * g; }
    // 男爵
    const speed = [1.5, 1.9, 2.3][Math.min(2, round)] * (miss >= 2 ? .45 : 1); bo.stun = Math.max(0, bo.stun - dt); let mx = 0, mz = 0;
    if (mode === 'act' && bo.stun <= 0) {
      if (bo.wind > 0) { bo.wind -= dt; if (bo.wind <= 0) { const d = V(me.x - bo.x, 0, me.z - bo.z).normalize(); emit(rocks, V(bo.x, .34, bo.z + .9), d.multiplyScalar(3.5), V(0, 0, 0), 3); sfx('roll'); bo.wait = .6; } }
      else if (bo.wait > 0) bo.wait -= dt; else { const dx = bo.tx - bo.x, dz = bo.tz - bo.z, d = Math.hypot(dx, dz); if (d < .12) { bo.wait = rnd(.35, .95); bo.tx = clamp((me.x > 0 ? -1 : 1) * rnd(-.5, 2), -1.9, 1.9); bo.tz = rnd(-2, -.1); if (Math.abs(bo.tx - bo.x) < 1) bo.tx = bo.x > 0 ? -1.4 : 1.4; } else { mx = dx / d * speed; mz = dz / d * speed; } }
      if (round > 0 && (rockT -= dt) < 0) { rockT = round > 1 ? 3 : 3.8; bo.wind = .75; say('カピカピ玉!', .9); }
    }
    bo.vx += (mx - bo.vx) * Math.min(1, dt * 9); bo.vz += (mz - bo.vz) * Math.min(1, dt * 9); bo.x += bo.vx * dt; bo.z += bo.vz * dt; const bs = Math.hypot(bo.vx, bo.vz); bo.run += dt * (3 + bs * 4.2); if (bs > 1 && (bo.pf = (bo.pf ?? 0) - dt) < 0) { bo.pf = .17; puff(bo.x - Math.sign(bo.vx) * .5, bo.z + .2, 1.1); }
    const gone = mode === 'win' ? Math.min(1, (bo.gone = (bo.gone ?? 0) + dt * .5)) : (bo.gone = 0); const w = bo.wind > 0 ? Math.sin((.75 - bo.wind) / .75 * Math.PI) : 0;
    B.root.position.set(bo.x, .6 + Math.abs(Math.sin(bo.run)) * .13 + w * .35, bo.z - gone * 1); B.root.rotation.set(-w * .25, clamp(bo.vx * .28, -.7, .7) + (bo.stun > 0 ? Math.sin(bo.stun * 13) * .7 * bo.stun : 0), Math.sin(bo.run) * .06 - clamp(bo.vx * .05, -.1, .1) + gone * Math.sin(time * 10) * .12); B.root.scale.set(1.05 + w * .07, (1.05 - w * .09) * (1 - gone * .3), 1.05); B.legs.forEach((e, i) => { e.rotation.x = Math.sin(bo.run + i * Math.PI) * (.25 + Math.min(.7, bs * .4)); }); B.flap(time + bo.run * .25);
    B.shields.forEach((s, i) => { s.position.y = [.95, 1.02, 2.3][i] + Math.sin(time * 2 + i * 2) * .07; s.rotation.z = Math.sin(time * 1.6 + i) * .06 + [.08, -.08, .16][i]; });
    // パン
    if (bread.s === 'ground') { bread.drop = Math.max(0, (bread.drop ?? 0) - dt * 2.2); loaf.position.set(bread.x, .42 + Math.sin(time * 4) * .06 + bread.drop ** 2 * 3.5, bread.z); loaf.rotation.set(0, time * 1.6, 0); if (mode === 'act' && bread.drop < .3 && me.slip <= 0 && Math.hypot(me.x - bread.x, me.z - bread.z) < .8) { bread.s = 'hand'; sfx('pick'); act(); tip(round === 0 && !miss ? '男爵が止まったら「投げる」!' : ''); } }
    else if (bread.s === 'hand') { H.hand.getWorldPosition(loaf.position); loaf.rotation.set(.2, me.face, 0); }
    else if (bread.s === 'fly') { bread.t += dt / bread.T; if (bread.aim) bread.b.set(bo.x, 1.2, bo.z + .5); loaf.position.lerpVectors(bread.a, bread.b, Math.min(1, bread.t)); loaf.position.y += Math.sin(Math.min(1, bread.t) * Math.PI) * .9; loaf.rotation.x -= dt * 16; if ((bread.pf = (bread.pf ?? 0) - dt) < 0) { bread.pf = .05; const q = emit(puffs, loaf.position, V(0, .3, .3), V(0, 0, 0), .3); q.s = .5; }
      if (bread.t >= 1) { if (bread.aim || Math.hypot(bo.x - bread.b.x, bo.z + .5 - bread.b.z) < .82) smash(); else { miss++; sfx('miss'); say(miss === 1 ? 'ふぉっふぉっ、はずれ〜' : miss === 2 ? 'ぜえ、ぜえ…つかれた…' : 'も、もう走れん…', 1.6); const tx = clamp(bread.b.x + rnd(-.5, .5), -2.1, 2.1); bread.s = 'back'; bread.a.copy(loaf.position); bread.b.set(tx, .42, clamp(me.z - .9, 1.5, 4)); bread.t = 0; tip('おしい! パンを拾って、もう一度'); } } }
    else if (bread.s === 'back') { bread.t += dt / .7; loaf.position.lerpVectors(bread.a, bread.b, Math.min(1, bread.t)); loaf.position.y = .42 + Math.abs(Math.cos(Math.min(1, bread.t) * Math.PI * 1.5)) * 1.1 * (1 - bread.t * .6); loaf.rotation.x += dt * 9; if (bread.t >= 1) { bread.s = 'ground'; bread.drop = 0; bread.x = bread.b.x; bread.z = bread.b.z; } }
    loaf.visible = bread.s !== 'none'; if (tag) { tag.visible = loaf.visible; tag.position.copy(loaf.position); tag.position.y += .62; tag.quaternion.copy(cam.quaternion); tag.scale.setScalar(.85); }
    ring.visible = arrow.visible = bread.s === 'ground' && mode === 'act'; ring.position.set(bread.x, .03, bread.z); ring.scale.setScalar(1 + Math.sin(time * 6) * .1); arrow.position.set(bread.x, 1.75 + Math.sin(time * 6) * .13, bread.z); arrow.rotation.y = time * 2;
    // かけら
    for (const q of puffs) if (q.life > 0) { q.life -= dt; q.g.position.addScaledVector(q.v, dt); const a = q.life / q.max; q.g.scale.setScalar(Math.max(.01, (q.s ?? 1) * Math.sin(Math.min(1, a * 1.2) * Math.PI * .8 + .3))); if (q.life <= 0) q.g.visible = false; }
    for (const p of [bits, conf]) for (const q of p) if (q.life > 0) { q.life -= dt; if (p === bits) q.v.y -= 13 * dt; else q.v.x = Math.sin(time * 3 + q.w.x) * .6; q.g.position.addScaledVector(q.v, dt); if (q.g.position.y < .08) { q.g.position.y = .08; q.v.y *= -.4; q.v.x *= .6; q.v.z *= .6; q.w.multiplyScalar(.5); } q.g.rotation.x += q.w.x * dt; q.g.rotation.y += q.w.y * dt; q.g.rotation.z += q.w.z * dt; if (q.life < .3) q.g.scale.setScalar(Math.max(.01, q.life / .3)); if (q.life <= 0) q.g.visible = false; }
    for (const q of rocks) if (q.life > 0) { q.life -= dt; q.g.position.addScaledVector(q.v, dt); q.g.rotation.x += dt * 9; if (Math.random() < dt * 8) puff(q.g.position.x, q.g.position.z, .6); if (mode === 'act' && me.slip <= 0 && Math.hypot(q.g.position.x - me.x, q.g.position.z - me.z) < .62) { me.slip = .8; shake = .4; sfx('bonk'); q.life = 0; if (bread.s === 'hand') { bread.s = 'back'; bread.a.copy(loaf.position); bread.b.set(clamp(me.x + (me.x > 0 ? -1.4 : 1.4), -2.1, 2.1), .42, clamp(me.z, 1.5, 4)); bread.t = 0; act(); tip('パンを落とした! 拾おう'); } } if (q.life <= 0 || q.g.position.z > 7) { q.life = 0; q.g.visible = false; } }
    lamps.forEach((e, i) => { e.rotation.z = Math.sin(time * 1.3 + i) * .06; }); shake = Math.max(0, shake - dt * 2.4); if (say.t > 0 && (say.t -= dt / Math.max(.2, slow)) <= 0) $('say').hidden = true;
  }
  // カメラは後ろから追うだけ。勝手に回らない。
  const cp = V(0, 4.9, 12.4), tmp = V(0, 0, 0); let W = 1, Hh = 1;
  function camera(dt) {
    const tall = W / Hh < .8, e = 1 - Math.exp(-dt * 5), gx = me.x * .66 + bo.x * .2, gz = me.z + (tall ? 8.8 : 7); cp.x += (gx - cp.x) * e; cp.z += (gz - cp.z) * e; cp.y = tall ? 4.9 : 3.9; const s = shell.shakeOn ? shake * shake * .16 : 0; cam.position.set(cp.x + Math.sin(time * 71) * s, cp.y + Math.sin(time * 93) * s, cp.z); cam.rotation.set(tall ? -.255 : -.23, 0, Math.sin(time * 57) * s * .08);
    off += ((shell.panelOpen ? 1 : 0) - off) * Math.min(1, dt * 8); if (off > .01) W / Hh > 1 ? cam.setViewOffset(W, Hh, off * Math.min(190, W * .22), 0, W, Hh) : cam.setViewOffset(W, Hh, 0, off * Hh * .2, W, Hh); else cam.clearViewOffset();
    if (!$('say').hidden) { tmp.set(bo.x, 2.55, bo.z).project(cam); const b = $('say'), bw = b.offsetWidth / 2 + 10; b.style.transform = `translate(${clamp((tmp.x * .5 + .5) * W, bw, W - bw) - b.offsetWidth / 2}px,${clamp((-tmp.y * .5 + .5) * Hh - b.offsetHeight, 84, Hh)}px)`; }
  }
  // ---- 入力 ----
  const drop = () => { stick.id = null; stick.x = stick.y = 0; $('stick').style.transform = ''; $('knob').style.transform = ''; };
  box.addEventListener('pointerdown', (e) => { if (e.target !== canvas || stick.id !== null || !active || shell.panelOpen) return; const b = box.getBoundingClientRect(); stick.id = e.pointerId; stick.ox = e.clientX; stick.oy = e.clientY; canvas.setPointerCapture(e.pointerId); $('stick').style.transform = `translate(${e.clientX - b.left - 76}px,${e.clientY - b.bottom + 78}px)`; });
  canvas.addEventListener('pointermove', (e) => { if (e.pointerId !== stick.id) return; let x = (e.clientX - stick.ox) / 44, y = (e.clientY - stick.oy) / 44; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } const d = l < .14; stick.x = d ? 0 : x; stick.y = d ? 0 : y; $('knob').style.transform = `translate(${x * 30}px,${y * 30}px)`; });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(t, (e) => { if (e.pointerId === stick.id) drop(); });
  $('act').addEventListener('pointerdown', (e) => { e.preventDefault(); toss(); }); $('act').addEventListener('click', (e) => { if (e.detail === 0) toss(); });
  const M = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd' };
  addEventListener('keydown', (e) => { if (!active || shell.panelOpen) return; if (M[e.code]) { keys.add(M[e.code]); e.preventDefault(); } if (e.code === 'Space' && (mode === 'act' || mode === 'break')) { e.preventDefault(); if (!e.repeat) toss(); } });
  addEventListener('keyup', (e) => { if (M[e.code]) keys.delete(M[e.code]); }); addEventListener('blur', () => { keys.clear(); drop(); });
  return { begin, finale, step(dt) { slow += ((mode === 'calc' ? .05 : 1) - slow) * Math.min(1, dt * 10); if (freeze > 0) freeze -= dt; else step(dt * slow); camera(dt); }, render(r) { r.render(scene, cam); }, size(w, h) { W = w; Hh = h; cam.aspect = W / Hh; cam.fov = W / Hh < .62 ? 46 + (.62 - W / Hh) * 34 : 46; cam.updateProjectionMatrix(); }, stop() { active = false; tip(''); $('stick').hidden = $('act').hidden = true; },
    state: () => ({ mode, round, miss, b: bread.s, bx: bread.x, bz: bread.z, mx: me.x, mz: me.z, bvx: bo.vx }) };
}
