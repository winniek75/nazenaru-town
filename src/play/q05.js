// クエスト5　スッカラカン太郎。学習：利益つみ上げ　ボス戦：大砲をならべて金庫を守る、防衛ゲーム
import { createStage, createLesson, lights, mix, num } from './kit.js';
import { THREE, hero, melon } from './lib.js';
import { purse, sign } from './foes.js';

// ---- 学習：利益つみ上げ ----
function tower(k) {
  const { V, P, INK, scene } = k, RENT = 200, TALL = 3.4, up = (c) => c / RENT * TALL; lights(scene, { sky: 0xffb85a });
  k.add(k.batch((b) => { b.box(20, 10, .3, 0xffca78, [0, 5, -2.6], undefined, .05, false); for (let i = -5; i < 6; i++) b.box(.4, 10, .05, 0xffbe60, [i * 1.6, 5, -2.43], undefined, .01, false); b.box(14, .5, 4.6, 0xc4602f, [0, -.25, 0], undefined, .1); b.box(1.9, .16, 1.5, 0x55246f, [1.35, .08, 0], undefined, .05); b.box(1.9, .16, 1.5, 0x8a4a2c, [-1.35, .08, 0], undefined, .05); }));
  const H = hero(); H.root.position.set(0, 0, -1.5); scene.add(H.root); const line = k.add(k.batch((b) => { for (let i = 0; i < 9; i++) b.box(.26, .09, .09, P.jp, [.15 + i * .34, TALL + .18, .8], undefined, .02); }));
  let price = 100, cost = 60, sold = 0, blocks = [], task = null, jump = 0, goal = 5, busy = 0;
  const wipe = () => { blocks.forEach((b) => k.drop(b.g)); blocks = []; sold = 0; tags(); }, gain = () => price - cost;
  const tags = () => { k.label('cost', `材料代 ${num(cost * sold)}`, V(-1.35, -.15, 1.4), 'small'); k.label('gain', `利益 ${num(gain() * sold)}`, V(1.35, -.15, 1.4), gain() * sold >= RENT ? 'ok' : ''); k.label('rent', `家賃 ${RENT}`, V(2.35, TALL + .55, .8), 'hot small'); k.label('sold', `${sold}個　売上 ${num(price * sold)}`, V(0, TALL + 1.25, 0), 'dark'); };
  const brick = (h, c, x, y, d) => { const g = k.batch((b) => { b.box(1.45, h - .03, 1.05, c, [0, 0, 0], undefined, .07); b.box(1.1, Math.max(.03, h * .25), 1.07, 0xffffff, [0, h * .2, 0], undefined, .02, false); }); g.position.set(0, TALL + 1.6, 0); scene.add(g); blocks.push({ g, x, y, t: -d }); };
  function sell() { sold++; const n = sold - 1; brick(up(gain()), P.money, 1.35, .16 + up(gain()) * (n + .5), .12); const row = Math.floor(n / 1); brick(.22, 0x9fb0c8, -1.35, .16 + .22 * (row + .5), 0); k.sfx('coin'); jump = .35; tags(); }
  const until = (f, label = '1個売る!') => new Promise((ok) => { k.panel(k.btn(label, () => { if (!task || busy > 0) return; busy = .16; sell(); if (f()) { task = null; k.panel(); setTimeout(() => {}, 0); k.wait(.6).then(ok); } }, 'go')); task = f; });
  const set = (p, c) => { price = p; cost = c; wipe(); };
  return {
    async run() {
      k.look({ at: [.1, 2.4, 0], w: 5.9, h: 5.9, dir: [0, .12, 1] }, true); k.dots(4, 0); set(100, 60); k.tell('パンを1個100コインで売る。60コインは材料代、のこり40コインが利益。利益を、家賃200コインの線までつみ上げよう!');
      await until(() => gain() * sold >= RENT); k.sfx('right'); k.tell('5個で、家賃の線にとどいた! 売れたお金ぜんぶが「売上」、材料代をひいたのこりが「利益」だよ。'); await k.next(); k.dots(4, 1);
      await k.choose('5個売ったときの「売上」は?', [500, 200, 300], 500, '売上は、売れたお金ぜんぶ。100コインが5個ぶん。'); k.tell('売上は500コイン。でも、家賃をはらえるのは「利益」の200コインのほう。売上と利益は、ちがうんだね。'); await k.next(); k.dots(4, 2);
      set(120, 90); k.tell('こんどは、売値120コイン、材料代90コイン。1個の利益は30コイン。家賃200コインをはらうには?'); await k.choose('少なくとも何個売る?', [5, 6, 7], 7, (x) => `${x}個だと、利益は${30 * x}コイン。まだ${200 - 30 * x}コイン足りないよ。`); k.tell('たしかめよう! 6個だと180コイン。7個目で…'); await until(() => sold >= 7); k.sfx('right'); k.tell('7個で210コイン! 足りないときは、あと1個。わり切れないときは「切り上げる」んだね。'); await k.next(); k.dots(4, 3);
      set(120, 70); k.tell('材料をむだなく使って、材料代が70コインに下がった! 1個の利益は50コイン。線までつみ上げてみよう。'); await until(() => gain() * sold >= RENT); k.sfx('right'); await k.choose('材料代が下がると、家賃にとどくまでの個数は?', ['少なくなる', '多くなる', '変わらない'], '少なくなる', 'さっきは7個。こんどは、何個でとどいた?'); k.dots(4, 4); k.sfx('win'); jump = 2; k.tell('4個でとどいたね! 売上が同じでも、材料代しだいで、のこるお金は変わる。準備ばっちり!'); await k.next('すすむ');
    },
    step(dt) { busy = Math.max(0, busy - dt); jump = Math.max(0, jump - dt); H.root.position.y = jump > 0 ? Math.abs(Math.sin(k.time * 10)) * .3 : 0; H.left.rotation.z = jump > 0 ? -2.2 : 0; H.right.rotation.z = jump > 0 ? .2 : -1.2; for (const b of blocks) { b.t += dt; if (b.t < 0) { b.g.visible = false; continue; } b.g.visible = true; const f = Math.min(1, b.t / .4); b.g.position.set(b.x * Math.min(1, f * 1.6), TALL + 1.6 + (b.y - TALL - 1.6) * f * f, 0); b.g.scale.y = f >= 1 ? 1 + Math.max(0, .5 - b.t) * .3 : 1; } line.position.z = Math.sin(k.time * 4) * .03; },
    auto: () => (task ? { css: '#panel .go', what: 'sell' + price + cost, w: 260 } : null),
  };
}

