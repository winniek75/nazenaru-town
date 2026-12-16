// クエスト6　ヤスすぎ大王ゼロエン。学習：声あつめ　ボス戦：作戦カードバトル
import { createStage, createLesson, lights, mix, num, make } from './kit.js';
import { THREE, wrap, hero, person, shop, sky, ground, melon, bakery } from './lib.js';
import { king, sign } from './foes.js';

// ---- 学習：声あつめ ----
const VOICES = [[1, 'もっと安かったら、毎日買うのに。', '「安かったら」は、値段の話。'], [0, 'やわらかくて、おばあちゃんも食べやすいの。', '「やわらかくて食べやすい」は、値段ではない良さ。'], [0, '店の前に、すわる所があるのがいいね。', '「すわる所」は、値段ではない良さ。'], [1, '3個で300コインなら、得だなあ。', '「300コイン」「得」は、値段の話。'], [0, '袋に、かわいいシールをはってくれるの!', '「シール」は、値段ではない良さ。'], [0, '名前をおぼえてくれて、うれしかった。', '「名前をおぼえてくれる」は、値段ではない良さ。'], [1, 'おこづかいで、ちょうど買えた!', '「おこづかいで買える」は、値段の話。']];
function voices(k) {
  const { V, P, INK, scene } = k; scene.add(k.at(sky(), [4, 11, -30])); scene.add(ground()); lights(scene, { sky: null, hemi: [0xffe6d2, 0x7a4a9a, 1.6] }); scene.add(k.at(bakery(), [0, 0, -3.6]));
  k.add(k.batch((b) => { for (const [x, c] of [[-1.35, P.math], [1.35, P.jp]]) { b.box(1.2, .9, .9, c, [x, .45, 1.9], undefined, .1); b.box(1.0, .06, .7, INK, [x, .91, 1.9], undefined, .02, false); } })); const H = hero(); H.root.position.set(0, 0, 1.35); H.root.scale.setScalar(.85); scene.add(H.root);
  let who = null, side = 0, ok = null, jump = 0; const hearts = []; const come = (i) => { if (who) k.drop(who.g); const g = person(i); g.scale.setScalar(1.25); scene.add(g); who = { g, x: 4.5, t: 0, go: 0 }; };
  return {
    async run() {
      k.look({ at: [0, 1.5, .4], w: 5, h: 4.7, dir: [0, .2, 1] }, true); const list = mix(VOICES); k.dots(list.length, 0); k.label('a', '値段の話', V(-1.35, .45, 2.5), 'cool'); k.label('b', 'ほかの良さ', V(1.35, .45, 2.5), 'hot'); k.tell('お客さんの声を聞いて、「値段の話」と「ほかの良さ」に分けよう。店の強みを見つけるヒントになるよ!'); await k.next('聞いてみる');
      for (let i = 0; i < list.length; i++) { const [price, s, why] = list[i]; come(i); k.tell('この声は、どっちかな?'); k.label('v', `「${s}」`, () => who.g.position.clone().add(V(0, 2.75, 0)), 'say'); await k.choose('', price ? ['値段の話', 'ほかの良さ'] : ['ほかの良さ', '値段の話'], price ? '値段の話' : 'ほかの良さ', `よく聞いてみよう。${why}`, true); who.go = price ? -1 : 1; k.unlabel('v'); jump = .6; k.sfx('coin'); k.puff(V(who.go * 1.35, 1.2, 2), 4, .6); k.tell(`そのとおり! ${why}`); k.dots(list.length, i + 1); await k.next(); }
      k.sfx('win'); jump = 2; k.tell('安さのほかにも、うれしいことが、こんなにあった! 値段だけが勝負じゃないね。さあ、大王とカードバトルだ!'); await k.next('すすむ');
    },
    step(dt) { jump = Math.max(0, jump - dt); H.root.position.y = jump > 0 ? Math.abs(Math.sin(k.time * 9)) * .3 : 0; H.right.rotation.z = jump > 0 ? .2 : -1.2; if (who) { const tx = who.go ? who.go * 4.6 : 0; who.x += k.clamp(tx - who.x, -dt * 5, dt * 5); who.g.position.set(who.x, Math.abs(tx - who.x) > .05 ? Math.abs(Math.sin(k.time * 11)) * .15 : 0, .1); who.g.rotation.y = Math.abs(tx - who.x) > .05 ? Math.sign(tx - who.x) * 1.2 : 0; } },
    auto: () => null,
  };
}

