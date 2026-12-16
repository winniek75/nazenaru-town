import '@fontsource/dela-gothic-one/japanese-400.css';
import '@fontsource/zen-kaku-gothic-new/japanese-500.css';
import '@fontsource/zen-kaku-gothic-new/japanese-700.css';
import './style.css';
import quests from '../content/theme1/quests.json';
import play from '../content/theme1/play.json';
import glossary from '../content/theme1/glossary.json';
import { renderTown } from './ui/town.js';
import { renderQuest } from './ui/quest.js';
import { startQuest, resume, clearedIds } from './engine/quest.js';
import { createProgress, safeStorage, setting, keep } from './progress.js';
import { newTerms, termsIn } from './engine/glossary.js';
import { wallet, powers } from './engine/rewards.js';
import { variant, numFor } from './engine/vary.js';

const IN_3D = quests.map((q) => q.id); // 3Dで遊べるクエスト
const root = document.getElementById('root');
const storage = safeStorage(), progress = createProgress(storage);
let soundOn = setting(storage, 'nazenaru.sound', 'off'), solid = setting(storage, 'nazenaru.3d', 'off');
const canDraw = (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })();

function town(justCleared) {
  const log = progress.log();
  renderTown(root, {
    quests, cleared: clearedIds(log), coins: wallet(log), powers: powers(log), persistent: progress.persistent, soundOn, justCleared,
    solid: canDraw && progress.persistent ? solid : null,
    onPlay: (q) => { if (IN_3D.includes(q.id) && solid && canDraw && progress.persistent) location.href = `./play.html#${q.id}`; else quest(q); },
    onSound(on) { soundOn = on; keep(storage, 'nazenaru.sound', on ? 'on' : 'off'); town(); },
    onSolid(on) { solid = on; keep(storage, 'nazenaru.3d', on ? 'on' : 'off'); town(); },
  });
  if (!justCleared) window.scrollTo(0, 0);
}

function quest(base) {
  // 一度クリアしたクエストは、問題を入れ替えて出す
  const num = numFor(base.id, progress.log()), v = variant(base, play[base.id], num), q = v.quest;
  let state = resume(q, progress.log());
  if (!state) { const s = startQuest(q); if (num) s.state.num = num; state = s.state; progress.save(s.events); }
  renderQuest(root, {
    quest: q, play: v.play, state, soundOn, voice: v.voice, glossary, freshTerms: newTerms(quests, play, glossary, q), allTerms: termsIn(q, v.play, glossary),
    onEvents: (events) => progress.save(events, q), onExit: (st) => town(st.status === 'won' ? q.id : undefined),
  });
  window.scrollTo(0, 0);
}

// 3Dのクエストからもどったとき
let cleared; try { cleared = sessionStorage.getItem('nazenaru.cleared'); sessionStorage.removeItem('nazenaru.cleared'); } catch { /* 使えない端末 */ }
const flat = quests.find((q) => q.id === new URLSearchParams(location.search).get('flat'));
if (flat) { history.replaceState(null, '', location.pathname); quest(flat); } else town(cleared || undefined);
// 戻るボタンでもどってきたときも、最新の記録で描き直す
window.addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });
