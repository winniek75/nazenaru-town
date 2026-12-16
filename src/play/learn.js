// ボス戦の前の学習ゲーム。まちがえても何も減らない。理由を見て、その場でやり直す。
// クエスト1：パンカット（％）、コインの仕分け（売上と利益）。クエスト2：文のはじき分け（事実と意見）、パンならし（平均）。
import { THREE, V, P, INK, Batch, plate, text, at, wrap, melon, hero } from './lib.js';
import { sfx } from './sound.js';
const $ = (id) => document.getElementById(id), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), wait = (s) => new Promise((f) => setTimeout(f, s * 1000));

export function createLearn({ canvas, onDone }) {
  const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(38, 1, .1, 60); S.background = new THREE.Color(0xffc46b);
  S.add(new THREE.HemisphereLight(0xfff0dc, 0xa0607a, 1.7)); const sun = new THREE.DirectionalLight(0xfff0cf, 2.5); sun.position.set(-4, 8, 7); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 7, bottom: -5, near: 1, far: 22 }); sun.shadow.normalBias = .03; S.add(sun);
  // パン屋の中
  const rm = new Batch(); rm.box(26, 14, .3, 0xffd08a, [0, 5, -3.2], undefined, .05, false); for (let i = -9; i <= 9; i++) rm.box(.5, 14, .05, 0xffc374, [i * 1.4, 5, -3.02], undefined, .01, false); rm.box(26, 1.3, .2, 0xc4602f, [0, .5, -2.95], undefined, .05);
  for (const y of [3.55, 5.25]) { rm.box(9, .16, .8, 0xa65a30, [0, y, -2.6]); for (let i = -5; i <= 5; i++) { const x = i * .8; if ((i + (y > 4 ? 1 : 0)) % 2) melon(rm, [x, y + .28, -2.5], .95, [.35, i, 0]); else rm.box(.5, .42, .36, i % 3 ? 0xd98a3d : 0xeab061, [x, y + .29, -2.5], undefined, .16); } }
  rm.box(14, 1.2, 2.6, 0xe88a4a, [0, -.35, 0], undefined, .08); rm.box(14.2, .16, 2.8, 0xfff1d6, [0, .3, 0], undefined, .06); S.add(rm.done());
  const H = hero(); H.root.position.set(0, .05, -1.75); H.root.scale.setScalar(1.15); H.root.traverse((o) => { o.receiveShadow = false; }); H.right.rotation.z = -1.75; S.add(H.root);
  let jump = 0, time = 0, W = 1, Hh = 1, game = null, run = 0, fit = [2.75, 3.3], look = 1.35;

  // ---- 1 パンカット ----
  const A = new THREE.Group(); S.add(A); const SW = .46, X0 = -SW * 5;
  const segs = Array.from({ length: 10 }, (_, i) => {
    const g = new THREE.Group(), mk = (dry) => { const b = new Batch(), c = dry ? 0x9a8c82 : 0xdb8f3f; b.box(SW - .015, .62, .95, c, [0, 0, 0], undefined, .17); b.box(SW + .0, .46, .78, dry ? 0xc9beb2 : 0xffedc0, [0, -.01, 0], undefined, .12, false); b.rope([[-.12, .315, .3], [0, .345, 0], [.12, .315, -.3]], .045, .045, dry ? 0xd8cfc4 : 0xffd98f, false); if (dry) { b.rope([[-.1, .1, .485], [.03, 0, .49], [-.06, -.12, .485]], .016, .016, 0x3d2a24, false); b.rope([[.12, .2, .47], [.05, .1, .49], [.14, 0, .485]], .014, .014, 0x3d2a24, false); } return b.done(); };
    const fresh = mk(false), dry = mk(true); g.add(fresh, dry); A.add(g); return { g, fresh, dry, v: V(0, 0, 0), w: V(0, 0, 0), cut: false, home: X0 + SW * (i + .5), tag: null };
  });
  const board = new Batch(); board.box(5.3, .14, 1.5, 0xa65a30, [0, .44, 0], undefined, .07); A.add(board.done());
  const kb = new Batch(); kb.box(.07, .95, 1.5, 0xc9d1e6, [0, .5, 0], undefined, .03); kb.box(.09, .16, 1.46, 0xf4f7ff, [0, .06, 0], undefined, .03, false); kb.box(.17, .26, .85, 0x8e1c4f, [0, .72, 1.1], undefined, .08); const knife = kb.done(); A.add(knife);
  const guide = new THREE.Mesh(new THREE.BoxGeometry(.035, .72, 1.02), new THREE.MeshBasicMaterial({ color: 0xff4f79 })); A.add(guide);
  let n = 0, kx = 0, ky = 0, chop = 0, canCut = false, cutDone = null, showPct = false, unit = 10, drag = false;
  const setTags = (v) => segs.forEach((s) => { if (s.tag) { s.g.remove(s.tag); s.tag.material.map.dispose(); s.tag = null; } if (v) { s.tag = plate(.4, .3, (x) => { x.fillStyle = '#1a1233'; x.beginPath(); x.roundRect(0, 0, .4, .3, .07); x.fill(); text(x, String(v), .2, .155, .19, '#ffd84a'); }, 300); at(s.tag, [0, .56, .3], [-.2, 0, 0]); s.g.add(s.tag); } });
  const loaf = (dry = 0) => segs.forEach((s, i) => { s.cut = false; s.g.visible = true; s.g.position.set(s.home, .83, 0); s.g.rotation.set(0, 0, 0); s.dry.visible = i >= 10 - dry; s.fresh.visible = !s.dry.visible; });
  const lab = () => { $('cutlab').textContent = n === 0 ? '指でうごかそう' : showPct ? `${n}きれ ＝ ${n * 10}%` : `${n}きれ`; };
  const setN = (v) => { v = clamp(v, 0, 9); if (v !== n) { n = v; sfx('key'); lab(); } };
  function doCut() { if (!canCut) return; if (n === 0) { tell('ほうちょうを、左にうごかしてね。'); return; } canCut = false; chop = .42; }
  function land() {
    sfx('smash'); segs.forEach((s, i) => { if (i >= 10 - n) { s.cut = true; s.v.set(1.6 + Math.random() * 2.4, 2.6 + Math.random() * 2, 1 + Math.random() * 1.5); s.w.set(Math.random() * 8 - 4, Math.random() * 8 - 4, -5 - Math.random() * 5); } }); $('cutlab').hidden = true; cutDone?.(n);
  }
  async function cutRound(id, { price, pct, dry, show, msg, coins }) {
    unit = price / 10; loaf(dry ? pct / 10 : 0); setTags(coins ? unit : 0); n = 0; showPct = show; lab(); tell(msg); $('do').textContent = '切る!'; $('do').hidden = false;
    for (;;) {
      $('cutlab').hidden = false; canCut = true; const got = await new Promise((f) => { cutDone = f; }); if (id !== run) return; $('do').hidden = true;
      if (got === pct / 10) { jump = 1; sfx('right'); setTags(unit); return; }
      tell(`それは${got * 10}%。1きれが10%だから、${pct}%は何きれ?`); sfx('miss'); await wait(1.9); if (id !== run) return; n = 0; showPct = true; lab(); loaf(dry ? pct / 10 : 0); $('do').hidden = false;
    }
  }
  let v = null;
  async function cutGame(numbers) {
    v = numbers ?? v; const id = ++run, u = v.big / 10, cutB = v.big * v.last / 100, rem = v.big - cutB; show('cut'); dots(5, 0);
    await cutRound(id, { price: 100, pct: 10, dry: true, show: true, coins: true, msg: '%は「100のうちいくつ」。100コインのパンなら、1きれ10コインが10%。カピカピの10%を切ろう!' }); if (id !== run) return; tell('10コイン切った。のこりは90コイン。これが「10%引き」!'); await next(); if (id !== run) return; dots(5, 1);
    await cutRound(id, { price: 100, pct: 50, show: true, coins: true, msg: 'つぎは50%引き。何きれ切る?' }); if (id !== run) return; tell('50%はちょうど半分。のこりは50コイン。'); await next(); if (id !== run) return; dots(5, 2);
    await cutRound(id, { price: 100, pct: v.cut, show: false, coins: false, msg: `${v.cut}%引きにしよう。1きれは何%だったかな?` }); if (id !== run) return; tell(`${v.cut}コイン切った。のこりは${100 - v.cut}コイン。`); await next(); if (id !== run) return; dots(5, 3);
    loaf(); setTags(0); $('cutlab').hidden = true; tell(`大きいパンだ! こんどは、ぜんぶで${v.big}コイン。`);
    await choose('10きれに分けると、1きれは何コイン?', [v.big / 100, 10, u], u, `${v.big}コインを10こに分けるよ。${v.big}÷10は?`); if (id !== run) return; setTags(u);
    await cutRound(id, { price: v.big, pct: 10, show: false, coins: true, msg: `1きれ${u}コイン。${v.big}コインのパンを、10%引きにしよう。` }); if (id !== run) return; tell(`${u}コイン切って、のこりは${v.big - u}コイン。`); await next(); if (id !== run) return; dots(5, 4);
    await cutRound(id, { price: v.big, pct: v.last, show: false, coins: true, msg: `さいごは、${v.big}コインの${v.last}%引き!` }); if (id !== run) return; tell(`${v.last / 10}きれ切った。のこりのパンを数えよう。`);
    await choose('のこりは何コイン?', [cutB, rem, rem + u], rem, `${u}コインのパンが、${10 - v.last / 10}きれのこっているよ。`); if (id !== run) return; dots(5, 5); tell(`そのとおり! 「${v.last}%引き」は、${v.last}%を切ったのこりのねだん。`); sfx('win'); jump = 2; await next('つぎのゲームへ'); if (id !== run) return; coinGame();
  }

  // ---- 2 コインの仕分け ----
  const C = new THREE.Group(); S.add(C); const cb = new Batch();
  cb.cyl(.42, .42, 1.5, 0x3f7fe0, [0, 5.0, 0]); cb.cyl(.52, .52, .2, INK, [0, 4.25, 0]); cb.box(.16, 2.5, .16, 0x8e1c4f, [0, 1.5, -.35]);
  cb.ball(.72, 0xb9683a, [-1.35, .95, 0], [1, .95, .8]); cb.cyl(.5, .42, .28, 0xd98a4a, [-1.35, 1.58, 0]); cb.cyl(.4, .4, .06, INK, [-1.35, 1.73, 0], undefined, false);
  cb.box(1.5, 1.2, 1.1, 0x2d63c4, [1.35, .95, 0], undefined, .12); cb.box(1.2, .9, .1, 0x3f7fe0, [1.35, .93, .55], undefined, .08); cb.add(new THREE.TorusGeometry(.16, .05, 8, 18), P.money, [1.05, .7, .64]); cb.box(.9, .08, .5, INK, [1.35, 1.57, 0], undefined, .03, false); C.add(cb.done());
  C.add(at(plate(.95, .36, (x) => text(x, '材料代', .475, .19, .28, '#fff1d6', '#1a1233')), [-1.35, .98, .62]), at(plate(.95, .36, (x) => text(x, '利益', .475, .19, .28, '#fff1d6', '#1a1233')), [1.45, 1.1, .64]));
  const lb = new Batch(); lb.box(1.7, .13, .7, P.jp, [0, 0, 0], undefined, .06); lb.cyl(.16, .16, .85, P.money, [0, -.03, 0], [Math.PI / 2, 0, 0]); const lever = lb.done(); lever.position.set(0, 2.75, 0); C.add(lever);
  const coins = Array.from({ length: 6 }, () => { const b = new Batch(); b.cyl(.25, .25, .09, 0xffc21f, [0, 0, 0], [Math.PI / 2, 0, 0]); b.cyl(.17, .17, .11, 0xffe27a, [0, 0, 0], [Math.PI / 2, 0, 0], false); const g = b.done(); g.visible = false; C.add(g); return { g, s: 0, t: 0, side: 0 }; });
  let dir = -1, left = 0, cost = 0, bag = 0, safe = 0, worth = 10, gap = 1, nextC = 0, live = false, coinDone = null, dance = 0;
  const flip = () => { if (!live) return; dir *= -1; sfx('pick'); }, cl = () => { $('labL').textContent = `${bag}／${cost}`; $('labR').textContent = live ? '？' : String(safe); $('labL').classList.toggle('full', bag >= cost); };
  async function coinRound(id, { total, c, w, g, msg }) {
    for (;;) {
      left = total / w; cost = c; worth = w; gap = g; bag = safe = 0; dir = -1; nextC = .9; live = true; cl(); tell(msg); $('labL').hidden = $('labR').hidden = false; $('do').textContent = 'きりかえ!'; $('do').hidden = false;
      await new Promise((f) => { coinDone = f; }); if (id !== run) return; $('do').hidden = true; if (bag === cost) { return; }
      live = false; cl(); sfx('miss'); tell(`材料代が${cost - bag}コイン足りない! さきに材料代をはらおう。`); await wait(2.4); if (id !== run) return;
    }
  }
  const askProfit = async (id, o, k, why) => { tell('売れたお金から、材料代をはらったのこりが「利益」。'); await choose('利益は何コイン?', o, k, why); if (id !== run) return; live = false; cl(); jump = 1; };
  async function coinGame() {
    const id = ++run, c = v.c1, c2 = c * 2, g1 = 100 - c, g2 = 200 - c2, g3 = v.t3 - v.c3; show('coin'); dots(3, 0); $('labL').hidden = $('labR').hidden = true; tell(`パンが1個、100コインで売れた! 材料代は${c}コイン。ふくろがいっぱいになったら、板をきりかえよう。`); await next('やってみる'); if (id !== run) return;
    await coinRound(id, { total: 100, c, w: 10, g: 1, msg: `材料代が${c}コインになったら、きりかえ!` }); if (id !== run) return; await askProfit(id, [g1, c, 100 + c], g1, `100コインのうち、${c}コインは材料代。のこりは?`); if (id !== run) return; tell(`100−${c}で、利益は${g1}コイン!`); await next(); if (id !== run) return; dots(3, 1);
    $('labL').hidden = $('labR').hidden = true; tell('同じパンが2個売れた。1個は100コイン。'); await choose('売れたお金ぜんぶを「売上」というよ。売上は何コイン?', [100, 200, 102], 200, '100コインが2個ぶん。100×2は?'); if (id !== run) return;
    await coinRound(id, { total: 200, c: c2, w: 20, g: .8, msg: `材料代も2個ぶんで${c2}コイン。コイン1まいは20!` }); if (id !== run) return; await askProfit(id, [c2, 200 + c2, g2], g2, `売上200コインから、材料代${c2}コインをひくと?`); if (id !== run) return; tell(`200−${c2}で、利益は${g2}コイン!`); await next(); if (id !== run) return; dots(3, 2);
    await coinRound(id, { total: v.t3, c: v.c3, w: 10, g: .58, msg: `スピードアップ! ${v.t3}コインで売れて、材料代は${v.c3}コイン。` }); if (id !== run) return; await askProfit(id, [g3, v.c3, v.t3 + v.c3], g3, `${v.t3}コインから、材料代${v.c3}コインをひくと?`); if (id !== run) return; dots(3, 3); sfx('win'); jump = 2; tell('これで準備ばっちり! カピカピパン男爵が来たぞ!'); await next('すすむ'); if (id !== run) return; leave();
  }

  // ---- 3 文のはじき分け ----
  const D = new THREE.Group(); S.add(D); const db = new Batch();
  for (const [x, c] of [[-1.45, 0x2f9bff], [1.45, 0xff4f79]]) { db.box(1.75, .95, 1.1, c, [x, .85, .1], undefined, .1); db.box(1.45, .06, .8, INK, [x, 1.33, .1], undefined, .02, false); }
  D.add(db.done(), at(plate(1.4, .6, (x) => text(x, '事実', .7, .31, .46, '#fff1d6', '#1a1233')), [-1.45, .85, .68]), at(plate(1.4, .6, (x) => text(x, '意見', .7, .31, .46, '#fff1d6', '#1a1233')), [1.45, .85, .68]));
  const CARDS = [
    [1, 'この店は、朝7時に開きます。', '時計を見れば、だれがたしかめても同じ。だから事実。'], [1, 'クリームパンは1個150コインです。', '値札を見れば、たしかめられる。だから事実。'], [1, 'メロンパンが、きのう40個売れました。', '売上の記録を見れば、たしかめられる。だから事実。'], [1, 'パン1個の重さは80グラムです。', 'はかりで、たしかめられる。だから事実。'], [1, 'かまの中は200度です。', '温度計で、たしかめられる。だから事実。'], [1, '店の前に、いすが3つあります。', '数えれば、たしかめられる。だから事実。'], [1, 'きのうは雨がふりました。', '天気の記録で、たしかめられる。だから事実。'],
    [0, 'このパンは、とてもおいしいと思います。', '「〜と思います」は、その人の考え。だから意見。'], [0, '40個も売れて、すごいです。', '「すごい」と感じるかは、人によってちがう。だから意見。'], [0, 'あしたは、きっと晴れるはずです。', 'まだ起きていないことの予想。だから意見。'], [0, '赤い看板のほうが、かっこいいです。', '「かっこいい」と感じるかは、人によってちがう。だから意見。'], [0, '150コインは、安いと思います。', '「150コイン」は事実でも、「安い」は感じ方。だから意見。'], [0, 'いすは、もっとあったほうがいいです。', '「〜ほうがいい」は、その人の考え。だから意見。'], [0, 'お客さんは、きっとよろこぶはずです。', '「〜はずです」は予想。だから意見。'],
  ];
  const card = new THREE.Group(); D.add(card); let face = null, cx = 0, cy = 0, cv = 0, cdrag = false, cready = false, cfly = 0, cardDone = null;
  const setCard = (str) => { card.str = str; if (face) { card.remove(face); face.material.map.dispose(); } face = plate(3.5, 1.5, (x, w, h) => { x.fillStyle = '#1a1233'; x.beginPath(); x.roundRect(0, 0, w, h, .2); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.roundRect(.06, .06, w - .12, h - .12, .15); x.fill(); const L = wrap(str, 11); L.forEach((t, i) => text(x, t, w / 2, h / 2 + (i - (L.length - 1) / 2) * .38 + .01, .285, '#1a1233')); }, 200); card.add(face); };
  const fling = (side) => { if (!cready) return; cready = cdrag = false; cfly = side; sfx('toss'); };
  async function swipeGame() {
    const id = ++run; show('swipe'); const mix = (a) => a.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]), F = mix(CARDS.filter((x) => x[0])), O = mix(CARDS.filter((x) => !x[0]));
    const list = [F[0], CARDS.find((x) => x[1].includes('おいしい')), ...mix([...F.slice(1, 4), ...O.filter((x) => !x[1].includes('おいしい')).slice(0, 3)])]; dots(list.length, 0); card.visible = false;
    tell('「事実」は、だれがたしかめても同じになること。「意見」は、その人の考えや気持ち、予想だよ。'); await next('やってみる'); if (id !== run) return;
    for (let i = 0; i < list.length; i++) {
      const [fact, str, why] = list[i]; setCard(str);
      for (;;) {
        cx = 0; cy = 6; cfly = 0; card.visible = true; cready = true; tell(i === 0 ? 'カードを、事実なら左へ、意見なら右へ、はじこう!' : i === 1 ? 'これはどっち? だれがたしかめても、同じになるかな?' : '事実? 意見?');
        const side = await new Promise((f) => { cardDone = f; }); if (id !== run) return;
        if ((side < 0) === !!fact) { sfx('right'); jump = .7; tell(`そのとおり! ${why}`); dots(list.length, i + 1); await next(); if (id !== run) return; break; }
        sfx('miss'); tell(`おしい! ${why}`); cfly = 0; cx = 0; cy = 3; card.visible = true; await next('もう一度'); if (id !== run) return;
      }
    }
    card.visible = false; sfx('win'); jump = 2; tell('ばっちり! 事実をつたえると、信じてもらえるチラシになる。つぎは、数字の事実を作ろう。'); await next('つぎのゲームへ'); if (id !== run) return; levelGame();
  }

  // ---- 4 パンならし ----
  const E = new THREE.Group(); S.add(E); const eb = new Batch(); eb.box(5, .12, 1.4, 0xa65a30, [0, .43, .1], undefined, .05); E.add(eb.done());
  const buns = Array.from({ length: 20 }, () => { const b = new Batch(); b.ball(.46, 0xe09a3c, [0, 0, 0], [1, .5, .9]); b.ball(.4, 0xf6cf5a, [0, .05, 0], [1, .5, .88], undefined, false); const g = b.done(); E.add(g); return { g, t: -1 }; });
  const DAY = ['月', '火', '水', '木']; let T = [], per = 1, held = null, hx = 0, hy = 0, sorting = false, levelDone = null;
  const tx = (i) => (i - (T.length - 1) / 2) * 1.2, count = (i) => buns.filter((b) => b.t === i).length;
  const tl = () => { for (let i = 0; i < 4; i++) { const e = $(`t${i}`); e.hidden = game !== 'level' || i >= T.length; if (!e.hidden) e.textContent = `${DAY[i]} ${count(i) * per}`; } };
  const setT = (a, p = 1) => { T = a; per = p; held = null; let k = 0; buns.forEach((b) => { b.t = -1; b.g.visible = false; }); a.forEach((c, i) => { for (let j = 0; j < c; j++) { const b = buns[k++]; b.t = i; b.g.visible = true; b.g.position.set(tx(i), 5 + j * .5, .1); } }); tl(); };
  const near = (x) => clamp(Math.round(x / 1.2 + (T.length - 1) / 2), 0, T.length - 1);
  const grab = (i) => { if (!sorting || held) return; const b = buns.filter((q) => q.t === i).pop(); if (!b) return; held = b; b.t = -2; b.from = i; hx = tx(i); hy = 4.1; sfx('key'); tl(); };
  const put2 = (i) => { if (!held) return; buns.splice(buns.indexOf(held), 1); buns.push(held); held.t = i; held = null; sfx('pick'); tl(); if (T.every((_, k) => count(k) === count(0))) { sorting = false; const f = levelDone; levelDone = null; f?.(); } };
  const auto = async () => { const avg = buns.filter((b) => b.t >= 0).length / T.length; for (;;) { const hi = T.findIndex((_, i) => count(i) > avg), lo = T.findIndex((_, i) => count(i) < avg); if (hi < 0) break; const b = buns.filter((q) => q.t === hi).pop(); buns.splice(buns.indexOf(b), 1); buns.push(b); b.t = lo; sfx('pick'); tl(); await wait(.28); } };
  async function levelGame() {
    const id = ++run, pickOne = (a) => a[Math.floor(Math.random() * a.length)]; show('level'); dots(4, 0); const level = async () => { sorting = true; await new Promise((f) => { levelDone = f; }); };
    const a = pickOne([[5, 3, 1], [1, 2, 6], [4, 1, 4]]); setT(a); tell('3日間で売れたパンの数だよ。パンを動かして、3日とも同じ高さにならそう!'); await level(); if (id !== run) return; sfx('right'); jump = 1; tell(`どの日も${count(0)}個になった! でこぼこをならした数を「平均」というよ。`); await next(); if (id !== run) return; dots(4, 1);
    const b = pickOne([[2, 6, 3, 5], [7, 3, 4, 2], [1, 5, 6, 4]]); setT(b); tell('こんどは4日間。4日とも同じ高さにならそう!'); await level(); if (id !== run) return; sfx('right'); jump = 1; tell('ならせた! 4日間で、ぜんぶ16個だったね。'); await choose('1日平均は何個?', [4, 16, Math.max(...b)], 4, 'どの日も同じ高さになったよ。1日は何個?'); if (id !== run) return; dots(4, 2);
    const c = pickOne([[7, 3, 5], [6, 2, 7], [4, 4, 7]]); setT(c); tell(`動かさずに計算しよう。ぜんぶ合わせると、${c.join('+')}=15個。`); await choose('15個を3日で等しく分けると?', [5, 15, 7], 5, '15÷3は?'); if (id !== run) return; tell('15÷3=5。平均は「ぜんぶ合わせて、日数でわる」!'); await auto(); if (id !== run) return; await next(); if (id !== run) return; dots(4, 3);
    const d = pickOne([[4, 6, 5], [3, 5, 7], [6, 3, 6]]), big = d.map((x) => x * 5); setT(d, 5); tell(`パン1つで5個ぶん。${big.join('+')}=75個。1日平均は?`); await choose('75÷3は?', [25, 75, Math.max(...big)], 25, '75を3つに等しく分けるよ。60÷3=20、15÷3=5。たすと?'); if (id !== run) return; tell('1日平均25個!'); await auto(); if (id !== run) return; dots(4, 4); sfx('win'); jump = 2; tell('記録から計算した平均は、だれがやっても同じ。だから、チラシに書ける「事実」になる!'); await next('すすむ'); if (id !== run) return; leave();
  }

  // ---- 共通 ----
  const tell = (s) => { $('tell').textContent = s; };
  const dots = (a, k) => { $('dots').replaceChildren(...Array.from({ length: a }, (_, i) => { const e = document.createElement('span'); if (i < k) e.className = 'on'; return e; })); $('dots').setAttribute('aria-label', `${a}問のうち${k}問クリア`); };
  const buttons = (q, list) => { $('askq').textContent = q; $('askq').hidden = !q; $('opts').replaceChildren(...list); $('ask').hidden = false; $('do').hidden = true; };
  const next = (label = 'つぎへ') => new Promise((f) => { const b = document.createElement('button'); b.className = 'go'; b.textContent = label; b.onclick = () => { $('ask').hidden = true; sfx('key'); f(); }; buttons('', [b]); });
  const choose = (q, o, ok, why) => new Promise((f) => { buttons(q, o.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(([, x]) => { const b = document.createElement('button'); b.className = 'opt3'; b.textContent = x.toLocaleString('en-US'); b.onclick = () => { if (x === ok) { sfx('right'); $('ask').hidden = true; f(); } else { sfx('miss'); b.disabled = true; tell(why); } }; return b; })); });
  function show(k) { game = k; A.visible = k === 'cut'; C.visible = k === 'coin'; $('learn').hidden = false; D.visible = k === 'swipe'; E.visible = k === 'level'; $('lname').textContent = { cut: '学習1　パンカット', coin: '学習2　コインの仕分け', swipe: '学習1　はじき分け', level: '学習2　パンならし' }[k]; cready = sorting = false; tl(); $('cutlab').hidden = $('labL').hidden = $('labR').hidden = $('ask').hidden = $('do').hidden = true; live = canCut = false; H.root.visible = k !== 'coin'; fit = { cut: [2.62, 3.4], coin: [2.35, 3.9], swipe: [2.5, 3.6], level: [2.6, 3.8] }[k]; look = { cut: 1.95, coin: 2.35, swipe: 2, level: 2.2 }[k]; }
  function leave() { run++; game = null; tl(); $('learn').hidden = true; onDone(); }
  const act = () => { game === 'cut' ? doCut() : flip(); };
  $('do').addEventListener('pointerdown', (e) => { e.preventDefault(); act(); }); $('do').addEventListener('click', (e) => { if (e.detail === 0) act(); }); $('skip').addEventListener('click', leave);
  const ray = new THREE.Raycaster(), pl = new THREE.Plane(V(0, 0, 1), -.4), hit = V(0, 0, 0);
  const aim = (e) => { const b = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), cam); return ray.ray.intersectPlane(pl, hit); };
  const move = (e) => { if (aim(e)) setN(Math.round((-X0 - hit.x) / SW)); };
  canvas.addEventListener('pointerdown', (e) => { if (!game) return; if (game === 'coin') return flip(); if (game === 'swipe') { if (cready && aim(e)) { cdrag = true; cv = hit.x - cx; canvas.setPointerCapture(e.pointerId); } return; } if (game === 'level') { if (sorting && aim(e)) { grab(near(hit.x)); if (held) { hx = hit.x; hy = Math.max(1, hit.y); canvas.setPointerCapture(e.pointerId); } } return; } if (canCut) { drag = true; canvas.setPointerCapture(e.pointerId); move(e); } }); canvas.addEventListener('pointermove', (e) => { if (game === 'cut' && drag && canCut) move(e); else if (game === 'swipe' && cdrag && cready && aim(e)) cx = clamp(hit.x - cv, -2.4, 2.4); else if (game === 'level' && held && aim(e)) { hx = hit.x; hy = Math.max(1, hit.y); } }); for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, () => { drag = false; if (cdrag) { cdrag = false; if (Math.abs(cx) > .65) fling(Math.sign(cx)); } if (held) put2(near(hx)); });
  addEventListener('keydown', (e) => { if (game === 'swipe' && cready && /^Arrow(Left|Right)$/.test(e.code)) return fling(e.code === 'ArrowLeft' ? -1 : 1); if (game === 'level' && sorting && /^[1-4]$/.test(e.key) && +e.key <= T.length) return held ? put2(+e.key - 1) : grab(+e.key - 1); if (!game || $('do').hidden) return; if (e.code === 'ArrowLeft' && canCut) setN(n + 1); else if (e.code === 'ArrowRight' && canCut) setN(n - 1); else if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) act(); } });
  const put = (id, x, y, z) => { const e = $(id); if (e.hidden) return; const p = V(x, y, z).project(cam), w = e.offsetWidth / 2 + 6; e.style.transform = `translate(${clamp((p.x * .5 + .5) * W, w, W - w) - e.offsetWidth / 2}px,${(-p.y * .5 + .5) * Hh - e.offsetHeight / 2}px)`; };

  function step(dt) {
    time += dt; jump = Math.max(0, jump - dt); H.root.position.y = .05 + (jump > 0 ? Math.abs(Math.sin(time * 9)) * .3 : Math.sin(time * 2.4) * .02); H.left.rotation.z = jump > 0 ? -2.2 : 0; H.right.rotation.z = jump > 0 ? .2 : -1.75;
    if (game === 'cut') {
      const tx = -X0 - n * SW; kx += (tx - kx) * Math.min(1, dt * 18); if (chop > 0) { const b = chop; chop -= dt; if (b > .2 && chop <= .2) land(); } ky = chop > .2 ? .55 + Math.sin((chop - .2) / .22 * Math.PI) * .7 - (1 - (chop - .2) / .22) * .5 : chop > 0 ? 0 : ky + ((canCut ? .68 + Math.sin(time * 3) * .04 : 1.5) - ky) * Math.min(1, dt * 7);
      knife.position.set(kx, .5 + Math.max(0, ky), .1); knife.rotation.set(0, chop > 0 ? 0 : .42, 0); guide.visible = canCut && n > 0; guide.position.set(tx, .85, 0);
      segs.forEach((s, i) => { if (s.cut) { s.v.y -= 12 * dt; s.g.position.addScaledVector(s.v, dt); s.g.rotation.x += s.w.x * dt; s.g.rotation.z += s.w.z * dt; if (s.g.position.y < -5) s.g.visible = false; } else s.g.position.y = .83 + (canCut && i >= 10 - n ? Math.abs(Math.sin(time * 7 + i)) * .07 : 0); }); put('cutlab', kx, 2.35, .4);
    } else if (game === 'swipe') {
      cy += (0 - cy) * Math.min(1, dt * 8); if (cfly) { cx += cfly * dt * 9; if (Math.abs(cx) > 3.1 && cardDone) { const f = cardDone, d = cfly; cardDone = null; cfly = 0; card.visible = false; f(d); } } else if (!cdrag) cx += (0 - cx) * Math.min(1, dt * 10);
      card.position.set(cx, 2.75 + cy - (cfly ? (Math.abs(cx) - .6) * .75 : 0), .9); card.rotation.z = -cx * .13; card.scale.setScalar(cfly ? Math.max(.3, 1.2 - Math.abs(cx) * .3) : 1);
    } else if (game === 'level') {
      T.forEach((_, i) => buns.filter((b) => b.t === i).forEach((b, j) => { const p = b.g.position, y = .72 + j * .42; p.x += (tx(i) - p.x) * Math.min(1, dt * 14); p.y += (y - p.y) * Math.min(1, dt * 12); p.z = .1; })); if (held) { const p = held.g.position; p.x += (hx - p.x) * Math.min(1, dt * 22); p.y += (hy - p.y) * Math.min(1, dt * 22); p.z = .75; }
      for (let i = 0; i < T.length; i++) put(`t${i}`, tx(i), .05, 1.35);
    } else if (game === 'coin') {
      lever.rotation.z += (-dir * .42 - lever.rotation.z) * Math.min(1, dt * 20);
      if (live) { nextC -= dt; if (nextC <= 0 && left > 0) { const c = coins.find((x) => x.s === 0); if (c) { c.s = 1; c.t = 0; left--; nextC = gap; } } }
      for (const c of coins) { if (c.s === 0) { c.g.visible = false; continue; } c.g.visible = true; c.t += dt; c.g.rotation.y = c.t * 7;
        if (c.s === 1) { const k = Math.min(1, c.t / .5); c.g.position.set(0, 4.3 - k * k * 1.25, .1); if (k >= 1) { c.s = 2; c.t = 0; c.side = dir; sfx('key'); } }
        else if (c.s === 2) { const k = Math.min(1, c.t / .45), e = c.side * 1.35; c.g.position.set(e * k, 3.05 + Math.sin(k * Math.PI) * .5 - k * k * 1.35, .1); if (k >= 1) { if (c.side < 0 && bag >= cost) { c.s = 3; c.t = 0; sfx('bonk'); tell('材料代はもう足りてるよ。きりかえて、利益の金庫へ!'); } else { c.s = 0; sfx('coin'); if (c.side < 0) bag += worth; else safe += worth; cl(); if (c.side < 0 && bag >= cost) { dance = .5; } } } }
        else { const k = Math.min(1, c.t / .6); c.g.position.set(-1.35 + 1.35 * k, 1.7 + Math.sin(k * Math.PI * .5) * 3.2, .6 - k * .5); if (k >= 1) { c.s = 0; left++; } } }
      dance = Math.max(0, dance - dt); if (live && left === 0 && coins.every((c) => c.s === 0) && coinDone) { const f = coinDone; coinDone = null; $('do').hidden = true; if (bag !== cost) live = false; else live = 'wait'; f(); }
      put('labL', -1.35, 2.15, .3); put('labR', 1.35, 2.05, .3);
    }
  }
  function render(r) { cam.aspect = W / Hh; const t = Math.tan(19 * Math.PI / 180), wide = W / Hh > 1.1, d = Math.max(fit[0] / (t * cam.aspect), fit[1] / (t * (wide ? 1.02 : 1.02))); cam.position.set(game === 'cut' ? .5 : 0, look + d * (game === 'cut' ? .24 : .1), d); cam.lookAt(0, look, 0); if (wide) cam.setViewOffset(W, Hh, Hh < 480 ? -W * .2 : 0, 0, W, Hh); else cam.setViewOffset(W, Hh, 0, Hh * .015, W, Hh); cam.updateProjectionMatrix(); r.render(S, cam); }
  return { start: (id, num) => (id === 't1-q02' ? swipeGame() : cutGame(num)), step, render, size: (w, h) => { W = w; Hh = h; }, get on() { return !!game; }, state: () => ({ game, n, canCut, live, dir, bag, cost, left, inair: coins.filter((c) => c.s === 1).length, ask: !$('ask').hidden, cready, sorting, T: T.map((_, i) => count(i)), held: !!held, card: cready ? CARDS.find((x) => x[1] === card.str)?.[0] : null }) };
}
