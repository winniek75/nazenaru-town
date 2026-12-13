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
import { createStore } from './store.js';
import { newTerms, termsIn } from './engine/glossary.js';

const root = document.getElementById('root');
const CHILD = 'local'; // 子どもごとのプロフィールは、あとで足す
let storage; try { storage = window.localStorage; } catch { storage = { getItem() { throw new Error('no storage'); }, setItem() {} }; }
const store = createStore(storage);
let soundOn = true; try { soundOn = storage.getItem('nazenaru.sound') !== 'off'; } catch { /* 保存できない端末 */ }

const save = (events) => events.forEach((e) => store.appendEvent({ ...e, childId: CHILD, at: Date.now() }));

function town() {
  renderTown(root, {
    quests, cleared: clearedIds(store.listEvents(CHILD)), persistent: store.persistent, soundOn,
    onPlay: quest,
    onSound(on) { soundOn = on; try { storage.setItem('nazenaru.sound', on ? 'on' : 'off'); } catch { /* 保存できない端末 */ } town(); },
  });
  window.scrollTo(0, 0);
}

function quest(q) {
  let state = resume(q, store.listEvents(CHILD));
  if (!state) { const s = startQuest(q); state = s.state; save(s.events); }
  renderQuest(root, { quest: q, play: play[q.id], state, soundOn, glossary, freshTerms: newTerms(quests, play, glossary, q), allTerms: termsIn(q, play, glossary), onEvents: save, onExit: town });
  window.scrollTo(0, 0);
}

town();
