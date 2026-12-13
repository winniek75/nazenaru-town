// 記録の保存と読み出し。いまは端末の中に保存する。保存できない端末では、開いている間だけ覚えておく。
const KEY = 'nazenaru.events.v1';

export function createStore(storage) {
  let memory = [];
  let persistent = true;
  try {
    const raw = storage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    memory = Array.isArray(parsed) ? parsed : [];
    storage.setItem(KEY, JSON.stringify(memory));
  } catch { persistent = false; }
  return {
    get persistent() { return persistent; },
    appendEvent(event) {
      memory.push(event);
      if (persistent) { try { storage.setItem(KEY, JSON.stringify(memory)); } catch { persistent = false; } }
    },
    listEvents(childId, { from = -Infinity, to = Infinity } = {}) {
      return memory.filter((e) => e.childId === childId && e.at >= from && e.at <= to);
    },
  };
}
