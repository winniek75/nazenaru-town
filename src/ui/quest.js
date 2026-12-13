// クエストの画面。進行の判定は engine/quest.js にまかせ、ここは見せるだけ。
import { buildSteps, answer, useHint, retry, hintsFor, HEARTS, MAX_HINTS } from '../engine/quest.js';
import { POWERS } from './town.js';
import { el, button } from './dom.js';

const PHASES = [['listen', '聞く'], ['read', '読み解く'], ['think', '考える'], ['tell', '伝える']];
const keyOf = (v) => JSON.stringify([v]);

export function renderQuest(root, { quest, play, state: initial, soundOn, onEvents, onExit }) {
  let state = initial;
  let message = '';
  const steps = buildSteps(quest, play);
  const audio = soundOn ? new Audio(`/audio/theme1/q${String(quest.no).padStart(2, '0')}.mp3`) : null;

  const apply = (r, msg) => { state = r.state; if (r.events.length) onEvents(r.events); message = msg ?? ''; draw(); };
  const submit = (input) => {
    const phase = steps[state.step].phase;
    const r = answer(state, quest, play, input);
    const msg = { correct: phase === 'think' ? (r.state.combo >= 2 ? `ヒット! ${r.state.combo}コンボ` : 'ヒット!') : '', wrong: phase === 'think' ? 'はずれ。やる気が1つ減った。' : 'ちがうみたい。もう一度。', repeat: 'それは、さっきためした答え。', empty: '答えを入れてね。', ignored: '' }[r.result];
    apply(r, msg);
  };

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
      p.append(document.createTextNode(text));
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
    top.append(button('back', '町へもどる', () => { audio?.pause(); onExit(state); }), el('span', 'quest-no', `クエスト${quest.no}`));
    page.append(top);

    const stage = el('section', 'stage');
    stage.append(el('p', 'stage-trouble', quest.enemy.trouble), el('h1', 'stage-enemy', quest.enemy.name));
    const hp = el('div', 'hp'); hp.setAttribute('aria-label', `敵の体力 のこり${quest.think.length - state.hits}`);
    quest.think.forEach((_, i) => hp.append(el('span', i < state.hits ? 'hp-slat hp-open' : 'hp-slat')));
    const me = el('div', 'me');
    const hearts = el('span', 'hearts'); hearts.setAttribute('aria-label', `やる気 ${state.hearts}`);
    for (let i = 0; i < HEARTS; i++) hearts.append(el('span', i < state.hearts ? 'heart' : 'heart heart-off'));
    me.append(el('span', 'me-label', 'やる気'), hearts);
    if (state.combo >= 2) me.append(el('span', 'combo', `${state.combo}コンボ`));
    stage.append(hp, me);
    page.append(stage);

    const step = steps[Math.min(state.step, steps.length - 1)];
    const nav = el('ol', 'phases'); const now = state.status === 'won' ? 4 : PHASES.findIndex(([k]) => k === step.phase);
    PHASES.forEach(([, label], i) => { const li = el('li', i === now ? 'phase phase-now' : i < now ? 'phase phase-done' : 'phase', label); if (i === now) li.setAttribute('aria-current', 'step'); nav.append(li); });
    page.append(nav);

    const panel = el('section', 'panel');
    if (state.status === 'won') {
      panel.append(el('h2', 'panel-title', 'クエストクリア'), el('p', 'serif', quest.win), el('p', 'reward', quest.reward));
      const pass = el('p', 'password'); pass.append(el('span', 'password-label', '合言葉'), el('strong', null, quest.english)); panel.append(pass);
      panel.append(button('go', '町へもどる', () => onExit(state)));
    } else if (state.status === 'lost') {
      panel.append(el('h2', 'panel-title', 'やる気が切れた'), el('p', 'serif', quest.lose), el('p', 'calm', '何もなくなっていないよ。同じ問題から、ヒントつきでもう一度。'));
      panel.append(button('go', 'ヒントつきで、もう一度', () => apply(retry(state))));
    } else if (step.phase === 'listen') {
      panel.append(el('h2', 'panel-title', '指令を聞いて、弱点を見つけよう'));
      if (audio) panel.append(button('listen', '指令を聞く', () => { audio.currentTime = 0; audio.play().catch(() => {}); }));
      panel.append(el('p', 'subtitle', quest.listen.script), el('p', 'question', step.q), inputFor(step));
    } else if (step.phase === 'read') {
      panel.append(el('h2', 'panel-title', '資料を読んで、わざを決めよう'), el('p', 'material', quest.read));
      if (quest.safety) panel.append(el('p', 'safety', quest.safety));
      panel.append(button('go', '読んだ。バトル開始', () => submit('next')));
    } else {
      const title = step.phase === 'think' ? `こうげき ${step.i + 1}／${quest.think.length}${step.power ? `　${step.power}のシャッター` : ''}` : 'とどめ。理由を伝えよう';
      panel.append(el('h2', 'panel-title', title));
      const more = el('details', 'again'); more.append(el('summary', null, '資料をもう一度見る'), el('p', 'material', quest.read)); panel.append(more);
      panel.append(step.phase === 'tell' ? tellLine(step) : el('p', 'question', step.q), inputFor(step));
      if (step.phase === 'think') {
        const shown = hintsFor(state, quest, play); const max = quest.hintStyle === 'helpers' ? 1 : MAX_HINTS;
        if (shown.length) { const ul = el('ul', 'hints'); shown.forEach((h) => ul.append(el('li', null, h))); panel.append(ul); }
        if (state.hintsShown < max) panel.append(button('hint', quest.hintStyle === 'helpers' ? '助っ人をよぶ' : `ヒントをもらう（あと${max - state.hintsShown}回）`, () => apply(useHint(state, quest))));
      }
    }
    if (message) { const m = el('p', 'message', message); m.setAttribute('role', 'status'); panel.append(m); }
    page.append(panel);
    root.append(page);
    root.querySelector('.num-input')?.focus({ preventScroll: true });
  }
  draw();
}
