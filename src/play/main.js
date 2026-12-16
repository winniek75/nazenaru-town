// 3Dのクエスト画面。聞く → 学習ゲーム → 読み解く → ボス戦（考える） → 伝える → クリア。
// 正解の判定と記録は、2D版と同じ engine/quest.js にまかせる。
import '@fontsource/dela-gothic-one/japanese-400.css';
import '@fontsource/zen-kaku-gothic-new/japanese-700.css';
import './play.css';
import quests from '../../content/theme1/quests.json';
import play from '../../content/theme1/play.json';
import glossary from '../../content/theme1/glossary.json';
import { buildSteps, answer, useHint, retry, hintsFor, hintCount, canReveal, reveal, showScript, startQuest, resume, HEARTS } from '../engine/quest.js';
import { variant, numFor, canVary } from '../engine/vary.js';
import { splitTerms, newTerms, termsIn } from '../engine/glossary.js';
import { createProgress, safeStorage, setting, keep } from '../progress.js';
import { el, button } from '../ui/dom.js';
import { THREE, V } from './lib.js';
import { startMusic, setSound, sfx } from './sound.js';
import { GAMES } from './games.js';

const $ = (id) => document.getElementById(id), wait = (s) => new Promise((f) => setTimeout(f, s * 1000));
const SUBJECT = (q) => q.weakness.join('×');

const storage = safeStorage(), progress = createProgress(storage), id = location.hash.slice(1), base = quests.find((q) => q.id === id);
const goTown = (won) => { if (won) { try { sessionStorage.setItem('nazenaru.cleared', id); } catch { /* 使えない端末 */ } } location.href = './'; };
const flat = () => location.replace(`./?flat=${id}`);

