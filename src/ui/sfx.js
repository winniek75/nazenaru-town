// 効果音。音のファイルは使わず、その場で音を作る。音声なしの設定のときは鳴らさない。
let ctx = null;
function tone(freq, start, len, type = 'square', gain = 0.09) {
  const o = ctx.createOscillator(); const g = ctx.createGain();
  o.type = type; o.frequency.value = freq; o.connect(g); g.connect(ctx.destination);
  const t = ctx.currentTime + start;
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.start(t); o.stop(t + len + 0.02);
}
export function createSfx(on) {
  const play = (notes) => {
    if (!on) return;
    try { ctx ??= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); notes.forEach((n) => tone(...n)); } catch { /* 音が出せない端末 */ }
  };
  return {
    hit: () => play([[660, 0, 0.09], [990, 0.08, 0.16]]),
    miss: () => play([[196, 0, 0.18, 'sawtooth', 0.07], [147, 0.12, 0.24, 'sawtooth', 0.07]]),
    coin: () => play([[1319, 0, 0.06, 'square', 0.06], [1760, 0.05, 0.12, 'square', 0.06]]),
    shutter: () => play([0, 1, 2, 3, 4, 5].map((i) => [110 + i * 18, i * 0.07, 0.07, 'sawtooth', 0.06])),
    clear: () => play([[523, 0, 0.14], [659, 0.13, 0.14], [784, 0.26, 0.14], [1047, 0.39, 0.4]]),
  };
}