// ---- ボス戦：金庫を守れ ----
const LX = [-1.75, 0, 1.75], SZ = [1.5, .35, -.8], WAVE = [[2, 1, 0], [3, 1, 1], [4, 2, 1], [4, 3, 2]], GUNS = [3, 4, 5, 6], START = -6.6, END = 2.7;
function vault(k, shell) {
  const { V, P, INK, scene } = k; lights(scene, { sky: 0x2a1f5c, hemi: [0xe6dcff, 0x5a3a8a, 1.8], sun: [-5, 11, 6], size: 9 });
  k.add(k.batch((b) => { b.box(9, .4, 13, 0x4a3a8a, [0, -.22, -1.6], undefined, .1); for (const x of LX) { b.box(1.5, .1, 11.4, 0x6a56b0, [x, .0, -1.9], undefined, .05); for (let i = 0; i < 6; i++) b.box(.9, .03, .08, 0x8a78cc, [x, .06, -6.6 + i * 1.5], undefined, .01, false); } for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { b.cyl(.3, .36, 2.4, 0x3a2a78, [s * 4.0, 1.1, -7 + i * 2]); b.ball(.22, P.money, [s * 4.0, 2.5, -7 + i * 2]); } b.box(9, 4.6, .4, 0x3a2a78, [0, 2.1, -8], undefined, .1); b.box(2.6, 2.8, .2, INK, [0, 1.4, -7.75], undefined, .2); }));
  // 金庫
  const safe = k.batch((b) => { b.box(5.4, 1.7, 1.2, 0x2d63c4, [0, .85, 0], undefined, .16); b.box(4.9, 1.3, .1, 0x3f7fe0, [0, .85, -.6], undefined, .1); b.add(new THREE.TorusGeometry(.4, .1, 8, 24), P.money, [0, .9, -.72]); for (let i = 0; i < 12; i++) b.cyl(.28, .28, .12, 0xffc21f, [-2 + (i % 6) * .8, 1.78 + Math.floor(i / 6) * .12, -.1 + (i % 2) * .25]); }); safe.position.set(0, 0, 3.7); scene.add(safe); const H = hero(); H.root.scale.setScalar(.75); H.root.position.set(2.0, 1.7, 3.8); H.root.rotation.y = Math.PI; scene.add(H.root);
  const boss = purse(); boss.root.position.set(0, .5, -7.2); boss.root.scale.setScalar(1.25); scene.add(boss.root); const mob = Array.from({ length: 10 }, () => { const m = purse(); m.root.scale.setScalar(.5); m.root.visible = false; scene.add(m.root); return { m, on: false, hp: 0, z: 0, lane: 0, hurt: 0, wait: 0 }; });
  const pads = LX.flatMap((x, l) => SZ.map((z, s) => { const g = k.batch((b) => b.cyl(.5, .5, .07, 0xfff1d6, [0, .07, 0])); g.position.set(x, 0, z); scene.add(g); return { x, z, l, s, g, gun: null, cd: 0 }; })), balls = Array.from({ length: 18 }, () => { const g = k.batch((b) => melon(b, [0, 0, 0], .62)); g.visible = false; scene.add(g); return { g, on: false }; });
  const mkGun = () => k.batch((b) => { b.cyl(.36, .42, .3, 0x55246f, [0, .22, 0]); b.ball(.34, 0xe0703c, [0, .5, 0]); b.cyl(.17, .24, .72, 0xd98a3d, [0, .66, -.36], [-Math.PI / 2 + .25, 0, 0]); b.cyl(.2, .2, .1, 0xffe0a0, [0, .75, -.7], [-Math.PI / 2 + .25, 0, 0]); b.ball(.07, P.money, [0, .86, 0]); });
  let mode = 'idle', step = 0, counts = [0, 0, 0], left = 0, total = 0, queue = [], leaks = 0, hits = 0, end = null, extra = 0, clock = 0;
  const used = () => pads.filter((p) => p.gun).length, info = () => { counts.forEach((n, l) => k.label(`f${l}`, n ? `×${n}` : '0', V(LX[l], 1.1, -4.6), n > 2 ? 'hot' : n ? 'ok' : 'dark small')); const r = total - used(); const b = k.$('panel').querySelector('.go'); if (b) b.textContent = r ? `大砲を、あと${r}台おこう` : 'まもれ!'; if (b) b.disabled = r > 0; };
  function plan(i) {
    mode = 'plan'; step = i; clearGuns(); counts = mix(WAVE[Math.min(3, i)]); total = GUNS[Math.min(3, i)] + extra; k.look({ at: [0, .6, -1.4], w: 5.7, h: 9.6, dir: [0, 1.35, 1] }); k.panel(k.btn('', start, 'go')); info(); shell.tip('太郎が多い道に、パン大砲を多くおこう。丸い台をタップ!');
    k.taps(pads.map((p) => ({ pos: V(p.x, .2, p.z), r: 40, on: () => { if (mode !== 'plan') return; if (p.gun) { k.drop(p.gun); p.gun = null; k.sfx('key'); } else if (used() < total) { p.gun = mkGun(); p.gun.position.set(p.x, .05, p.z); scene.add(p.gun); p.cd = .3; k.sfx('pick'); k.puff(V(p.x, .4, p.z), 3, .5); } else { k.sfx('miss'); shell.tip('もう大砲がないよ。おいた大砲をタップすると、どかせる'); } info(); } })));
  }
  const clearGuns = () => pads.forEach((p) => { if (p.gun) { k.drop(p.gun); p.gun = null; } });
  function start() { if (mode !== 'plan' || used() < total) return; mode = 'wave'; clock = 0; leaks = 0; k.panel(); k.unlabel(); shell.tip('太郎をタップしても、たたけるよ!'); queue = counts.flatMap((n, l) => Array.from({ length: n }, (_, j) => ({ lane: l, t: .4 + j * 1.25 + l * .25 }))); k.sfx('roll'); k.taps(mob.map((m) => ({ pos: () => (m.on ? m.m.root.position.clone().add(V(0, .5, 0)) : V(0, -50, 0)), r: 44, on: () => { if (m.on) hurt(m, .5); } }))); }
  function hurt(m, d) { m.hp -= d; m.hurt = .18; k.sfx('bonk'); k.puff(m.m.root.position.clone().add(V(0, .7, .3)), 3, .5); if (m.hp <= 0) { m.on = false; m.m.root.visible = false; k.puff(m.m.root.position.clone().add(V(0, .5, 0)), 8, .9); k.sfx('coin'); } }
  async function over() { mode = 'over'; k.taps([]); if (leaks) { k.sfx('lose'); shell.tip(`${leaks}ひきに、コインをかじられた! 大砲を1台ふやして、もう一度`); extra++; await k.wait(2.4); plan(step); return; } extra = 0; const f = end; end = null; f?.(); }
  k.look({ at: [0, 1, -3], w: 6, h: 7, dir: [0, .5, 1] }, true);
  return {
    foe: () => [0, 3.6, -7],
    async begin(i) {
      const id = k.run; step = i; mode = 'idle'; extra = 0; clearGuns(); mob.forEach((m) => { m.on = false; m.m.root.visible = false; }); k.look({ at: [0, 1.2, -5], w: 5, h: 5.5, dir: [0, .4, 1] }); await k.paper(); if (id !== k.run) return; const note = k.note(); if (note) { shell.tip(note); await k.wait(4); }
      plan(i); await new Promise((f) => { end = f; }); if (id !== k.run) return; k.sfx('right'); shell.tip(''); k.party(V(0, 3, 1), 2); clearGuns(); shell.say(['むむ、はいれないカラン', 'コインのいいにおい…', '利益が、たまってる!?', 'せ、せまくなってきた!'][i], 2.2); await k.wait(2.3); k.next();
    },
    finale() { mode = 'win'; clearGuns(); boss.root.position.set(0, .5, -1.5); k.party(V(0, 4, 0), 3); k.look({ at: [0, 1.5, -.5], w: 5, h: 5, dir: [0, .35, 1] }); shell.say('金庫がいっぱい! 住めないカラ〜ン', 3.4); },
    step(dt) {
      boss.step(k.time, step / k.count); if (mode === 'win') { boss.root.position.z = Math.max(-11, boss.root.position.z - dt * .9); boss.root.rotation.y = Math.min(Math.PI, boss.root.rotation.y + dt * 2); } H.root.position.y = 1.7 + (mode === 'win' ? Math.abs(Math.sin(k.time * 7)) * .3 : 0); H.right.rotation.z = -.6; for (const p of pads) p.g.scale.setScalar(mode === 'plan' && !p.gun ? 1 + Math.sin(k.time * 4 + p.s) * .06 : 1);
      if (mode === 'wave' && !shell.panelOpen) {
        clock += dt; while (queue.length && queue.some((q) => q.t <= clock)) { const j = queue.findIndex((q) => q.t <= clock), [q] = queue.splice(j, 1), m = mob.find((x) => !x.on); if (m) { m.on = true; m.hp = 3; m.lane = q.lane; m.z = START; m.m.root.visible = true; } }
        for (const m of mob) if (m.on) { m.hurt = Math.max(0, m.hurt - dt); m.z += dt * (m.hurt ? .15 : .95); m.m.step(k.time + m.lane, 0); m.m.root.position.set(LX[m.lane], .28 + Math.abs(Math.sin(k.time * 8 + m.lane)) * .12, m.z); m.m.root.scale.setScalar(.5 * (1 + m.hurt)); if (m.z >= END) { m.on = false; m.m.root.visible = false; leaks++; k.sfx('miss'); shell.shake(); k.puff(V(LX[m.lane], 1.2, END), 6); } }
        for (const p of pads) if (p.gun) { p.cd -= dt; const m = mob.filter((x) => x.on && x.lane === p.l && x.z < p.z - .3).sort((a, b) => b.z - a.z)[0]; p.gun.position.z = p.z + Math.max(0, p.cd - .95) * .6; if (m && p.cd <= 0) { p.cd = 1.2; const b = balls.find((q) => !q.on); if (b) { b.on = true; b.g.visible = true; b.l = p.l; b.g.position.set(p.x, .75, p.z - .8); k.sfx('toss'); } } }
        if (!queue.length && mob.every((m) => !m.on)) over();
      }
      for (const b of balls) if (b.on) { b.g.position.z -= dt * 9; b.g.rotation.x -= dt * 12; const m = mob.find((x) => x.on && x.lane === b.l && Math.abs(x.z - b.g.position.z) < .45); if (m) { hurt(m, 1); b.on = false; } if (b.g.position.z < -8) b.on = false; b.g.visible = b.on; }
    },
    auto() { if (mode !== 'plan') return mode === 'wave' ? (() => { const m = mob.find((x) => x.on && x.z > 0); return m ? { tap: k.px(m.m.root.position.clone().add(V(0, .5, 0))).slice(0, 2), what: 'bonk', w: 250 } : { what: 'wave', w: 150 }; })() : null; if (used() >= total) return { css: '#panel .go', what: 'guard' }; const want = counts.map((n, l) => n / (1 + pads.filter((p) => p.l === l && p.gun).length)), l = [0, 1, 2].filter((x) => pads.some((p) => p.l === x && !p.gun)).sort((a, b) => want[b] - want[a])[0], p = pads.find((q) => q.l === l && !q.gun); return { tap: k.px(V(p.x, .2, p.z)).slice(0, 2), what: 'put' }; },
  };
}
export const lesson = (o) => createLesson(o, '利益つみ上げ', tower), stage = (shell) => createStage(shell, vault);
