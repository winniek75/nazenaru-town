// 戦いの舞台。店長と助っ人が左、敵が右。正解で一撃、まちがいで敵のこうげき、とどめでシャッターが開く。
// 進行の判定は engine/quest.js のまま。ここは、いまの状態を絵にして、出来事の合図で動かすだけ。
import { shutterTarget, enemyKindFor } from '../engine/stage.js';

const W = 960, H = 540;
const C = { night: '#1f1650', dusk: '#5b2a86', glow: '#ff7d5a', bulb: '#ffd84a', cream: '#fff1d6', road: '#241b3d', ink: '#1a1233', jp: '#ff4f79', math: '#2f9bff', sci: '#19c58a', money: '#ffd21f', steel: '#9aa3bd' };
const FONT = "'Zen Kaku Gothic New','Hiragino Maru Gothic ProN','Hiragino Kaku Gothic ProN','Yu Gothic','Meiryo','Noto Sans CJK JP',sans-serif";
export const POWER_COLORS = { jp: '#ff4f79', soc: '#ff9d2e', math: '#2f9bff', sci: '#19c58a', money: '#ffd21f', en: '#b46bff' };
export const HELPERS = [{ id: 'neko', name: 'メモねこ' }, { id: 'jii', name: 'そろばんじい' }, { id: 'robo', name: 'けいさんロボ' }];
const ATTACKS = { chibi: 'ちびちびタックル', baron: 'カピカピこうげき', jari: 'ジャリジャリなだれ', kara: 'からっぽビーム', blob: 'こまりごとアタック' };

