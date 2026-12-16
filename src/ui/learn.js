// 「ならう」画面と れんしゅう戦。クエスト1の前に、初めてだけ出る。
// 判定は engine/quest.js の isCorrect を使う。ここは見せるだけ。
import { isCorrect } from '../engine/quest.js';
import { warmSpec } from '../engine/learn.js';
import { el, button } from './dom.js';
import { createBattleStage, POWER_COLORS } from './battle-stage.js';
import { createSfx } from './sfx.js';

const grid = (filled, cls = 'pgrid') => {
  const g = el('div', cls); g.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 100; i += 1) g.append(el('span', i < filled ? 'pcell on' : 'pcell'));
  return g;
};

export function renderLearn(root, { data, soundOn, onDone, onExit }) {
  const { lesson, warm } = data;
  const sfx = createSfx(soundOn);
  let step = 0; // 0 ますを見る / 1 ぬる / 2 300コイン / 3 れんしゅう戦 / 4 おわり
  let painted = 0; let painDone = false;
  const W = { i: 0, hearts: 3, hints: 0, tried: [], msg: '', flash: null, won: false, revealed: false };
  let battle = null;
  const leave = (how) => { battle?.destroy(); how ? onDone(how) : onExit(); };

  const STEPS = ['しくみ', 'ぬってみる', 'つかう', 'れんしゅう'];
  const nav = () => { const ol = el('ol', 'phases'); STEPS.forEach((t, i) => { const li = el('li', i === step ? 'phase phase-now' : i < step ? 'phase phase-done' : 'phase', t); if (i === step) li.setAttribute('aria-current', 'step'); ol.append(li); }); return ol; };
  // 説明のページは縦に読む専用の枠。れんしゅう戦だけ、本編と同じ2段組みの枠を使う
  function page(titleNo, battleLayout = false) {
    const p = el('main', battleLayout ? 'quest' : 'learn-page'); p.style.setProperty('--c', 'var(--math)');
    const top = el('div', 'quest-top');
    top.append(button('back', '町へもどる', () => leave(null)), el('span', 'quest-no', titleNo));
    p.append(top);
    return p;
  }

  function lessonView() {
    root.replaceChildren();
    const p = page('ならう');
    const card = el('section', 'learn-card');
    card.append(nav());
    if (step === 0) {
      card.append(el('h1', 'panel-title', lesson.intro.title), el('p', 'learn-text', lesson.intro.text), grid(100), el('p', 'learn-cap', lesson.intro.caption));
      card.append(button('go', 'つぎへ', () => { step = 1; lessonView(); }));
    } else if (step === 1) {
      card.append(el('h1', 'panel-title', lesson.paint.title), el('p', 'learn-text', lesson.paint.text));
      const g = el('div', 'pgrid pgrid-tap'); const cells = [];
      const paint = (k) => { painted = k + 1; cells.forEach((c, i) => c.classList.toggle('on', i < painted)); meter.textContent = `${painted}マス　＝　${painted}%`; sfx.coin(); check(); };
      for (let i = 0; i < 100; i += 1) { const c = button('pcell', '', () => paint(i)); c.setAttribute('aria-label', `${i + 1}マス目まで、ぬる`); cells.push(c); g.append(c); }
      const meter = el('p', 'learn-meter', '0マス　＝　0%'); meter.setAttribute('aria-live', 'polite');
      const note = el('p', 'learn-ok'); note.hidden = true;
      const next = button('go', 'つぎへ', () => { step = 2; lessonView(); }); next.disabled = true;
      function check() {
        const ok = painted === lesson.paint.target; painDone = ok; next.disabled = !ok;
        note.hidden = painted === 0;
        note.textContent = ok ? lesson.paint.done : painted > lesson.paint.target ? 'ぬりすぎ。もう少しもどしてみよう' : 'もう少し。20マスをめざそう';
      }
      card.append(g, meter, note, next);
      card.append(button('prev', 'まえにもどる', () => { step = 0; lessonView(); }));
    } else {
      const ex = lesson.example;
      card.append(el('h1', 'panel-title', ex.title), el('p', 'learn-text', ex.text));
      const row = el('div', 'pgrid-row'); for (let i = 0; i < 3; i += 1) row.append(grid(ex.rate, 'pgrid pgrid-mini'));
      card.append(row);
      ex.notes.forEach((n) => card.append(el('p', 'learn-note', n)));
      card.append(button('go', 'れんしゅう戦へ', () => { step = 3; startWarm(); }));
      card.append(button('prev', 'まえにもどる', () => { step = 1; lessonView(); }));
    }
    if (step < 3) card.append(button('hint learn-skip', 'とばす', () => leave('skip')));
    p.append(card); root.append(p);
  }

  function startWarm() {
    battle = createBattleStage({ enemy: warm.enemy, quest: { id: 'warm', reward: '' }, color: POWER_COLORS.math, total: warm.questions.length, hearts: 3, kind: 'chibi', warm: true });
    warmView();
  }

  function warmView() {
    root.replaceChildren();
    const p = page('れんしゅう', true);
    const hits = W.i + (W.flash?.hit ? 1 : 0);
    battle.set({ hits: W.won ? warm.questions.length : hits, hearts: W.hearts, combo: 0 });
    const stage = el('section', 'stage stage-battle');
    stage.append(el('h1', 'sr-only', `${warm.enemy.name}。れんしゅう戦`), battle.el);
    p.append(stage);
    const panel = el('div', 'panel');
    if (W.won) {
      panel.append(el('h2', 'panel-title', 'れんしゅう戦、クリア!'), el('p', 'serif', warm.win), el('p', 'calm', warm.after));
      panel.append(button('go', 'クエスト1へ', () => leave('learned')));
    } else {
      const q = warm.questions[W.i];
      panel.append(el('h2', 'panel-title', `れんしゅう ${W.i + 1}／${warm.questions.length}`), el('p', 'calm', W.i === 0 && W.hearts === 3 && !W.tried.length ? warm.intro : ' '));
      panel.append(el('p', 'question', q.q));
      if (W.flash) {
        const f = el('div', 'result'); f.append(el('p', 'serif', W.flash.hit ? 'せいかい!' : 'こたえはこれ'), el('p', 'material', `${q.a}。${q.note}`));
        panel.append(f, button('go', W.i + 1 >= warm.questions.length ? 'つぎへ' : 'つぎの問題', () => { W.flash = null; W.hints = 0; W.tried = []; W.msg = ''; W.i += 1; if (W.i >= warm.questions.length) { W.won = true; battle.cue('finish', warm.english); sfx.clear(); } warmView(); }));
      } else {
        const label = el('label', 'num'); label.append(el('span', 'num-label', '答え'));
        const inp = el('input', 'num-input'); inp.type = 'text'; inp.inputMode = 'numeric'; inp.autocomplete = 'off'; inp.setAttribute('aria-label', '答えの数字');
        label.append(inp, el('span', null, q.unit));
        const submit = () => {
          const v = inp.value.trim(); if (!v) { W.msg = '数字を入れてね'; return warmView(); }
          if (isCorrect(warmSpec(q), v)) { W.flash = { hit: true }; W.msg = ''; battle.cue('hit'); sfx.hit(); return warmView(); }
          if (W.tried.includes(v)) { W.msg = 'さっきと同じ答えだよ。ヒントを見てみよう'; return warmView(); }
          W.tried.push(v); W.hearts -= 1; battle.cue('miss'); sfx.miss();
          if (W.hearts <= 0) { W.hearts = 3; W.flash = { hit: false }; battle.cue('reveal'); W.msg = ''; return warmView(); } // れんしゅうなので、やる気が0でも先に進める
          W.msg = 'おしい。ヒントを見てみよう'; return warmView();
        };
        inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
        panel.append(label, button('go', 'こたえる', submit));
        if (W.hints) { const box = el('div', 'hints'); box.append(el('p', 'hints-title', 'この問題のヒント')); const ol = el('ol'); q.hints.slice(0, W.hints).forEach((h) => ol.append(el('li', null, h))); box.append(ol); panel.append(box); }
        if (W.hints < q.hints.length) panel.append(button('hint', W.hints ? 'もっとヒントをもらう' : 'ヒントをもらう', () => { W.hints += 1; battle.cue('help', W.hints - 1); warmView(); }));
        else panel.append(button('hint', 'こたえを見る', () => { W.flash = { hit: false }; battle.cue('reveal'); warmView(); }));
        if (W.msg) { const m = el('p', 'message', W.msg); m.setAttribute('role', 'status'); panel.prepend(m); }
        setTimeout(() => inp.focus({ preventScroll: true }), 0);
      }
    }
    p.append(nav(), panel); root.append(p);
  }

  lessonView();
}
