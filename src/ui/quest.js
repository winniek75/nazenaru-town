// クエストの画面。進行の判定は engine/quest.js にまかせ、ここは見せるだけ。
import { buildSteps, answer, useHint, retry, hintsFor, hintCount, canReveal, reveal, showScript, HEARTS } from '../engine/quest.js';
import { POWERS } from './town.js';
import { el, button } from './dom.js';
import { splitTerms } from '../engine/glossary.js';
import { createSfx } from './sfx.js';
import { createBattleStage, POWER_COLORS } from './battle-stage.js';

const PHASES = [['listen', '聞く'], ['read', '読み解く'], ['think', '考える'], ['tell', '伝える']];
const keyOf = (v) => JSON.stringify([v]);

export function renderQuest(root, { quest, play, state: initial, soundOn, glossary = [], freshTerms = [], allTerms = [], onEvents, onExit }) {
  let state = initial;
  let message = '';
  const steps = buildSteps(quest, play);
  const audio = soundOn ? new Audio(`/audio/theme1/q${String(quest.no).padStart(2, '0')}.mp3`) : null;

  let flash = null; // 正解した直後に見せる結果。「つぎへ」で消える
  let reward = null; // クリアしたときのごほうび
  let celebrated = false;
  const sfx = createSfx(soundOn);
  const battle = createBattleStage({ enemy: quest.enemy, quest, color: POWER_COLORS[POWERS[quest.weakness[0]].key], total: quest.think.length, hearts: HEARTS, boss: quest.field === 'ボス戦' });
  const closeFlash = () => { const last = flash?.last; flash = null; if (last && state.status === 'won') battle.cue('finish', quest.english); draw(); };
  const leave = () => { audio?.pause(); battle.destroy(); onExit(state); };
  let view = null; // 見直している問題の番号。null なら、いまの問題
  let plays = 0; // 指令を聞いた回数
  let audioBroken = false;
  const playAudio = () => {
    if (!audio) return;
    audio.currentTime = 0;
    audio.play().then(() => { plays += 1; if (plays <= 2 && view == null && !flash && steps[state.step]?.phase === 'listen') draw(); }).catch(() => { audioBroken = true; draw(); });
  };
  audio?.addEventListener('error', () => { audioBroken = true; draw(); });
  const listenButton = () => button('listen', plays === 0 ? '指令を聞く' : `もう一度聞く（${plays}回聞いた）`, playAudio);
  // 文章を見てよいのは、音声なしのとき、音声が出ないとき、文章を出したあと
  const scriptOpen = () => !audio || audioBroken || state.scriptShown;
  let shake = false;
  const apply = (r, msg) => { state = r.state; if (r.events.length) { const got = onEvents(r.events); if (got) reward = got; } message = msg ?? ''; draw(); };
  const submit = (input) => {
    const step = steps[state.step];
    const r = answer(state, quest, play, input);
    if (r.result === 'correct' && step.phase !== 'read') {
      const spec = step.input; const picked = [].concat(input);
      const said = spec.c ? picked.map((k) => spec.c[k]).join('、') : picked.map((v) => `${String(v).normalize('NFKC').trim()}${spec.unit && picked.length === 1 ? spec.unit : ''}`).join('、');
      flash = { step, said, combo: r.state.combo, last: r.state.status === 'won' };
    }
    shake = r.result === 'wrong';
    if (step.phase === 'think' && r.result === 'correct') battle.cue('hit'); else if (step.phase === 'think' && r.result === 'wrong') battle.cue('miss');
    if (r.result === 'correct' && step.phase !== 'read') sfx.hit(); else if (r.result === 'wrong') sfx.miss();
    const msg = { correct: '', wrong: step.phase === 'think' ? 'ざんねん、はずれ。やる気が1つ減った。' : 'ざんねん、ちがうみたい。もう一度。', repeat: 'それは、さっきためした答え。', empty: '答えを入れてね。', ignored: '' }[r.result];
    apply(r, msg);
  };

  // ことばの説明つきの文。説明のあることばは、おすと意味が出る。
  function fill(node, text) {
    for (const seg of splitTerms(text, glossary)) {
      if (!seg.term) { node.append(document.createTextNode(seg.text)); continue; }
      const b = button('term', seg.text, () => {
        const open = node.nextElementSibling?.classList.contains('term-pop') ? node.nextElementSibling : null;
        const same = open?.dataset.term === seg.term.id; open?.remove(); node.querySelectorAll('.term').forEach((t) => t.setAttribute('aria-expanded', 'false'));
        if (same) return;
        const pop = termCard(seg.term, 'term-pop'); pop.dataset.term = seg.term.id; pop.setAttribute('role', 'status'); node.after(pop); b.setAttribute('aria-expanded', 'true');
      });
      b.setAttribute('aria-expanded', 'false'); node.append(b);
    }
    return node;
  }
  const rich = (cls, text, tag = 'p') => fill(el(tag, cls), text);
  function termCard(t, cls) {
    const card = el('div', cls); const head = el('p', 'term-head'); head.append(el('strong', null, t.word), el('span', 'term-yomi', t.yomi));
    card.append(head, el('p', 'term-meaning', t.meaning), el('p', 'term-example', `たとえば：${t.example}`));
    return card;
  }
  // 聞く前には、指令に出てくることばだけ。のこりは、資料を読むときに見せる。
  const heard = new Set(splitTerms([quest.listen.script, ...quest.listen.checks.map((c) => c.q)].join('。'), glossary).filter((x) => x.term).map((x) => x.term.id));
  const wordsFirst = freshTerms.filter((t) => heard.has(t.id)); const wordsLater = freshTerms.filter((t) => !heard.has(t.id));
  function newWords(list, title) {
    const box = el('section', 'newwords'); box.append(el('h3', 'newwords-title', title));
    list.forEach((t) => box.append(termCard(t, 'term-card')));
    return box;
  }

  const showAnswer = () => {
    const step = steps[state.step]; const r = reveal(state, quest, play);
    if (!r.events.length) return;
    const spec = step.input;
    const said = spec.c ? (spec.any ? 'どれをえらんでも正解。自分の考えでえらべる' : spec.ok.map((k) => spec.c[k]).join('、')) : spec.sum != null ? `合計が${spec.sum.toLocaleString()}${spec.unit ?? ''}になれば、どんな分け方でも正解` : step.a;
    flash = { reveal: true, step, said, ways: step.input.hints ?? [], last: r.state.status === 'won' };
    if (step.phase === 'think') battle.cue('reveal');
    apply(r);
  };
  const stuckButton = () => button('stuck', 'わからない。答えを見る', showAnswer);

  function lookBack() {
    const box = el('div', 'lookback');
    if (state.step > 0) box.append(button('prev', 'まえの問題を見直す', () => { view = state.step - 1; message = ''; draw(); }));
    const order = el('details', 'again'); order.append(el('summary', null, '指令をもう一度'));
    if (audio && !audioBroken) order.append(listenButton());
    order.append(rich('subtitle', quest.listen.script)); box.append(order);
    const more = el('details', 'again'); more.append(el('summary', null, '資料をもう一度見る'), rich('material', quest.read)); box.append(more);
    if (allTerms.length) { const words = el('details', 'again'); words.append(el('summary', null, `ことばの説明（${allTerms.length}）`)); allTerms.forEach((t) => words.append(termCard(t, 'term-card'))); box.append(words); }
    return box;
  }

  // 前の問題の見直し。見るだけで、答え直しはできない。
  function review(panel) {
    const s = steps[view]; const label = PHASES.find(([k]) => k === s.phase)[1];
    panel.classList.add('panel-review');
    panel.append(el('p', 'review-tag', `見直し　${view + 1}／${state.step}`), el('h2', 'panel-title', s.phase === 'think' ? `${label} ${s.i + 1}／${quest.think.length}` : label));
    if (s.phase === 'listen') {
      if (audio && !audioBroken) panel.append(listenButton());
      if (scriptOpen() || steps[state.step].phase !== 'listen') panel.append(rich('subtitle', quest.listen.script));
    }
    if (s.phase === 'read') panel.append(rich('material', quest.read));
    else if (s.phase === 'tell') {
      const p = el('p', 'tell-line'); const parts = quest.tell.template.split('（　）');
      parts.forEach((text, i) => { fill(p, text); if (i === parts.length - 1) return; const spec = play.tell[i]; const v = [].concat(state.told?.[i] ?? [])[0]; p.append(el('span', i <= s.i ? 'blank blank-done' : 'blank', i <= s.i ? (spec.c ? spec.c[v] ?? '' : String(v ?? '')) : '　　')); });
      panel.append(p);
    } else {
      panel.append(rich('question', s.q));
      const ans = el('p', 'right-a'); ans.append(el('span', 'right-a-label', '答え'), el('strong', null, s.a)); panel.append(ans);
      if (s.note) panel.append(rich('right-note', s.note));
    }
    const row = el('div', 'review-nav');
    const prev = button('prev', 'まえへ', () => { view -= 1; draw(); }); prev.disabled = view === 0;
    const next = button('prev', 'つぎへ', () => { view += 1; if (view >= state.step) view = null; draw(); });
    row.append(prev, next); panel.append(row);
    panel.append(button('go', 'いまの問題にもどる', () => { view = null; draw(); }));
  }

  function inputFor(step) {
    const spec = step.input; const box = el('div', 'answer');
    if (spec.c) {
      const multi = !spec.any && spec.ok.length > 1; const picked = new Set();
      if (multi) box.append(el('p', 'answer-how', `${spec.ok.length}つえらぶ`));
      const list = el('div', 'choices');
      spec.c.forEach((label, k) => {
        const b = button('choice', label, () => {
          if (!multi) return submit([k]);
          picked.has(k) ? picked.delete(k) : picked.add(k);
          b.setAttribute('aria-pressed', String(picked.has(k)));
        });
        if (multi) b.setAttribute('aria-pressed', 'false');
        else if (state.tried.includes(keyOf(k))) b.disabled = true;
        list.append(b);
      });
      box.append(list);
      if (multi) box.append(button('go', 'これで決定', () => submit([...picked])));
      return box;
    }
    const labels = spec.nums ? spec.labels : spec.sum != null ? spec.parts : [null];
    const fields = labels.map((label) => {
      const wrap = el('label', 'num');
      if (label) wrap.append(el('span', 'num-label', label));
      const i = el('input', 'num-input'); i.inputMode = 'numeric'; i.autocomplete = 'off'; i.setAttribute('aria-label', label ?? '答え');
      wrap.append(i); if (spec.unit) wrap.append(el('span', 'num-unit', spec.unit));
      return [wrap, i];
    });
    const form = el('form', 'nums'); fields.forEach(([w]) => form.append(w));
    if (spec.sum != null) {
      const total = el('p', 'answer-how', `合計 0／${spec.sum.toLocaleString()}`);
      form.addEventListener('input', () => { total.textContent = `合計 ${fields.reduce((a, [, i]) => a + (Number(i.value.normalize('NFKC').replace(/,/g, '')) || 0), 0).toLocaleString()}／${spec.sum.toLocaleString()}`; });
      box.append(total);
    }
    const go = el('button', 'go', '決定'); go.type = 'submit'; form.append(go);
    form.addEventListener('submit', (e) => { e.preventDefault(); const v = fields.map(([, i]) => i.value); submit(v.length === 1 ? v[0] : v); });
    box.append(form);
    return box;
  }

  function tellLine(step) {
    const p = el('p', 'tell-line'); const parts = quest.tell.template.split('（　）');
    parts.forEach((text, i) => {
      fill(p, text);
      if (i === parts.length - 1) return;
      const done = i < step.i; const spec = play.tell[i];
      const v = [].concat(state.told?.[i] ?? [])[0];
      const chosen = !done ? '　　' : spec.c ? spec.c[v] ?? '' : String(v ?? '');
      p.append(el('span', `blank${i === step.i ? ' blank-now' : ''}${done ? ' blank-done' : ''}`, chosen));
    });
    return p;
  }

  function draw() {
    root.replaceChildren();
    const page = el('main', 'quest'); page.style.setProperty('--c', `var(--${POWERS[quest.weakness[0]].key})`);
    const top = el('div', 'quest-top');
    top.append(button('back', '町へもどる', leave), el('span', 'quest-no', `クエスト${quest.no}`));
    page.append(top);

    const wonNow = state.status === 'won' && !flash && view == null;
    battle.set({ hits: state.hits, hearts: state.hearts, combo: state.combo });
    const stage = el('section', wonNow ? 'stage stage-battle stage-won' : 'stage stage-battle');
    stage.append(el('h1', 'sr-only', `${quest.enemy.name}。こまりごとは${quest.enemy.trouble}`), battle.el);
    if (wonNow) stage.append(el('p', 'stage-open', 'シャッターが開いた!'));
    page.append(stage);

    const step = steps[Math.min(state.step, steps.length - 1)];
    const nav = el('ol', 'phases'); const now = view != null ? PHASES.findIndex(([k]) => k === steps[view].phase) : state.status === 'won' ? 4 : PHASES.findIndex(([k]) => k === step.phase);
    PHASES.forEach(([, label], i) => { const li = el('li', i === now ? 'phase phase-now' : i < now ? 'phase phase-done' : 'phase', label); if (i === now) li.setAttribute('aria-current', 'step'); nav.append(li); });
    page.append(nav);

    const panel = el('section', shake ? 'panel panel-shake' : 'panel'); shake = false;
    if (view != null) { review(panel); page.append(panel); root.append(page); return; }
    if (flash) {
      const f = flash;
      if (f.reveal) {
        panel.classList.add('panel-reveal');
        panel.append(el('h2', 'panel-title', '答えを見て、たしかめよう'));
        if (f.step.phase !== 'tell') panel.append(rich('question', f.step.q));
        if (f.ways.length) {
          const names = f.ways.length === 1 ? ['助っ人のひとこと'] : ['まず、ここを見る', 'つぎに、こう考える', 'さいごに、計算やたしかめ'];
          const ol = el('ol', 'ways');
          f.ways.forEach((h, i) => { const li = el('li', 'way'); const body = el('div', 'way-body'); body.append(el('span', 'way-name', names[i] ?? ''), rich('way-text', h, 'span')); li.append(el('span', 'way-no', String(i + 1)), body); ol.append(li); });
          panel.append(ol, el('p', 'so', 'だから'));
        }
        const ans = el('p', 'right-a reveal-a'); ans.append(el('span', 'right-a-label', '答え'), el('strong', null, f.said)); panel.append(ans);
        if (f.step.note) panel.append(rich('right-note', f.step.note));
        panel.append(el('p', 'calm', f.step.phase === 'think' ? 'わからないときに答えを見るのも、りっぱな作戦。シャッターは1まい開いたよ。やる気は減らない。コンボは0からやり直し。' : 'わからないときに答えを見るのも、りっぱな作戦。'));
        const next = button('go', f.last ? 'とどめをさす' : 'わかった。つぎへ', closeFlash);
        panel.append(next); page.append(panel); root.append(page); next.focus({ preventScroll: true });
        return;
      }
      panel.classList.add('panel-right');
      const stamp = el('p', 'stamp', '正解!'); stamp.setAttribute('role', 'status');
      panel.append(stamp);
      panel.append(el('p', 'right-kind', f.step.phase === 'think' ? (f.combo >= 2 ? `${f.combo}れんぞくヒット! シャッターが1まい開いた` : 'ヒット! シャッターが1まい開いた') : f.step.phase === 'listen' ? 'よく聞けた! 弱点が見えてきた' : f.last ? 'とどめの一言が決まった!' : 'その調子。もう1つ、うめよう'));
      if (f.step.phase !== 'tell') panel.append(rich('right-q', f.step.q));
      const ans = el('p', 'right-a'); ans.append(el('span', 'right-a-label', 'きみの答え'), el('strong', null, f.said)); panel.append(ans);
      if (f.step.note) panel.append(rich('right-note', f.step.note));
      const next = button('go', f.last ? 'とどめをさす' : 'つぎへ', closeFlash);
      panel.append(next); page.append(panel); root.append(page); next.focus({ preventScroll: true });
      return;
    }
    if (state.status === 'won') {
      panel.classList.add('panel-won');
      panel.append(el('h2', 'won-title', 'クエストクリア'), rich('serif', quest.win));
      const list = el('ol', 'loot');
      const row = (cls, label, value, sub) => { const li = el('li', `loot-row ${cls}`); const body = el('div', 'loot-body'); body.append(el('span', 'loot-label', label), el('strong', 'loot-value', value)); if (sub) body.append(el('span', 'loot-sub', sub)); li.append(body); list.append(li); return li; };
      if (reward) {
        const coin = row('loot-coin', 'コイン', '+0', reward.parts.map((p) => `${p.label} ${p.coins}`).join('　'));
        const value = coin.querySelector('.loot-value');
        if (!celebrated && !matchMedia('(prefers-reduced-motion: reduce)').matches) { let n = 0; const step = Math.max(1, Math.round(reward.coins / 24)); const t = setInterval(() => { n = Math.min(reward.coins, n + step); value.textContent = `+${n}`; if (n >= reward.coins) clearInterval(t); }, 40); } else value.textContent = `+${reward.coins}`;
        coin.querySelector('.loot-body').append(el('span', 'loot-sub', `さいふ ${reward.wallet.toLocaleString()}コイン`));
        const ups = Object.entries(reward.powers);
        if (ups.length) { const li = row('loot-power', 'パワーアップ', ups.map(([k, v]) => `${k} +${v}`).join('　')); const dots = el('span', 'loot-dots'); ups.forEach(([k]) => dots.append(el('span', `lantern lantern-${POWERS[k].key}`, POWERS[k].mark))); li.prepend(dots); }
        if (reward.firstTime) row('loot-shop', 'お店が育った', quest.reward);
      } else row('loot-shop', 'お店', quest.reward);
      row('loot-word', '合言葉を、声に出して言おう', quest.english);
      panel.append(list, button('go', '町へもどる', leave));
      if (!celebrated) { celebrated = true; sfx.shutter(); setTimeout(() => sfx.clear(), 450); if (reward) setTimeout(() => sfx.coin(), 1100); }
    } else if (state.status === 'lost') {
      panel.append(el('h2', 'panel-title', 'やる気が切れた'), el('p', 'serif', quest.lose), el('p', 'calm', '何もなくなっていないよ。同じ問題から、ヒントつきでもう一度。'));
      panel.append(button('go', 'ヒントつきで、もう一度', () => apply(retry(state))));
    } else if (step.phase === 'listen') {
      panel.append(el('h2', 'panel-title', '指令を聞いて、弱点を見つけよう'));
      if (state.step > 0) panel.append(button('prev', 'まえの問題を見直す', () => { view = state.step - 1; message = ''; draw(); }));
      if (wordsFirst.length && state.step === 0) panel.append(newWords(wordsFirst, '指令に出てくる、新しいことば'));
      if (audio && !audioBroken) panel.append(listenButton());
      if (scriptOpen()) panel.append(rich('subtitle', quest.listen.script));
      else if (plays >= 2 || state.tried.length >= 1) panel.append(button('hint', '聞き取れない。文章で読む', () => apply(showScript(state), message)));
      else panel.append(el('p', 'calm', plays === 0 ? '耳で聞いて答えよう。文章は出ないよ。' : 'もう一度聞いてもいいよ。2回聞いてもむずかしいときは、文章で読める。'));
      panel.append(rich('question', step.q), inputFor(step));
      if (canReveal(state, quest, play)) panel.append(stuckButton());
    } else if (step.phase === 'read') {
      panel.append(el('h2', 'panel-title', '資料を読んで、わざを決めよう'), button('prev', 'まえの問題を見直す', () => { view = state.step - 1; draw(); }), rich('material', quest.read));
      if (wordsLater.length) panel.append(newWords(wordsLater, 'バトルに出てくる、新しいことば'));
      if (quest.safety) panel.append(el('p', 'safety', quest.safety));
      panel.append(button('go', '読んだ。バトル開始', () => submit('next')));
    } else {
      const title = step.phase === 'think' ? `こうげき ${step.i + 1}／${quest.think.length}${step.power ? `　${step.power}のシャッター` : ''}` : 'とどめ。理由を伝えよう';
      panel.append(el('h2', 'panel-title', title));
      panel.append(lookBack());
      panel.append(step.phase === 'tell' ? tellLine(step) : rich('question', step.q), inputFor(step));
      if (step.phase === 'think') {
        const shown = hintsFor(state, quest, play); const max = hintCount(state, quest, play);
        if (shown.length) { const box = el('div', 'hints'); box.append(el('p', 'hints-title', quest.hintStyle === 'helpers' ? '助っ人のひとこと' : 'この問題のヒント')); const ol = el('ol'); shown.forEach((h) => ol.append(rich(null, h, 'li'))); box.append(ol); panel.append(box); }
        const help = el('div', 'help'); help.append(el('p', 'help-title', 'わからないときは')); panel.append(help);
        if (state.hintsShown < max) help.append(button('hint', quest.hintStyle === 'helpers' ? '助っ人をよぶ' : state.hintsShown === 0 ? 'この問題のヒントをもらう' : `もっとヒントをもらう（あと${max - state.hintsShown}回）`, () => { battle.cue('help', state.hintsShown); apply(useHint(state, quest, play), message); }));
        else help.append(stuckButton());
      } else if (canReveal(state, quest, play)) {
        panel.append(stuckButton());
      }
    }
    if (message) { const m = el('p', 'message', message); m.setAttribute('role', 'status'); const at = panel.querySelector('.answer'); if (at) at.before(m); else panel.append(m); }
    page.append(panel);
    root.append(page);
    root.querySelector('.num-input')?.focus({ preventScroll: true });
  }
  draw();
}