export function createBattleStage({ enemy, quest, color = C.math, total, hearts, boss = false, kind, warm = false }) {
  const kindName = kind ?? enemyKindFor(quest);
  const canvas = document.createElement('canvas'); canvas.className = 'battle-canvas'; canvas.setAttribute('role', 'img');
  const ctx = canvas.getContext('2d');
  const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const info = { trouble: enemy.trouble, reward: quest?.reward ?? 'お店があく', col: color };
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const stars = Array.from({ length: 26 }, () => [rnd() * W, rnd() * 250, 0.6 + rnd() * 1.2, rnd() * 6]);
  let fx = [], later = [];
  let view = { hits: 0, hearts, combo: 0 };
  let shutter = 0, shutterTo = 0, finished = false, t = 0, shake = 0, hurt = 0;
  let hero = { anim: 'idle', t: 0 }, en = { anim: 'enter', t: 0 }, hop = { i: -1, t: 0 };
  const attackTime = 0.5, enemyAttackTime = 0.6, finishTime = 2.2;

  function text(s, x, y, size, c, align = 'center', weight = 900) { ctx.fillStyle = c; ctx.font = `${weight} ${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y); }
  function outText(s, x, y, size, c, align = 'center', edge = C.ink, lw = 6) { ctx.font = `900 ${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = edge; ctx.strokeText(s, x, y); ctx.fillStyle = c; ctx.fillText(s, x, y); }
  function fitText(s, x, y, maxW, size, c, align = 'center', edge = null) { ctx.font = `900 ${size}px ${FONT}`; const w = ctx.measureText(s).width; const z = w > maxW ? Math.floor(size * maxW / w) : size; if (edge) outText(s, x, y, z, c, align, edge, 5); else text(s, x, y, z, c, align); }

  // ---- 絵。どの人物も、太い生成りのふちと、こい線で描く ----------------------------------
  let PASS = 1;
  const look = { tint: '#9aa3bd', boss: false };
  function sh(fill, build, lw = 4) {
    ctx.beginPath(); build(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if (PASS === 0) { ctx.lineWidth = lw + 12; ctx.strokeStyle = C.cream; ctx.stroke(); }
    else { if (fill) { ctx.fillStyle = fill; ctx.fill(); } ctx.lineWidth = lw; ctx.strokeStyle = C.ink; ctx.stroke(); }
  }
  const detail = fn => { if (PASS === 1) fn(); };
  function fig(fn, x, y, s = 1, rot = 0, alpha = 1, arg) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s); ctx.globalAlpha = alpha; PASS = 0; fn(arg); PASS = 1; fn(arg); ctx.restore(); }
  const ell = (x, y, rx, ry) => ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  const poly = pts => { pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); };
  function rr(x, y, w, h, r) { ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function line(pts, color, lw) { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); }
  function dot(x, y, r, c) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = c; ctx.fill(); }
  function eyes(x1, x2, y, ko) { if (ko) { [x1, x2].forEach(x => { line([[x - 7, y - 7], [x + 7, y + 7]], C.ink, 4); line([[x + 7, y - 7], [x - 7, y + 7]], C.ink, 4); }); } else { dot(x1, y, 7, C.ink); dot(x2, y, 7, C.ink); dot(x1 + 2, y - 2, 2.5, '#fff'); dot(x2 + 2, y - 2, 2.5, '#fff'); } }

  const FIG = {
    // カピカピパン男爵：かわいたメロンパン。シルクハット、片めがね、マント、つえ
    baron(ko) {
      sh('#3a1c6e', () => poly([[-66, -126], [66, -126], [104, -6], [-104, -6]]));
      detail(() => { ctx.beginPath(); poly([[-66, -126], [-40, -126], [-74, -8], [-102, -8]]); ctx.fillStyle = C.jp; ctx.fill(); });
      sh(C.ink, () => { rr(-36, -26, 14, 24, 4); rr(22, -26, 14, 24, 4); });
      sh('#2a1a4a', () => { rr(-48, -10, 32, 12, 6); rr(16, -10, 32, 12, 6); });
      sh('#e9a74f', () => ell(0, -80, 84, 64));
      detail(() => {
        ctx.save(); ctx.beginPath(); ell(0, -80, 82, 62); ctx.clip();
        for (let i = -4; i <= 4; i++) { line([[i * 30 - 60, -150], [i * 30 + 60, -10]], '#b8742a', 3); line([[i * 30 + 60, -150], [i * 30 - 60, -10]], '#b8742a', 3); }
        ctx.fillStyle = 'rgba(255,241,214,.35)'; ctx.beginPath(); ell(-30, -112, 40, 18); ctx.fill();
        line([[40, -140], [50, -118], [38, -104], [52, -88]], '#7a4a16', 3); line([[-60, -66], [-46, -52], [-56, -38]], '#7a4a16', 3);
        ctx.restore();
        eyes(-26, 28, -90, ko);
        ctx.beginPath(); ctx.arc(28, -90, 17, 0, Math.PI * 2); ctx.strokeStyle = C.bulb; ctx.lineWidth = 4; ctx.stroke(); line([[40, -78], [52, -40]], C.bulb, 2.5);
        line([[-40, -108], [-14, -102]], C.ink, 5); line([[42, -112], [16, -106]], C.ink, 5);
        ctx.fillStyle = C.ink; ctx.beginPath(); ctx.moveTo(0, -66); ctx.quadraticCurveTo(-22, -50, -46, -68); ctx.quadraticCurveTo(-26, -70, 0, -66); ctx.quadraticCurveTo(22, -50, 46, -68); ctx.quadraticCurveTo(26, -70, 0, -66); ctx.fill();
        line(ko ? [[-10, -46], [0, -50], [10, -46]] : [[-10, -50], [0, -46], [10, -50]], C.ink, 3.5);
      });
      sh('#2a1a4a', () => rr(-62, -156, 124, 16, 8));
      sh('#2a1a4a', () => rr(-40, -222, 80, 70, 6));
      detail(() => { ctx.fillStyle = C.jp; ctx.fillRect(-38, -172, 76, 12); });
      sh(C.bulb, () => rr(-112, -122, 9, 118, 4));
      sh('#e9a74f', () => ell(-100, -76, 15, 12));
    },
    // ちびパン：男爵の手下。まるい小さなパン、紙のぼうし
    chibi(ko) {
      sh('#2a1a4a', () => { rr(-30, -14, 22, 16, 6); rr(8, -14, 22, 16, 6); });
      sh('#f0b968', () => ell(0, -56, 58, 46));
      detail(() => {
        ctx.save(); ctx.beginPath(); ell(0, -56, 56, 44); ctx.clip();
        line([[-34, -100], [-14, -44]], '#c98a3c', 3); line([[14, -102], [34, -48]], '#c98a3c', 3); line([[-56, -52], [56, -52]], '#c98a3c', 2.5);
        ctx.fillStyle = 'rgba(255,241,214,.45)'; ctx.beginPath(); ell(-24, -80, 20, 9); ctx.fill();
        ctx.restore();
        eyes(-20, 20, -62, ko);
        line([[-34, -80], [-10, -72]], C.ink, 4); line([[34, -80], [10, -72]], C.ink, 4);
        line(ko ? [[-9, -38], [0, -43], [9, -38]] : [[-9, -42], [0, -37], [9, -42]], C.ink, 3.5);
      });
      sh(C.cream, () => { poly([[-22, -96], [22, -96], [18, -122], [-18, -122]]); });
      detail(() => { line([[-16, -108], [16, -108]], C.jp, 4); });
    },
    // 絵のないクエスト用の、こまりごとモンスター。弱点のパワーの色。ボス戦は王冠つき
    blob(ko) {
      const c = look.tint;
      sh(C.ink, () => { rr(-40, -16, 28, 18, 6); rr(12, -16, 28, 18, 6); });
      sh(c, () => ell(0, -86, 84, 76));
      sh(c, () => poly([[-66, -138], [-54, -188], [-28, -146]]));
      sh(c, () => poly([[66, -138], [54, -188], [28, -146]]));
      sh(c, () => ell(-90, -74, 17, 13));
      sh(c, () => ell(90, -74, 17, 13));
      detail(() => {
        ctx.fillStyle = 'rgba(255,255,255,.38)'; ctx.beginPath(); ell(-30, -128, 30, 11); ctx.fill();
        eyes(-28, 28, -98, ko);
        line([[-50, -126], [-14, -112]], C.ink, 6); line([[50, -126], [14, -112]], C.ink, 6);
        line(ko ? [[-18, -58], [0, -66], [18, -58]] : [[-28, -64], [-14, -52], [0, -64], [14, -52], [28, -64]], C.ink, 4);
      });
      if (look.boss) { sh(C.bulb, () => poly([[-44, -156], [-36, -204], [-16, -176], [0, -214], [16, -176], [36, -204], [44, -156]])); }
    },
    // さとう山ジャリ男：コップにすわりこんだ、とがった砂糖の山
    jari(ko) {
      sh('#f4fbff', () => poly([[-66, -8], [-60, -98], [-40, -74], [-18, -196], [10, -118], [38, -164], [58, -92], [72, -60], [66, -8]]));
      detail(() => {
        line([[-18, -196], [-22, -60]], '#b9d8f2', 3); line([[38, -164], [30, -70]], '#b9d8f2', 3); line([[-40, -74], [-22, -60], [10, -118], [30, -70], [58, -92]], '#b9d8f2', 3);
        eyes(-20, 22, -92, ko); line([[-36, -112], [-8, -100]], C.ink, 6); line([[38, -112], [10, -100]], C.ink, 6);
        line([[-18, -66], [-8, -74], [2, -66], [12, -74], [22, -66]], C.ink, 4);
      });
      sh('rgba(170,215,255,.38)', () => poly([[-88, -112], [88, -112], [66, 0], [-66, 0]]));
      detail(() => { line([[-70, -96], [-58, -22]], 'rgba(255,255,255,.8)', 5); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(-84, -112, 168, 7); });
      sh('#f4fbff', () => { poly([[-122, 0], [-122, -26], [-96, -26], [-96, 0]]); poly([[100, 0], [96, -20], [116, -30], [126, -8], [118, 0]]); });
      sh('#f4fbff', () => poly([[92, -70], [122, -94], [134, -70], [110, -54]]));
      sh('#f4fbff', () => poly([[-92, -70], [-124, -100], [-138, -72], [-110, -54]]));
    },
    // スッカラカン太郎：とびらが開いた、からっぽの金庫
    kara(ko) {
      sh('#6c7594', () => { rr(-52, -20, 24, 20, 5); rr(28, -20, 24, 20, 5); });
      sh(C.steel, () => rr(-74, -168, 148, 152, 12));
      sh(C.ink, () => rr(-56, -150, 112, 116, 6));
      detail(() => {
        line([[56, -150], [20, -116]], '#8f88ad', 2); line([[56, -124], [30, -150]], '#8f88ad', 2); line([[56, -100], [6, -150]], '#8f88ad', 2); line([[46, -150], [56, -140]], '#8f88ad', 2);
        if (ko) eyes(-22, 20, -96, true);
        else { ctx.fillStyle = C.cream; ctx.beginPath(); ctx.arc(-22, -92, 13, Math.PI, 0); ctx.fill(); ctx.beginPath(); ctx.arc(20, -92, 13, Math.PI, 0); ctx.fill(); dot(-20, -97, 4.5, C.ink); dot(22, -97, 4.5, C.ink); }
        line([[-18, -64], [0, -58], [18, -64]], C.cream, 4);
        ctx.setLineDash([5, 6]); ctx.beginPath(); ctx.arc(-36, -52, 9, 0, Math.PI * 2); ctx.strokeStyle = '#8f88ad'; ctx.lineWidth = 2.5; ctx.stroke(); ctx.setLineDash([]);
        [[-66, -160], [66, -160], [-66, -24], [66, -24]].forEach(p => dot(p[0], p[1], 4, '#5a6382'));
      });
      sh('#b7bfd8', () => poly([[-74, -168], [-140, -188], [-140, 2], [-74, -16]]));
      detail(() => { ctx.beginPath(); ctx.arc(-108, -96, 20, 0, Math.PI * 2); ctx.fillStyle = '#6c7594'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = C.ink; ctx.stroke(); line([[-108, -116], [-108, -76]], C.ink, 4); line([[-128, -96], [-88, -96]], C.ink, 4); dot(-108, -96, 5, C.bulb); });
      sh(C.steel, () => rr(70, -110, 26, 14, 6));
      sh(C.steel, () => rr(-98, -44, 24, 12, 6));
    },
    // 店長：バンダナとエプロンの子。大きなえんぴつがぶき
    hero() {
      sh(C.bulb, () => poly([[28, -74], [128, -146], [142, -128], [42, -56]]));
      sh('#ffcfa8', () => poly([[128, -146], [162, -158], [142, -128]]));
      detail(() => { ctx.fillStyle = C.ink; ctx.beginPath(); poly([[150, -154], [162, -158], [154, -147]]); ctx.fill(); line([[40, -82], [54, -64]], C.jp, 9); });
      sh('#34406e', () => { rr(-24, -40, 18, 40, 6); rr(6, -40, 18, 40, 6); });
      sh('#ffffff', () => rr(-32, -104, 64, 72, 14));
      sh(C.math, () => poly([[-22, -96], [22, -96], [28, -38], [-28, -38]]));
      detail(() => { ctx.fillStyle = C.cream; ctx.fillRect(-12, -72, 24, 16); ctx.strokeStyle = C.ink; ctx.lineWidth = 2.5; ctx.strokeRect(-12, -72, 24, 16); });
      sh('#ffcfa8', () => ell(40, -70, 12, 11));
      sh('#ffcfa8', () => ell(0, -134, 34, 32));
      sh(C.jp, () => { ctx.moveTo(-36, -140); ctx.quadraticCurveTo(0, -186, 36, -140); ctx.quadraticCurveTo(0, -154, -36, -140); ctx.closePath(); });
      sh(C.jp, () => poly([[-34, -146], [-62, -166], [-56, -138]]));
      detail(() => { dot(10, -130, 5, C.ink); dot(26, -130, 5, C.ink); line([[10, -116], [20, -112], [28, -117]], C.ink, 3.5); line([[2, -142], [16, -146]], C.ink, 3.5); });
    },
    // メモねこ：とがった耳、メモ帳、くるんとしたしっぽ
    neko() {
      sh('#ffb25e', () => { ctx.moveTo(34, -18); ctx.quadraticCurveTo(84, -20, 76, -64); ctx.quadraticCurveTo(70, -84, 56, -72); ctx.quadraticCurveTo(66, -38, 34, -34); ctx.closePath(); });
      sh('#ffb25e', () => rr(-36, -74, 72, 74, 26));
      sh('#ffb25e', () => poly([[-44, -108], [-40, -156], [-10, -128]]));
      sh('#ffb25e', () => poly([[44, -108], [40, -156], [10, -128]]));
      sh('#ffb25e', () => ell(0, -100, 46, 36));
      detail(() => { eyes(-16, 16, -102, false); line([[-6, -88], [0, -84], [6, -88]], C.ink, 3); line([[-50, -96], [-30, -94]], C.ink, 2); line([[50, -96], [30, -94]], C.ink, 2); });
      sh('#ffffff', () => rr(-26, -58, 44, 50, 5));
      detail(() => { [-44, -34, -24].forEach(y => line([[-18, y], [10, y]], C.math, 3)); });
    },
    // そろばんじい：横長のそろばんの体、長いひげ、つえ
    jii() {
      sh('#8a5a2b', () => rr(-70, -76, 140, 64, 8));
      detail(() => { [-58, -42].forEach((y, r) => { line([[-60, y + 14], [60, y + 14]], '#5a3a18', 3); for (let i = 0; i < 6; i++) dot(-48 + i * 19 + (r ? 4 : 0), y + 14, 8, i % 2 ? C.bulb : C.jp); }); });
      sh('#34406e', () => { rr(-44, -14, 20, 14, 5); rr(24, -14, 20, 14, 5); });
      sh('#ffcfa8', () => ell(0, -108, 28, 26));
      sh('#ffffff', () => poly([[-24, -100], [24, -100], [10, -40], [0, -30], [-10, -40]]));
      detail(() => { line([[-18, -116], [-6, -112]], '#fff', 6); line([[18, -116], [6, -112]], '#fff', 6); dot(-10, -108, 3.5, C.ink); dot(10, -108, 3.5, C.ink); });
      sh('#8a5a2b', () => { ctx.moveTo(84, 0); ctx.lineTo(84, -120); ctx.quadraticCurveTo(84, -142, 104, -138); ctx.lineTo(104, -130); ctx.quadraticCurveTo(92, -132, 92, -120); ctx.lineTo(92, 0); ctx.closePath(); });
    },
    // けいさんロボ：四角い頭、アンテナ、車輪
    robo() {
      sh('#5a6382', () => ell(0, -12, 30, 12));
      sh('#c9d2ec', () => rr(-40, -86, 80, 70, 10));
      detail(() => { ctx.fillStyle = C.ink; ctx.fillRect(-28, -74, 56, 26); line([[-16, -61], [-6, -61]], C.sci, 3); line([[-11, -66], [-11, -56]], C.sci, 3); line([[4, -64], [16, -64]], C.sci, 3); line([[4, -58], [16, -58]], C.sci, 3); [[-20, -34], [0, -34], [20, -34]].forEach((p, i) => dot(p[0], p[1], 6, [C.jp, C.bulb, C.math][i])); });
      sh('#c9d2ec', () => rr(-34, -150, 68, 56, 8));
      detail(() => { ctx.fillStyle = C.ink; ctx.fillRect(-24, -138, 48, 22); dot(-11, -127, 5, C.sci); dot(11, -127, 5, C.sci); line([[-10, -104], [10, -104]], C.ink, 3); });
      sh(C.jp, () => { ctx.moveTo(-3, -150); ctx.lineTo(-3, -174); ctx.arc(0, -180, 9, Math.PI * 0.6, Math.PI * 2.4); ctx.lineTo(3, -150); ctx.closePath(); });
      sh('#c9d2ec', () => { rr(-62, -78, 22, 12, 6); rr(40, -78, 22, 12, 6); });
    },
  };

  function heart(x, y, s, on) {
    ctx.beginPath(); ctx.moveTo(x, y + s * 0.9); ctx.bezierCurveTo(x - s * 1.5, y - s * 0.2, x - s * 0.6, y - s * 1.1, x, y - s * 0.35); ctx.bezierCurveTo(x + s * 0.6, y - s * 1.1, x + s * 1.5, y - s * 0.2, x, y + s * 0.9);
    ctx.fillStyle = on ? C.jp : 'rgba(255,241,214,.18)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = C.cream; ctx.stroke();
  }
  function bar(x, y, w, h, frac, ghost, color) {
    ctx.beginPath(); rr(x, y, w, h, h / 2); ctx.fillStyle = 'rgba(26,18,51,.85)'; ctx.fill();
    if (ghost > 0) { ctx.beginPath(); rr(x, y, Math.max(h, w * ghost), h, h / 2); ctx.fillStyle = '#fff'; ctx.fill(); }
    if (frac > 0) { ctx.beginPath(); rr(x, y, Math.max(h, w * frac), h, h / 2); ctx.fillStyle = color; ctx.fill(); }
    ctx.beginPath(); rr(x, y, w, h, h / 2); ctx.lineWidth = 3; ctx.strokeStyle = C.cream; ctx.stroke();
  }
  function backdrop(t, q, open) {
    const g = ctx.createLinearGradient(0, 0, 0, 470); g.addColorStop(0, C.night); g.addColorStop(0.5, C.dusk); g.addColorStop(0.92, C.glow); g.addColorStop(1, '#ffb36b');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, 470);
    stars.forEach(s => { ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 1.5 + s[3]); dot(s[0], s[1], s[2], '#fff'); }); ctx.globalAlpha = 1;
    // 遠くの商店街
    ctx.fillStyle = '#2b1c5c';
    [[0, 300, 120, 170], [110, 262, 90, 208], [190, 318, 130, 152], [310, 280, 100, 190], [400, 330, 110, 140], [850, 290, 110, 180]].forEach(b => ctx.fillRect(b[0], b[1], b[2], b[3]));
    ctx.fillStyle = 'rgba(255,216,74,.55)'; [[26, 330], [70, 330], [138, 296], [222, 350], [262, 350], [336, 312], [432, 360], [880, 322], [918, 322]].forEach(p => ctx.fillRect(p[0], p[1], 18, 22));
    // 勝負の店
    const col = q.col; const bx = 520, bw = 360, by = 150, bh = 320;
    ctx.fillStyle = '#3a2a72'; ctx.fillRect(bx, by, bw, bh); ctx.strokeStyle = C.ink; ctx.lineWidth = 5; ctx.strokeRect(bx, by, bw, bh);
    const ix = bx + 26, iy = by + 96, iw = bw - 52, ih = bh - 96;
    const lg = ctx.createLinearGradient(0, iy, 0, iy + ih); lg.addColorStop(0, '#ffe9a6'); lg.addColorStop(1, '#ffb36b'); ctx.fillStyle = lg; ctx.fillRect(ix, iy, iw, ih);
    ctx.fillStyle = '#b8742a'; [iy + 60, iy + 120].forEach(y => ctx.fillRect(ix + 14, y, iw - 28, 8));
    ctx.fillStyle = '#e9a74f'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ell(ix + 44 + i * 48, iy + 48, 18, 13); ctx.fill(); ctx.beginPath(); ell(ix + 44 + i * 48, iy + 108, 18, 13); ctx.fill(); }
    const sh2 = ih * (1 - open);
    if (sh2 > 2) { ctx.fillStyle = C.steel; ctx.fillRect(ix, iy, iw, sh2); ctx.strokeStyle = '#6c7594'; ctx.lineWidth = 3; for (let y = iy + 12; y < iy + sh2 - 2; y += 18) { ctx.beginPath(); ctx.moveTo(ix, y); ctx.lineTo(ix + iw, y); ctx.stroke(); } ctx.fillStyle = '#6c7594'; ctx.fillRect(ix, iy + sh2 - 8, iw, 8); }
    ctx.strokeStyle = C.ink; ctx.lineWidth = 5; ctx.strokeRect(ix, iy, iw, ih);
    for (let i = 0; i < 9; i++) { ctx.fillStyle = i % 2 ? C.cream : col; ctx.beginPath(); ctx.moveTo(bx - 10 + i * 42.2, by + 58); ctx.lineTo(bx - 10 + (i + 1) * 42.2, by + 58); ctx.lineTo(bx - 10 + (i + 1) * 42.2, by + 90); ctx.arc(bx - 10 + (i + 0.5) * 42.2, by + 90, 21.1, 0, Math.PI); ctx.closePath(); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = C.ink; ctx.stroke(); }
    ctx.fillStyle = C.cream; ctx.beginPath(); rr(bx + 30, by + 8, bw - 60, 44, 10); ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = C.ink; ctx.stroke();
    fitText(open >= 0.99 ? q.reward : `こまりごと：${q.trouble}`, bx + bw / 2, by + 31, bw - 76, 22, C.ink);
    // 道
    ctx.fillStyle = C.road; ctx.fillRect(0, 470, W, 70); ctx.fillStyle = C.cream; for (let x = 20; x < W; x += 90) ctx.fillRect(x, 508, 46, 5);
    // 電球のガーランド。光のにじみが、この町の印
    ctx.beginPath(); ctx.moveTo(-10, 96); for (let i = 0; i < 4; i++) ctx.quadraticCurveTo(i * 245 + 112, 150, (i + 1) * 245 - 10, 96); ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.stroke();
    for (let i = 0; i < 20; i++) {
      const u = (i + 0.5) / 20 * 4, k = u % 1, x = -10 + u * 245, y = 96 + 108 * k * (1 - k);
      const on = 0.55 + 0.45 * Math.sin(t * 3 + i * 1.7), c = [C.bulb, C.jp, C.math, C.sci][i % 4];
      const rg = ctx.createRadialGradient(x, y + 10, 0, x, y + 10, 26); rg.addColorStop(0, c); rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.5 * on; ctx.fillStyle = rg; ctx.fillRect(x - 26, y - 16, 52, 52); ctx.globalAlpha = 1; dot(x, y + 10, 6.5, c);
    }
  }
  function drawFx() {
    for (const f of fx) {
      const k = f.t / f.life;
      if (f.type === 'pop') { ctx.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1; const s = k < 0.12 ? 0.4 + k * 5 : 1; outText(f.text, f.x + f.vx * f.t, f.y + f.vy * f.t + 420 * f.t * f.t, f.size * s, f.color); ctx.globalAlpha = 1; }
      else if (f.type === 'spark') { ctx.globalAlpha = 1 - k; dot(f.x + f.vx * f.t, f.y + f.vy * f.t + 500 * f.t * f.t, f.r * (1 - k * 0.5), f.color); ctx.globalAlpha = 1; }
      else if (f.type === 'slash') { ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(-0.6); ctx.globalAlpha = 1 - k; const L = (f.big ? 240 : 170) * (0.4 + k); ctx.fillStyle = f.big ? C.bulb : '#fff'; ctx.beginPath(); ctx.moveTo(-L, 0); ctx.quadraticCurveTo(0, -34, L, 0); ctx.quadraticCurveTo(0, 12, -L, 0); ctx.fill(); if (f.big) { ctx.rotate(1.2); ctx.beginPath(); ctx.moveTo(-L, 0); ctx.quadraticCurveTo(0, -30, L, 0); ctx.quadraticCurveTo(0, 12, -L, 0); ctx.fill(); } ctx.restore(); ctx.globalAlpha = 1; }
      else if (f.type === 'shout') {
        const a = k < 0.1 ? k / 0.1 : k > 0.85 ? (1 - k) / 0.15 : 1; ctx.globalAlpha = a;
        ctx.save(); ctx.translate(W / 2, 236); ctx.rotate(-0.06); const s = k < 0.12 ? 2.2 - k * 10 : 1; ctx.scale(s, s);
        if (f.special) outText('ひっさつ!', 0, -66, 40, C.glow, 'center', C.ink, 8);
        outText(f.text, 0, 0, f.special ? 92 : 72, f.special ? C.bulb : C.cream, 'center', C.ink, 12);
        ctx.restore(); ctx.globalAlpha = 1;
      }
    }
  }

  // ---- 状態と合図 ----------------------------------------------------------------
  const pop = (s, x, y, size, c, big) => fx.push({ type: 'pop', text: s, x, y, vx: calm ? 0 : (rnd() - 0.5) * 120, vy: calm ? -40 : -260 - rnd() * 60, size, color: c, t: 0, life: big ? 1.3 : 1.0 });
  const burst = (x, y, n, c) => { if (calm) n = Math.min(n, 6); for (let i = 0; i < n; i++) { const a = rnd() * Math.PI * 2, v = 120 + rnd() * 260; fx.push({ type: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, color: c, t: 0, life: 0.5 + rnd() * 0.4, r: 3 + rnd() * 5 }); } };
  const after = (s, fn) => later.push({ t: s, fn });
  const label = () => `${enemy.name}。こまりごとは${enemy.trouble}。シャッター ${Math.min(view.hits, total)}／${total}。やる気 ${view.hearts}`;

  function set(v) { view = { ...view, ...v }; shutterTo = finished ? 1 : shutterTarget(view.hits, total); canvas.setAttribute('aria-label', label()); }
  function cue(name, arg) {
    if (name === 'hit' || name === 'reveal') {
      hero = { anim: 'attack', t: 0 };
      after(calm ? 0.05 : attackTime * 0.55, () => {
        en = { anim: 'hit', t: 0 }; shake = calm ? 0 : 0.25;
        fx.push({ type: 'slash', x: 700, y: 330, t: 0, life: 0.28, big: false });
        pop(name === 'reveal' ? 'シャッター +1' : 'ヒット!', 700, 250, 52, C.cream); burst(700, 330, 12, C.cream);
      });
    } else if (name === 'miss') {
      en = { anim: 'attack', t: 0 };
      after(calm ? 0.05 : enemyAttackTime * 0.6, () => { hurt = calm ? 0 : 0.4; shake = calm ? 0 : 0.35; pop('やる気 −1', 270, 300, 30, '#ff4f79'); });
    } else if (name === 'help') {
      hop = { i: arg ?? 0, t: 0 };
    } else if (name === 'finish') {
      finished = true; shutterTo = 1; hero = { anim: 'finisher', t: 0 };
      after(finishTime * 0.25, () => fx.push({ type: 'shout', text: arg || '', t: 0, life: finishTime * 0.7, special: false }));
      after(finishTime * 0.5, () => { en = { anim: 'defeat', t: 0 }; shake = calm ? 0 : 0.5; burst(700, 320, 24, C.bulb); });
    }
  }

  function update(dt) {
    t += dt; hero.t += dt; en.t += dt; hop.t += dt; shake = Math.max(0, shake - dt); hurt = Math.max(0, hurt - dt);
    for (const s of later) s.t -= dt; const due = later.filter((s) => s.t <= 0); later = later.filter((s) => s.t > 0); due.forEach((s) => s.fn());
    for (const f of fx) f.t += dt; fx = fx.filter((f) => f.t < f.life);
    if (hero.anim === 'attack' && hero.t >= attackTime) hero = { anim: 'idle', t: 0 };
    if (en.anim === 'enter' && en.t >= (calm ? 0.01 : 0.9)) en = { anim: 'idle', t: 0 };
    if (en.anim === 'attack' && en.t >= enemyAttackTime) en = { anim: 'idle', t: 0 };
    if (en.anim === 'hit' && en.t >= 0.45) en = { anim: 'idle', t: 0 };
    if (en.anim === 'defeat' && en.t >= 1.1) en = { anim: 'gone', t: 0 };
    shutter += Math.sign(shutterTo - shutter) * Math.min(Math.abs(shutterTo - shutter), 0.9 * dt);
  }

  function fit() {
    const box = canvas.getBoundingClientRect();
    const r = Math.max(0.25, (box.width || W) / W) * (window.devicePixelRatio || 1);
    const w = Math.round(W * r), h = Math.round(H * r);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    ctx.setTransform(r, 0, 0, r, 0, 0);
  }

  function draw() {
    fit(); ctx.clearRect(0, 0, W, H);
    look.tint = color; look.boss = boss;
    ctx.save();
    if (shake > 0) ctx.translate(Math.sin(t * 90) * shake * 22, Math.cos(t * 70) * shake * 12);
    backdrop(t, info, shutter);
    HELPERS.forEach((hh, i) => {
      const hp = hop.i === i ? Math.max(0, Math.sin(Math.min(1, hop.t / 0.5) * Math.PI)) * 46 : 0;
      fig(FIG[hh.id], 52 + i * 68, 478 - hp + (calm ? 0 : Math.sin(t * 2 + i) * 2), 0.46, 0, 1);
    });
    let hx = 300, hy = 474, hr = 0; const ha = hero;
    if (ha.anim === 'attack') { const k = Math.min(1, ha.t / attackTime); const f = k < 0.5 ? k * 2 : (1 - k) * 2; if (!calm) { hx += 250 * f * f; hy -= 46 * Math.sin(k * Math.PI); hr = 0.35 * f; } }
    else if (ha.anim === 'finisher') { const k = Math.min(1, ha.t / (finishTime * 0.55)); if (!calm) { hx += 210 * Math.min(1, k * 1.6); hy -= 120 * Math.sin(Math.min(1, k * 1.2) * Math.PI); hr = k * Math.PI * 4 * (k < 0.8 ? 1 : 0); } }
    else if (!calm) hy += Math.sin(t * 3) * 3;
    if (hurt > 0) hx -= Math.sin(hurt * 40) * 8;
    fig(FIG.hero, hx, hy, 0.82, hr);
    let ex = 700, ey = 474, es = 1, er = 0, ea = 1, ko = false;
    if (en.anim === 'enter') { const k = Math.min(1, en.t / 0.9); ex += (1 - k) * 320; ey -= Math.abs(Math.sin(k * Math.PI * 3)) * 40 * (1 - k); }
    else if (en.anim === 'attack') { const k = Math.min(1, en.t / enemyAttackTime); const f = k < 0.6 ? k / 0.6 : (1 - k) / 0.4; if (!calm) { ex -= 300 * f * f; er = -0.25 * f; } }
    else if (en.anim === 'hit') { const k = Math.min(1, en.t / 0.45); if (!calm) { ex += Math.sin(k * 40) * 14 * (1 - k) + 26 * (1 - k); es = 1 - 0.12 * Math.sin(k * Math.PI); } ko = k < 0.8; }
    else if (en.anim === 'defeat') { const k = Math.min(1, en.t / 1.1); ko = true; if (!calm) { er = k * 1.1; ey -= Math.sin(k * Math.PI) * 120; ex += k * 150; es = 1 - k * 0.55; } ea = 1 - Math.max(0, k - 0.7) / 0.3; }
    else if (en.anim === 'gone') ea = 0;
    else if (!calm) ey += Math.sin(t * 2.2 + 1) * 4;
    const base = kindName === 'chibi' ? 1.35 : kindName === 'blob' ? (boss ? 1.25 : 1.05) : 1;
    if (ea > 0) fig(FIG[kindName], ex, ey, es * base, er, ea, ko);
    drawFx();
    ctx.restore();
    // 上の表示：やる気、敵の名前、シャッター
    text('やる気', 22, 28, 18, C.cream, 'left');
    for (let i = 0; i < hearts; i++) heart(102 + i * 36, 27, 12, i < view.hearts);
    if (view.combo >= 2) outText(`${view.combo}コンボ`, 22, 62, 24, C.bulb, 'left');
    if (warm) outText('れんしゅう', W / 2, 26, 22, C.bulb, 'center', C.ink, 5);
    fitText(enemy.name, W - 22, 26, 420, 24, C.cream, 'right', C.ink);
    const bw = 250, bx = W - 22 - bw, gap = 5, seg = (bw - gap * (total - 1)) / total;
    for (let i = 0; i < total; i++) { ctx.beginPath(); rr(bx + i * (seg + gap), 46, seg, 20, 5); ctx.fillStyle = i < view.hits ? C.bulb : 'rgba(26,18,51,.85)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = C.cream; ctx.stroke(); }
    text(`シャッター ${Math.min(view.hits, total)}／${total}`, W - 22, 86, 16, C.cream, 'right');
  }

  // ---- ループ。画面から外れたら止まる ---------------------------------------------
  let stop = false, away = 0, last = null;
  function loop(now) {
    if (stop) return;
    if (!canvas.isConnected) { if (++away > 20) return; } else away = 0;
    const dt = last == null ? 0 : Math.min(0.1, (now - last) / 1000); last = now;
    update(dt); if (canvas.isConnected) draw();
    requestAnimationFrame(loop);
  }
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(loop);
  set({});
  return { el: canvas, set, cue, destroy() { stop = true; }, attackName: ATTACKS[kindName] };
}