// ---- ボス戦：作戦カードバトル ----
const PLAN = [['大王「うちのパンは、きのう焼いた山づみじゃ! 冷たいが安いぞ」', 0], ['大王「店員は、レジで知らん顔じゃ! あいさつ? なんじゃそれは」', 1], ['大王「パンがかたくなってきた…が、安いぞ安いぞ!」', 0], ['大王「道に迷ったお客? 知らん知らん!」', 1]], MOVE = ['焼きたてで勝負', 'あいさつで勝負', '100コインに値下げ'];
function battle(k, shell) {
  const { V, P, INK, scene } = k, n = shell.v.num, G = 160 - n.c, g = 100 - n.c, RENT = 3000; scene.add(k.at(sky(), [4, 11, -30])); scene.add(ground()); lights(scene, { sky: null, hemi: [0xffd9c2, 0x7a4a9a, 1.5] });
  scene.add(k.at(shop({ color: P.math, wall: 0xd9743a, roof: 0x2d63c4, name: 'なるほどパン', w: 3.2 }), [-3.1, 0, -3.4], [0, .35, 0]), k.at(shop({ color: P.jp, wall: 0x6b2a5c, roof: 0x3a1a4c, name: '大王ストア', w: 3.2 }), [3.1, 0, -3.4], [0, -.35, 0])); const foe = king(); foe.root.position.set(2.15, 0, -.4); foe.root.scale.setScalar(.72); foe.root.rotation.y = -.35; scene.add(foe.root); const H = hero(); H.root.position.set(-2.1, 0, -.2); H.root.rotation.y = .4; scene.add(H.root);
  k.add(k.batch((b) => { b.box(4.4, .2, 1.7, 0x2d8a5a, [0, .78, 1.75], undefined, .08); b.box(4.7, .16, 2.0, 0x8a4a2c, [0, .7, 1.75], undefined, .08); for (const s of [-1, 1]) b.cyl(.12, .12, .7, 0x6b3416, [s * 1.9, .35, 1.75]); }));
  const crowd = Array.from({ length: 12 }, (_, i) => { const q = person(i); q.scale.setScalar(.72); scene.add(q); return { g: q, x: (i - 5.5) * .3, z: -1.6 - (i % 3) * .5, tx: 0, tz: 0, side: i % 2 ? 1 : -1 }; });
  let mode = 'idle', step = 0, cards = [], ours = 3, picks = new Set(), jump = 0, purse = 0, sure = null; const place = () => crowd.forEach((c, i) => { c.side = i < ours ? -1 : 1; const j = c.side < 0 ? i : i - ours; c.tx = c.side * (.75 + (j % 4) * .5); c.tz = -1.3 - Math.floor(j / 4) * .55; }); place();
  // 卓上のカード
  function deal(side, str, col, slot = 0) { const g = new THREE.Group(), f = sign(1.15, 1.45, mix3(str), .225, col); g.add(k.batch((b) => b.box(1.2, 1.5, .06, INK, [0, 0, -.04], undefined, .03, false)), f); g.scale.setScalar(1.02); g.from = V(side * 2.2, 1.8, .4); g.to = V(side < 0 ? -1.25 + slot * .75 : 1.25, .98, 1.75); g.t = 0; scene.add(g); cards.push(g); k.sfx('toss'); return g; }
  const mix3 = (s) => { return wrap(s.replace(/[「」。]/g, ''), 5).slice(0, 5); };
  const clear = () => { cards.forEach((c) => k.drop(c)); cards = []; };
  const hand = (list, on, go) => { const row = make('div', 'cards'); list.forEach(([t, dim], i) => { const b = k.btn(t, () => on(i, b), 'card3'); b.disabled = !!dim; row.append(b); }); k.panel(row, go); return row; };
  const meter = () => k.label('m', `もうけ ${num(purse)}／家賃 ${num(RENT)}`, V(0, .3, 2.75), purse >= RENT ? 'ok wide' : 'dark wide');
  function question(i) {
    const spec = k.spec(i), multi = spec.ok.length > 1, tried = k.tried(), order = mix(spec.c.map((_, j) => j)); picks = new Set(); mode = 'ask'; k.ask(i, won, multi ? 'カードを2まい出そう' : ''); shell.tip(multi ? '合うカードを2まいえらんで、出そう' : 'カードをえらんで、出そう!'); const go = k.btn('カードを出す!', () => send(), 'go'); go.disabled = true;
    const row = hand(order.map((j) => [spec.c[j], !multi && tried.includes(j)]), (q, b) => { const j = order[q]; if (!multi) { picks.clear(); row.childNodes.forEach((x) => x.classList.remove('up')); } picks.has(j) ? picks.delete(j) : picks.add(j); b.classList.toggle('up', picks.has(j)); b.setAttribute('aria-pressed', String(picks.has(j))); k.sfx('key'); go.disabled = picks.size !== (multi ? spec.ok.length : 1); }, go); sure = order;
  }
  async function send() { if (mode !== 'ask') return; mode = 'judge'; const a = [...picks], put = a.map((j, s) => deal(-1, k.spec().c[j], '#ffd84a', s)); k.panel(); await k.wait(.6); const r = await k.submit(a); if (r === 'correct') return won(); put.forEach((c) => { cards.splice(cards.indexOf(c), 1); k.drop(c); }); jump = 0; question(step); }
  async function won() { mode = 'won'; k.panel(); if (!cards.some((c) => c.to.x < 1)) k.spec().ok.forEach((j, s) => deal(-1, k.spec().c[j], '#ffd84a', s)); k.puff(V(1.2, 1.2, 1.9), 8); k.sfx('smash'); shell.shake(); jump = 1; ours = Math.min(11, ours + 1); place(); shell.tip(k.note()); await k.wait(k.note() ? 4 : 1.6); turn(); }
  // 作戦をえらぶ番。どれをえらんでも進めるが、もうけが変わる
  async function turn() {
    clear(); const [line, best] = PLAN[step % 4]; mode = 'plan'; deal(1, step % 2 ? '激安!' : '1個100コイン', '#ff9db0'); shell.say(line.replace(/^大王/, ''), 60); shell.tip('作戦カードを1まい。大王の弱点はどこ?'); meter();
    hand(MOVE.map((t) => [t]), async (i) => {
      if (mode !== 'plan') return; mode = 'run'; k.panel(); deal(-1, MOVE[i], '#ffd84a'); const people = i === 2 ? 30 : i === best ? 20 : 12, unit = i === 2 ? g : G, got = people * unit; ours = Math.min(12, i === 2 ? ours + 3 : i === best ? ours + 2 : ours + 1); place(); purse += got; await k.wait(.6); jump = 1; k.sfx(i === 2 ? 'key' : 'coin'); shell.say(i === 2 ? 'ふぉっふぉっ、値下げじゃな?' : i === best ? 'ぐぬぬ、そこをつかれた!' : 'ふむ、やるのう', 3); meter();
      shell.tip(`お客さん${people}人×1個の利益${unit}コイン=もうけ${num(got)}コイン。${i === 2 ? 'お客さんは多いのに、のこるお金は少ない!' : i === best ? 'ねらいどおり!' : '良さは伝わった。でも、もっと合う作戦があったかも'}`); await k.wait(4.4); clear(); if (step === k.count - 1 && purse < RENT) { shell.tip('家賃まで、あと少し! もう一度、作戦カードを出そう'); await k.wait(1.6); return turn(); } k.unlabel('m'); mode = 'idle'; k.next();
    });
  }
  k.look({ at: [0, 1.6, 0], w: 6.2, h: 5.6, dir: [0, .42, 1] }, true);
  return {
    foe: () => [foe.root.position.x - .4, 3.5, foe.root.position.z],
    async begin(i) { step = i; clear(); ours = 3 + i * 2; place(); if (i > 0 && purse === 0) purse = i * 900; k.look({ at: [0, 1.6, .2], w: 6, h: 5.4, dir: [0, .42, 1] }); deal(1, ['1個100コイン', '家賃はらえる?', 'ねだんが命!', '安ければ勝ち!'][i % 4], '#ff9db0'); question(i); },
    finale() { clear(); mode = 'win'; ours = 12; place(); jump = 9; k.party(V(0, 5, 0), 3); k.look({ at: [0, 1.5, -.6], w: 6.2, h: 5, dir: [0, .35, 1] }); shell.say('わしの利益も、ゼロエンじゃった〜!', 3.4); },
    step(dt) {
      foe.step(k.time, mode === 'win' ? 1 : step / k.count * .7); if (mode === 'win') foe.root.rotation.x = Math.min(.3, foe.root.rotation.x + dt); jump = Math.max(0, jump - dt); H.root.position.y = jump > 0 ? Math.abs(Math.sin(k.time * 9)) * .35 : 0; H.right.rotation.z = jump > 0 ? .2 : -1; H.left.rotation.z = jump > 0 ? -2.2 : 0;
      for (const c of cards) { c.t = Math.min(1, c.t + dt * 2.6); const f = 1 - (1 - c.t) ** 2; c.position.lerpVectors(c.from, c.to, f); c.position.y += Math.sin(f * Math.PI) * .9; c.rotation.set(-f * 1.05, 0, (1 - f) * 4); } crowd.forEach((c, i) => { const dx = c.tx - c.x, dz = c.tz - c.z, d = Math.hypot(dx, dz); if (d > .05) { const v = Math.min(d, dt * 2.6); c.x += dx / d * v; c.z += dz / d * v; c.g.rotation.y = Math.atan2(dx, dz); } else c.g.rotation.y = c.side * .25; c.g.position.set(c.x, d > .05 ? Math.abs(Math.sin(k.time * 11 + i)) * .12 : Math.abs(Math.sin(k.time * 3 + i)) * .03, c.z); });
    },
    auto() { if (mode === 'plan') return { css: `.cards button:nth-child(${PLAN[step % 4][1] + 1})`, what: 'plan', w: 400 }; if (mode !== 'ask') return null; const ok = k.spec().ok, want = window.__bad ? k.spec().c.map((_, j) => j).filter((j) => !ok.includes(j)).concat(ok).slice(0, ok.length) : ok, miss = want.find((j) => !picks.has(j)); return miss != null ? { css: `.cards button:nth-child(${sure.indexOf(miss) + 1})`, what: 'pick' } : { css: '#panel .go', what: 'send' }; },
  };
}
export const lesson = (o) => createLesson(o, '声あつめ', voices), stage = (shell) => createStage(shell, battle);
