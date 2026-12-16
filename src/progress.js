// 遊んだ記録の保存と、ごほうびの計算。町の画面と、3Dのクエスト画面の両方で使う。
import { createStore } from './store.js';
import { clearedIds } from './engine/quest.js';
import { rewardFor, wallet } from './engine/rewards.js';

const CHILD = 'local'; // 子どもごとのプロフィールは、あとで足す
export function createProgress(storage) {
  const store = createStore(storage);
  const put = (e) => store.appendEvent({ ...e, childId: CHILD, at: Date.now() });
  const log = () => store.listEvents(CHILD);
  return {
    get persistent() { return store.persistent; }, log, put,
    // 出来事を保存する。クリアのときは、ごほうびを計算して記録し、画面に返す。
    save(events, q) {
      const firstTime = q ? !clearedIds(log()).includes(q.id) : false;
      events.forEach(put);
      const clear = events.find((e) => e.type === 'quest_clear');
      if (!clear || !q) return null;
      const reward = rewardFor(q, clear.data, firstTime);
      put({ type: 'reward', questId: q.id, data: reward });
      return { ...reward, firstTime, wallet: wallet(log()) };
    },
  };
}
export function safeStorage() { try { const s = window.localStorage; s.getItem('x'); return s; } catch { return { getItem() { throw new Error('no storage'); }, setItem() {} }; } }
export const setting = (s, k, off) => { try { return s.getItem(k) !== off; } catch { return true; } };
export const keep = (s, k, v) => { try { s.setItem(k, v); } catch { /* 保存できない端末 */ } };
