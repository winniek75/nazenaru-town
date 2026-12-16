import '@fontsource/dela-gothic-one/japanese-400.css';
import '@fontsource/zen-kaku-gothic-new/japanese-500.css';
import '@fontsource/zen-kaku-gothic-new/japanese-700.css';
import './style.css';
import quests from '../content/theme1/quests.json';
import play from '../content/theme1/play.json';
import glossary from '../content/theme1/glossary.json';
import { renderTown } from './ui/town.js';
import learnData from '../content/theme1/learn.json';
import { renderQuest } from './ui/quest.js';
import { renderLearn } from './ui/learn.js';
import { needsLearn } from './engine/learn.js';
import { startQuest, resume, clearedIds } from './engine/quest.js';
import { createStore } from './store.js';
import { newTerms, termsIn } from './engine/glossary.js';
import { rewardFor, wallet, powers } from './engine/rewards.js';

const root = document.getElementById('root');
const CHILD = 'local'; // 子どもごとのプロフィールは、あとで足す
let storage; try { storage = window.localStorage; } catch { storage = { getItem() { throw new Error('no storage'); }, setItem() {} }; }
const store = createStore(storage);
let soundOn = true; try { soundOn = storage.getItem('nazenaru.sound') !== 'off'; } catch { /* 保存できない端末 */ }

const put = (e) => store.appendEvent({ ...e, childId: CHILD, at: Date.now() });
// 出来事を保存する。クリアのときは、ごほうびを計算して記録し、画面に返す。
function save(events, q) {
  const firstTime = q ? !clearedIds(store.listEvents(CHILD)).includes(q.id) : false;
  events.forEach(put);
  const clear = events.find((e) => e.type === 'quest_clear');
  if (!clear || !q) return null;
  const reward = rewardFor(q, clear.data, firstTime);
  put({ type: 'reward', questId: q.id, data: reward });
  return { ...reward, firstTime, wallet: wallet(store.listEvents(CHILD)) };
}

function town(justCleared) {
  const log = store.listEvents(CHILD);
  renderTown(root, {
    quests, cleared: clearedIds(log), coins: wallet(log), powers: powers(log), persistent: store.persistent, soundOn, justCleared,
    onPlay: quest,
    onSound(on) { soundOn = on; try { storage.setItem('nazenaru.sound', on ? 'on' : 'off'); } catch { /* 保存できない端末 */ } town(); },
  });
  if (!justCleared) window.scrollTo(0, 0);
}

function quest(q, skipLearn = false) {
  if (!skipLearn && needsLearn(store.listEvents(CHILD), q.id, learnData)) {
    // 初めてのクエスト1だけ、「%」のならう画面とれんしゅう戦を先に出す
    renderLearn(root, {
      data: learnData[q.id], soundOn,
      onDone(how) { put({ type: how === 'skip' ? 'learn_skip' : 'learn_done', questId: q.id, data: {} }); quest(q, true); },
      onExit() { town(); },
    });
    window.scrollTo(0, 0);
    return;
  }
  let state = resume(q, store.listEvents(CHILD));
  if (!state) { const s = startQuest(q); state = s.state; save(s.events); }
  renderQuest(root, {
    quest: q, play: play[q.id], state, soundOn, glossary, freshTerms: newTerms(quests, play, glossary, q), allTerms: termsIn(q, play, glossary),
    onEvents: (events) => save(events, q), onExit: (st) => town(st.status === 'won' ? q.id : undefined),
  });
  window.scrollTo(0, 0);
}

town();