async function start() {
  if (!base || !GAMES[id]) return location.replace('./');
  const LEARN = GAMES[id].learn, mod = GAMES[id].load();
  const canvas = $('c'), box = $('stage'); let r; try { r = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch { return flat(); }
  await Promise.all([document.fonts.load('40px "Dela Gothic One"', 'なるほどパン事実意見'), document.fonts.load('700 20px "Zen Kaku Gothic New"', '指令')]).catch(() => {});
  let pr = Math.min(devicePixelRatio, 2); r.setPixelRatio(pr); r.shadowMap.enabled = true;
  // 影を切るときは、あかりの設定から外す。描画の設定だけ切ると、前の影が焼きついて残る
  let flatLight = false; const draw3d = r.render.bind(r); r.render = (s, c) => { if (flatLight && !s.userData.flat) { s.userData.flat = true; s.traverse((o) => { if (o.isLight) o.castShadow = false; }); } draw3d(s, c); };

  const num = numFor(id, progress.log()), v = variant(base, play[id], num), quest = v.quest, steps = buildSteps(quest, v.play);
  let state = resume(quest, progress.log()), reward = null; if (!state) { const s = startQuest(quest); if (num) s.state.num = num; state = s.state; progress.save(s.events); }
  let soundOn = setting(storage, 'nazenaru.sound', 'off'), shakeOn = !matchMedia('(prefers-reduced-motion: reduce)').matches, shakeAmt = 0, sayT = 0, W = 1, H = 1; setSound(soundOn);
  const learned = () => progress.log().some((e) => e.type === 'learn_done' && e.questId === id), cur = () => steps[state.step];
  const apply = (x) => { state = x.state; if (x.events.length) { const got = progress.save(x.events, quest); if (got) reward = got; } hud(); };
  document.title = `${quest.title}｜ナゼナルタウン`;

  // ---- 表示の部品 ----
  function hud(open = state.hits) {
    $('foename').textContent = quest.enemy.name; $('slats').replaceChildren(...quest.think.map((_, i) => el('span', i < open ? 'open' : ''))); $('slats').setAttribute('aria-label', `敵の体力 のこり${quest.think.length - open}`);
    $('hearts').setAttribute('aria-label', `やる気 ${state.hearts}`); $('hearts').innerHTML = Array.from({ length: HEARTS }, (_, i) => `<svg viewBox="0 0 20 20" class="${i < state.hearts ? '' : 'off'}"><path d="M10 18C2 12 2 8 2 6.500A4 4 0 0 1 10 5a4 4 0 0 1 8 1.500C18 8 18 12 10 18Z"/></svg>`).join('');
  }
  const pow = (s) => { const p = $('pow'); p.textContent = s; p.hidden = false; p.classList.remove('go'); void p.offsetWidth; p.classList.add('go'); };
  const tip = (s) => { $('tip').textContent = s; $('tip').hidden = !s; };
  // ことばの説明つきの文。説明のあることばは、おすと意味が出る
  const termCard = (t) => { const c = el('div', 'term-card'), h = el('p'); h.append(el('strong', null, t.word), el('span', null, `（${t.yomi}）`)); c.append(h, el('p', null, t.meaning), el('p', 'eg', `たとえば：${t.example}`)); return c; };
  function rich(tag, cls, text) {
    const n = el(tag, cls); for (const seg of splitTerms(text, glossary)) { if (!seg.term) { n.append(seg.text); continue; } n.append(button('term', seg.text, (e) => { const b = e.currentTarget, o = n.nextElementSibling; if (o?.classList.contains('term-card')) { const same = o.dataset.t === seg.term.id; o.remove(); if (same) return; } const c = termCard(seg.term); c.dataset.t = seg.term.id; c.setAttribute('role', 'status'); n.after(c); b.blur(); })); } return n;
  }
  function card(...kids) { return new Promise((f) => { $('cardin').replaceChildren(...kids.map((k) => (typeof k === 'function' ? k((x) => { $('card').hidden = true; f(x); }) : k))); $('card').hidden = false; $('card').scrollTop = 0; $('cardin').querySelector('.go')?.focus({ preventScroll: true }); }); }
  const go = (label, x, cls = 'go') => (done) => button(cls, label, () => { sfx('key'); done(x); });
  const ways = (s) => { const ol = el('ol', 'ways'); (s.input?.hints ?? []).forEach((h) => ol.append(rich('li', null, h))); return ol; };
  const rightText = (s) => { const sp = s.input; return sp.c ? (sp.any ? 'どれをえらんでも正解。自分の考えでえらべるよ' : sp.ok.map((k) => sp.b?.[k] ?? sp.c[k]).join('と')) : s.a + (/\D/.test(s.a) ? '' : sp.unit ?? ''); };
  // 答えを見て進む。やる気は減らない
  async function showAnswer() { const s = cur(); apply(reveal(state, quest, v.play)); await card(el('h2', null, '答えを見て、たしかめよう'), rich('p', 'cq', s.phase === 'tell' ? quest.tell.template : s.q), ways(s), el('p', 'ca', rightText(s)), ...(s.note ? [rich('p', null, s.note)] : []), el('p', 'calm', 'わからないときに答えを見るのも、りっぱな作戦。'), go('わかった。つぎへ')); }
  async function lost() { sfx('lose'); await wait(.5); await card(el('h2', null, 'やる気が切れた'), el('p', null, quest.lose), el('p', 'calm', '何もなくなっていないよ。同じ問題から、ヒントつきでもう一度。'), go('ヒントつきで、もう一度')); apply(retry(state)); }
  // これまでの問題・資料・指令・ことばを見直す
  function review() {
    const list = el('div', 'past'); steps.slice(0, state.step).forEach((s) => { if (s.phase === 'read' || s.phase === 'tell') return; const d = el('details'); d.append(el('summary', null, s.q), el('p', 'ca', rightText(s))); if (s.note) d.append(rich('p', null, s.note)); list.append(d); });
    const sec = (t, ...n) => { const d = el('details'); d.append(el('summary', null, t), ...n); return d; };
    const past = list.children.length ? [el('h3', null, 'とちゅうまでの問題と答え'), list] : [];
    return card(el('h2', null, '見直す'), el('h3', null, '資料'), rich('p', 'material', quest.read), ...past, sec('指令の文章', rich('p', null, quest.listen.script)), sec('ことばの説明', ...termsIn(quest, v.play, glossary).map(termCard)), go('もどる'));
  }
  async function hintCard() {
    for (;;) {
      const shown = hintsFor(state, quest, v.play), more = hintCount(state, quest, v.play) - shown.length, ol = el('ol', 'ways'); shown.forEach((h) => ol.append(rich('li', null, h)));
      const x = await card(el('h2', null, 'この問題のヒント'), rich('p', 'cq', cur().q), ...(v.memo[cur().i] ? [el('p', 'memo', v.memo[cur().i])] : []), shown.length ? ol : el('p', 'calm', 'ヒントを見ても、やる気は減らないよ。'), ...(more > 0 ? [go(shown.length ? `もっとヒント（あと${more}）` : 'ヒントをもらう', 'more', 'sub')] : [go('わからない。答えを見る', 'show', 'sub')]), go('もどる'));
      if (x === 'more') apply(useHint(state, quest, v.play)); else if (x === 'show') { await showAnswer(); return true; } else return false;
    }
  }

  // ---- 問題の紙。聞く・読み解く・考える（数字）・伝えるで使う ----
  const fresh = newTerms(quests, play, glossary, base), heard = new Set(splitTerms(quest.listen.script, glossary).filter((x) => x.term).map((x) => x.term.id));
  const audio = soundOn && v.voice ? new Audio(`./audio/theme1/q${String(quest.no).padStart(2, '0')}.mp3`) : null; let plays = 0, broken = false;
  const PH = [['listen', '聞く'], ['read', '読み解く'], ['think', '考える'], ['tell', '伝える']];
  function ask() {
    return new Promise((finish) => {
      let entry = '', msg = '', picked = new Set(), split = null; const s = cur(), sp = s.input, close = async (x) => { $('calc').hidden = true; finish(x); };
      const send = async (input) => {
        const x = answer(state, quest, v.play, input); if (x.result === 'empty') { msg = '答えを入れてね。'; return draw(); } if (x.result === 'repeat') { msg = 'それは、さっきためした答え。'; return draw(); }
        apply(x); if (x.result === 'correct') { if (s.phase === 'read') sfx('pick'); else { sfx('right'); if (s.phase !== 'think') { $('calc').hidden = true; pow('正解!'); await wait(1); } else pow('正解!'); } return close('correct'); }
        entry = ''; picked = new Set(); shakeAmt = .5; sfx('wrong'); $('paper').classList.remove('bad'); void $('paper').offsetWidth; $('paper').classList.add('bad');
        if (state.status === 'lost') { $('calc').hidden = true; await lost(); $('calc').hidden = false; msg = ''; return draw(); }
        msg = s.phase === 'think' ? 'ざんねん、はずれ。やる気が1つ減ったよ。' : 'ざんねん、ちがうみたい。もう一度。'; if (s.phase === 'think' && state.hintsShown === 0) apply(useHint(state, quest, v.play)); draw();
      };
      const script = () => !audio || broken || state.scriptShown;
      const listenBtn = () => button('sub', plays ? `もう一度聞く（${plays}回聞いた）` : '指令を聞く', () => { audio.currentTime = 0; audio.play().then(() => { plays++; if (plays <= 2) draw(); }).catch(() => { broken = true; draw(); }); });
      function draw() {
        const at = PH.findIndex(([k]) => k === s.phase), nav = el('ol', 'ph'); PH.forEach(([, t], i) => { const li = el('li', i === at ? 'now' : i < at ? 'done' : '', t); if (i === at) li.setAttribute('aria-current', 'step'); nav.append(li); }); const k = [nav];
        if (s.phase === 'listen') {
          k.push(el('h2', null, '指令を聞いて、弱点を見つけよう')); const w = fresh.filter((t) => heard.has(t.id)); if (w.length && !plays) { const d = el('details'); d.append(el('summary', null, `新しいことば（${w.length}）`), ...w.map(termCard)); k.push(d); }
          if (audio && !broken) k.push(listenBtn()); if (script()) k.push(rich('p', 'material', quest.listen.script)); else if (plays >= 2 || state.tried.length) k.push(button('sub', '聞き取れない。文章で読む', () => { apply(showScript(state)); draw(); })); else k.push(el('p', 'calm', plays ? 'もう一度聞いてもいいよ。' : '耳で聞いて答えよう。文章は出ないよ。'));
          k.push(rich('p', 'q', s.q));
        } else if (s.phase === 'read') { k.push(el('h2', null, '資料を読もう'), rich('p', 'material', quest.read)); const w = fresh.filter((t) => !heard.has(t.id)); if (w.length) { const d = el('details'); d.append(el('summary', null, `ボス戦に出てくることば（${w.length}）`), ...w.map(termCard)); k.push(d); } if (quest.safety) k.push(el('p', 'safety', quest.safety)); k.push(button('go', '読んだ。ボス戦へ!', () => send('next')), button('sub', '学習ゲームをする', () => { $('calc').hidden = true; finish('learn'); })); }
        else if (s.phase === 'think') { if (v.memo[s.i]) k.push(el('p', 'memo', v.memo[s.i])); k.push(el('h2', 'q', s.q)); }
        else { k.push(el('h2', null, 'とどめ! 理由を伝えよう')); const p = el('p', 'tell'), parts = quest.tell.template.split('（　）'); parts.forEach((t, i) => { p.append(t); if (i === parts.length - 1) return; const z = v.play.tell[i], a = [].concat(state.told?.[i] ?? [])[0]; p.append(el('span', i === s.i ? 'bl now' : 'bl', i < s.i ? (z.c ? z.c[a] : String(a)) : '　？　')); }); k.push(p); if (sp.any) k.push(el('p', 'calm', 'どれをえらんでもいいよ。自分の考えでえらぼう。')); }
        const note = el('p', 'msg', msg); note.setAttribute('role', 'status');
        if (sp?.n != null) {
          const a = el('p', 'ans'), val = el('span', entry ? 'val' : 'val empty', entry ? Number(entry).toLocaleString('en-US') : '?'); val.setAttribute('aria-live', 'polite'); a.append(val, el('span', null, sp.unit ?? '')); k.push(a, note);
          const hs = hintsFor(state, quest, v.play); if (hs.length) { const ol = el('ol', 'ways'); hs.forEach((h, i) => { const li = rich('li', null, h); if (id === 't1-q01' && s.i === 0 && i === 0) { const d = el('div', 'bar'); d.setAttribute('role', 'img'); d.setAttribute('aria-label', `10きれに分けたパン。1きれが10%で${v.num.P / 10}コイン`); for (let j = 0; j < 10; j++) d.append(el('span', j >= 10 - v.num.p / 10 ? 'x' : '', v.num.P / 10)); li.append(d); } ol.append(li); }); k.push(ol); }
          const pad = el('div', 'pad'), press = (c) => { entry = c === 'del' ? entry.slice(0, -1) : entry.length < 5 ? String(Number(entry + c)) : entry; msg = ''; sfx('key'); val.textContent = entry ? Number(entry).toLocaleString('en-US') : '?'; val.className = entry ? 'val' : 'val empty'; note.textContent = ''; }; '1234567890'.split('').forEach((c) => pad.append(button('', c, () => press(c)))); pad.append(button('del', '1つ消す', () => press('del')), button('ok', '決定', () => send(entry))); k.push(pad); keyin = (e) => { const d = e.key.normalize('NFKC'); if (/^\d$/.test(d)) press(d); else if (e.key === 'Backspace') press('del'); else if (e.key === 'Enter' && !e.target.closest?.('button')) send(entry); };
        } else if (sp?.c) {
          k.push(note); const multi = !sp.any && sp.ok.length > 1, list = el('div', 'choices'); sp.c.forEach((t, i) => { const b = button('choice', sp.b?.[i] ?? t, () => { if (!multi) return send([i]); picked.has(i) ? picked.delete(i) : picked.add(i); b.setAttribute('aria-pressed', String(picked.has(i))); }); if (multi) b.setAttribute('aria-pressed', 'false'); else if (state.tried.includes(JSON.stringify([i]))) b.disabled = true; list.append(b); }); k.push(list); if (multi) k.push(button('go', 'これで決定', () => send([...picked])));
        }
        else if (sp?.sum != null) {
          k.push(note); split ??= sp.parts.map(() => 0); const rest = el('p', 'rest'), list = el('div', 'splits'), done = button('go', 'これで決定', () => send(split.map(String)));
          const sync = () => { const d = sp.sum - split.reduce((a, b) => a + b, 0); rest.textContent = d === 0 ? `ぴったり${sp.sum.toLocaleString('en-US')}${sp.unit}!` : d > 0 ? `あと${d.toLocaleString('en-US')}${sp.unit}、どこかに入れよう` : `${(-d).toLocaleString('en-US')}${sp.unit}、多いよ`; rest.className = d === 0 ? 'rest ok' : 'rest'; done.disabled = d !== 0; };
          sp.parts.forEach((name, i) => { const w = el('label', 'split'), x = el('input'), o = el('output', null, split[i].toLocaleString('en-US')); Object.assign(x, { type: 'range', min: 0, max: sp.sum, step: 100 }); x.value = split[i]; x.addEventListener('input', () => { const others = split.reduce((a, b, j) => (j === i ? a : a + b), 0); split[i] = Math.min(Number(x.value), sp.sum - others); x.value = split[i]; o.textContent = split[i].toLocaleString('en-US'); sync(); }); w.append(el('span', null, name), x, o); list.append(w); });
          k.push(list, rest, done); sync();
        }
        if (s.phase === 'think') { const row = el('div', 'row'), more = hintCount(state, quest, v.play) - state.hintsShown; row.append(more > 0 ? button('sub', state.hintsShown ? `もっとヒント（あと${more}）` : 'ヒントをもらう', () => { sfx('key'); apply(useHint(state, quest, v.play)); draw(); }) : button('sub', '答えを見る', toAnswer), button('sub', '見直す', async () => { $('calc').hidden = true; await review(); $('calc').hidden = false; })); k.push(row); }
        else if (s.phase !== 'read' && canReveal(state, quest, v.play)) k.push(button('sub', 'わからない。答えを見る', toAnswer));
        $('paper').replaceChildren(...k); $('calc').hidden = false;
      }
      const toAnswer = async () => { $('calc').hidden = true; await showAnswer(); close('reveal'); };
      keyin = null; draw(); $('paper').scrollTop = 0;
    });
  }
  let keyin = null; addEventListener('keydown', (e) => { if (!$('calc').hidden && $('card').hidden) keyin?.(e); });

  // ---- 進行 ----
  const shell = {
    canvas, box, v, get state() { return state; }, get shakeOn() { return shakeOn; }, get panelOpen() { return !$('calc').hidden || !$('card').hidden; }, ask, lost, review, hintCard, hud, pow, tip, advance: () => route(), given: (i) => progress.log().findLast((e) => e.questId === id && e.type === 'answer' && e.data.phase === 'think' && e.data.i === i && e.data.correct)?.data.input ?? null,
    answer: (input) => { const x = answer(state, quest, v.play, input); if (x.events.length) { state = x.state; const got = progress.save(x.events, quest); if (got) reward = got; } hud(); if (x.result === 'wrong') sfx('wrong'); return x.result; },
    shake: () => { if (shakeOn) shakeAmt = 1; }, get shakeAmount() { return shakeAmt * shakeAmt * .07; },
    say: (s, t = 2) => { $('say').textContent = s; $('say').hidden = false; sayT = t; },
    placeSay(x, y, z, cam, top = 84) { const b = $('say'); if (b.hidden) return; const p = V(x, y, z).project(cam), w = b.offsetWidth / 2 + 10; b.style.transform = `translate(${Math.min(W - w, Math.max(w, (p.x * .5 + .5) * W)) - b.offsetWidth / 2}px,${Math.max(top, (-p.y * .5 + .5) * H - b.offsetHeight / 2)}px)`; },
  };
  box.dataset.quest = id; const { stage: createBoss, lesson } = await mod, stage = createBoss(shell), L = lesson({ canvas, v, onDone: () => { progress.put({ type: 'learn_done', questId: id, data: {} }); $('hud').hidden = false; learnDone?.(); } }); let learnDone = null;
  const learnGame = () => new Promise((f) => { learnDone = f; $('hud').hidden = true; L.start(id, v.num); });
  async function route() {
    if (state.status === 'won') return win(); if (state.status === 'lost') { await lost(); return route(); }
    const s = cur(); $('home').hidden = false;
    if (s.phase === 'listen') { await ask(); return route(); }
    if (s.phase === 'read') {
      if (!learned()) { const ul = el('ul', 'how'); LEARN.forEach(([a, b], i) => { const li = el('li'); li.append(el('b', null, LEARN.length > 1 ? `学習${i + 1}　${a}` : a), el('span', null, b)); ul.append(li); }); if (await card(el('h2', null, 'ボス戦の前に、学習ゲーム!'), ul, go('学習ゲームをする', true), go('もう知ってる。ボス戦へ', false, 'sub'))) await learnGame(); else progress.put({ type: 'learn_done', questId: id, data: { skipped: true } }); }
      if (await ask() === 'learn') await learnGame(); return route();
    }
    if (s.phase === 'think') return stage.begin(s.i);
    stage.stop(); await ask(); return route();
  }
  async function win() {
    stage.stop(); $('home').hidden = true; tip(''); hud(quest.think.length); stage.finale(); sfx('win'); await wait(2.6); const loot = el('ul', 'loot'), row = (a, b, c) => { const li = el('li'); li.append(el('span', null, a), el('strong', null, b)); if (c) li.append(el('small', null, c)); loot.append(li); };
    if (reward) { row('コイン', `+${reward.coins}`, `${reward.parts.map((p) => `${p.label} ${p.coins}`).join('　')}　／　さいふ ${reward.wallet.toLocaleString('en-US')}コイン`); const up = Object.entries(reward.powers); if (up.length) row('パワーアップ', up.map(([k, n]) => `${k} +${n}`).join('　')); if (reward.firstTime) row('お店が育った', quest.reward); } row('合言葉を、声に出して言おう', quest.english); sfx('coin');
    const x = await card(el('h2', null, 'クエストクリア!'), el('p', null, quest.win), loot, go('町へもどる', 'town'), ...(canVary(id) ? [go('問題を変えて、もう1回', 'again', 'sub')] : [])); if (x === 'again') location.reload(); else goTown(true);
  }

  // ---- はじめる ----
  const size = () => { W = box.clientWidth; H = box.clientHeight; r.setSize(W, H, false); stage.size(W, H); L.size(W, H); }; new ResizeObserver(size).observe(box); size(); hud(); $('wait').remove(); $('hud').hidden = false; $('home').addEventListener('click', () => goTown(false));
  let last = 0, n = 0, total = 0, slow = 0;
  r.setAnimationLoop((now) => {
    const raw = last ? (now - last) / 1000 : .016, dt = Math.min(.05, raw); last = now; // 重い端末では、画面のこまかさと影を自動で下げる
    if (raw < .5) { total += raw; if (++n === 80) { if (total / n > .027 && slow < 3) { slow++; if (slow < 3) { pr = Math.max(1, pr * .72); r.setPixelRatio(pr); size(); } else flatLight = true; } n = total = 0; } }
    if (sayT > 0 && (sayT -= dt) <= 0) $('say').hidden = true; shakeAmt = Math.max(0, shakeAmt - dt * 2.4); if (L.on) { L.step(dt); L.render(r); } else { stage.step(dt); stage.render(r); }
  });
  if (import.meta.env.VITE_TEST) window.__s = () => ({ state, learn: L.state(), stage: stage.state(), num: v.num, play: v.play, learned: learned(), panel: shell.panelOpen });
  const opt = (label, get, set) => { const b = button('', '', () => { set(!get()); draw(); }), draw = () => { b.textContent = `${label}：${get() ? 'あり' : 'なし'}`; b.setAttribute('aria-pressed', String(get())); }; draw(); return b; }, row = el('div', 'opt'); row.append(opt('音', () => soundOn, (x) => { soundOn = x; setSound(x); keep(storage, 'nazenaru.sound', x ? 'on' : 'off'); }), opt('画面のゆれ', () => shakeOn, (x) => { shakeOn = x; }));
  const tag = el('p', 'subj', SUBJECT(quest)), again = state.step > 0 ? 'つづきから' : 'はじめる';
  const x = await card(tag, el('h1', null, quest.enemy.name), el('p', null, num ? '前とちがう問題が出るよ。' : `「${quest.enemy.trouble}」で、お店がピンチ!`), go(again, 'go'), row, go('2Dで遊ぶ', 'flat', 'sub'), go('町へもどる', 'town', 'sub'));
  if (x === 'flat') return flat(); if (x === 'town') return goTown(false); startMusic(); route();
}
start().catch((e) => { console.error(e); const w = $('wait'); if (w) w.textContent = '3Dを表示できませんでした。2Dで開きます…'; setTimeout(flat, 1200); });
