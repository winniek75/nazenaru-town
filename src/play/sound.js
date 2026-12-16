// 効果音と曲。音のファイルは使わず、その場で作る。
let c, out, music, filt, timer, beat = 0, next = 0, on = true;
export const setSound = (v) => { on = v; if (out) out.gain.value = v ? .9 : 0; };
const tone = (f, t, len, type, g, to = out, slide) => { const o = c.createOscillator(), a = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + len); a.gain.setValueAtTime(0.0001, t); a.gain.linearRampToValueAtTime(g, t + .006); a.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(a).connect(to); o.start(t); o.stop(t + len + .02); };
let nb; const noise = (t, len, f, g, to = out, type = 'bandpass', f2 = f) => { nb ??= (() => { const b = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; })(); const s = c.createBufferSource(), q = c.createBiquadFilter(), a = c.createGain(); s.buffer = nb; s.loop = true; q.type = type; q.frequency.setValueAtTime(f, t); q.frequency.exponentialRampToValueAtTime(f2, t + len); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(q).connect(a).connect(to); s.start(t); s.stop(t + len); };
const hz = (n) => 440 * 2 ** ((n - 69) / 12);
// 4小節の曲。C - Am - F - G
const ROOT = [48, 45, 41, 43], CH = [[60, 64, 67], [57, 60, 64], [57, 60, 65], [59, 62, 67]], MEL = [[76, 0, 79, 76, 0, 72, 74, 0], [76, 0, 72, 69, 0, 72, 76, 0], [77, 0, 76, 74, 0, 72, 69, 0], [71, 0, 74, 79, 0, 77, 74, 0]];
function bar() {
  while (next < c.currentTime + .2) {
    const s = beat % 8, b = Math.floor(beat / 8) % 4, t = next, L = 60 / 138 / 2;
    if (s % 2 === 0) tone(hz(ROOT[b] + (s === 4 ? 7 : 0)), t, L * 1.6, 'triangle', .2, music); else CH[b].forEach((n) => tone(hz(n), t, L * .7, 'square', .018, music));
    if (MEL[b][s] && Math.floor(beat / 32) % 4 !== 3) { tone(hz(MEL[b][s]), t, L * 1.5, 'sine', .085, music); tone(hz(MEL[b][s] + 12), t, L * .5, 'sine', .03, music); }
    if (s === 0 || s === 4) tone(140, t, .12, 'sine', .28, music, 45); if (s === 2 || s === 6) noise(t, .09, 1900, .09, music); noise(t, .03, 8000, .025, music, 'highpass');
    next += L; beat++;
  }
}
export function startMusic() {
  try { if (!c) { c = new (window.AudioContext || window.webkitAudioContext)(); out = c.createGain(); out.gain.value = on ? .9 : 0; out.connect(c.destination); filt = c.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 9000; music = c.createGain(); music.gain.value = .42; music.connect(filt).connect(out); } c.resume(); next = Math.max(next, c.currentTime + .05); clearInterval(timer); timer = setInterval(() => { if (c.state === 'running') { if (next < c.currentTime - .3) next = c.currentTime + .05; bar(); } }, 50); } catch { c = null; }
}
document.addEventListener('visibilitychange', () => { if (c) document.hidden ? c.suspend() : c.resume(); });
export const think = (v) => { if (c) { filt.frequency.setTargetAtTime(v ? 420 : 9000, c.currentTime, .12); } };
const S = {
  key: (t) => tone(900, t, .05, 'square', .04), wrong: (t) => { tone(196, t, .2, 'sawtooth', .09); tone(147, t + .14, .28, 'sawtooth', .09); }, right: (t) => [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * .07, .18, 'square', .07)),
  pick: (t) => { tone(660, t, .08, 'square', .08); tone(990, t + .07, .16, 'square', .08); }, toss: (t) => noise(t, .25, 500, .35, out, 'bandpass', 2600), bonk: (t) => { tone(190, t, .16, 'square', .14, out, 70); noise(t, .08, 900, .2); },
  smash: (t) => { tone(150, t, .35, 'sine', .6, out, 38); noise(t, .5, 3800, .55, out, 'bandpass', 500); [0, .06, .13, .21].forEach((d, i) => tone(1500 - i * 230, t + d, .12, 'triangle', .13)); }, miss: (t) => tone(420, t, .3, 'triangle', .13, out, 170), roll: (t) => noise(t, .5, 260, .3, out, 'lowpass', 120),
  coin: (t) => { tone(1319, t, .06, 'square', .05); tone(1760, t + .05, .12, 'square', .05); },
  win: (t) => [523, 523, 523, 698, 880, 1047, 880, 1047].forEach((f, i) => tone(f, t + [0, .12, .24, .36, .5, .64, .84, .96][i], i > 6 ? .7 : .2, 'square', .08)), lose: (t) => [392, 370, 349, 330].forEach((f, i) => tone(f, t + i * .2, .28, 'triangle', .14)),
};
export const sfx = (n) => { if (c && on) try { S[n](c.currentTime); } catch { /* 音なしで続ける */ } };
