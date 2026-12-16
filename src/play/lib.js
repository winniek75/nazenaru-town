// 3Dの形の道具。太い線とべた塗りの、ナゼナルタウンの絵柄をつくる。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const INK = 0x1a1233, CREAM = 0xfff1d6, P = { jp: 0xff4f79, soc: 0xff9d2e, math: 0x2f9bff, sci: 0x19c58a, money: 0xffd21f, en: 0xb46bff };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ramp = new THREE.DataTexture(new Uint8Array([120, 190, 255]), 3, 1, THREE.RedFormat); ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;
const toon = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp, side: THREE.DoubleSide });
const line = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { w: { value: .0032 } },
  vertexShader: 'attribute vec3 on; uniform float w; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); float s=length(modelMatrix[0].xyz); vec3 n=normalize(normalMatrix*on); m.xyz+=n*w*clamp(-m.z,2.,14.); gl_Position=projectionMatrix*m; }',
  fragmentShader: 'void main(){ gl_FragColor=vec4(.0103,.006,.033,1.); \n#include <colorspace_fragment>\n }' });

// 同じ動きをする形を1つにまとめる。描く回数を減らすため。
class Batch {
  constructor() { this.g = []; this.group = new THREE.Group(); }
  add(geo, color, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], outline = true) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.applyMatrix4(new THREE.Matrix4().compose(V(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), V(...scale)));
    const n = g.attributes.position.count, c = new THREE.Color(color), col = new Float32Array(n * 3), on = new Float32Array(n * 3), p = g.attributes.position, q = g.attributes.normal, m = new Map();
    const key = (i) => `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    for (let i = 0; i < n; i++) { const k = key(i), a = m.get(k) ?? [0, 0, 0]; a[0] += q.getX(i); a[1] += q.getY(i); a[2] += q.getZ(i); m.set(k, a); }
    for (let i = 0; i < n; i++) { const a = m.get(key(i)), l = Math.hypot(...a) || 1; for (let j = 0; j < 3; j++) { on[i * 3 + j] = a[j] / l; col[i * 3 + j] = [c.r, c.g, c.b][j]; } }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('on', new THREE.BufferAttribute(on, 3)); g.morphAttributes = {};
    this.g.push([g, outline]); return this;
  }
  box(w, h, d, color, pos, rot, r = .04, outline = true) { return this.add(new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), color, pos, rot, [1, 1, 1], outline); }
  ball(r, color, pos, scale, rot, outline = true) { return this.add(new THREE.SphereGeometry(r, ...(r * Math.max(...(scale ?? [1])) > .3 ? [26, 18] : r > .13 ? [16, 12] : [10, 7])), color, pos, rot, scale, outline); }
  cyl(a, b, h, color, pos, rot, outline = true) { return this.add(new THREE.CylinderGeometry(a, b, h, 16), color, pos, rot, [1, 1, 1], outline); }
  // 太さの変わる、曲がった棒
  rope(pts, r0, r1, color, outline = true) {
    const c = new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), thin = typeof r0 === 'number' && r0 < .03, N = thin ? 8 : 18, M = thin ? 5 : 9, g = new THREE.TubeGeometry(c, N, 1, M), p = g.attributes.position;
    for (let i = 0; i <= N; i++) { const o = c.getPointAt(i / N), t = i / N, r = typeof r0 === 'function' ? r0(t) : r0 + (r1 - r0) * t; for (let j = 0; j <= M; j++) { const k = i * (M + 1) + j; p.setXYZ(k, o.x + (p.getX(k) - o.x) * r, o.y + (p.getY(k) - o.y) * r, o.z + (p.getZ(k) - o.z) * r); } }
    return this.add(g, color, undefined, undefined, undefined, outline);
  }
  done(shadow = true) {
    if (this.g.length) {
      const body = new THREE.Mesh(mergeGeometries(this.g.map((x) => x[0])), toon); body.castShadow = shadow; body.receiveShadow = true; this.group.add(body);
      const o = this.g.filter((x) => x[1]).map((x) => x[0]); if (o.length) this.group.add(new THREE.Mesh(mergeGeometries(o), line));
    }
    this.g = null; return this.group;
  }
}
// 文字や模様の板
function plate(w, h, draw, res = 220) {
  const c = document.createElement('canvas'); c.width = w * res; c.height = h * res; const x = c.getContext('2d'); x.scale(res, res); draw(x, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: .05 }));
}
const text = (x, s, px, py, size, fill, stroke) => { x.font = `${size}px "Dela Gothic One"`; x.textAlign = 'center'; x.textBaseline = 'middle'; if (stroke) { x.lineJoin = 'round'; x.lineWidth = size * .2; x.strokeStyle = stroke; x.strokeText(s, px, py); } x.fillStyle = fill; x.fillText(s, px, py); };
// 看板の文を、ことばの途中で切らずに折り返す
const wrap = (str, n) => {
  let w; try { w = [...new Intl.Segmenter('ja', { granularity: 'word' }).segment(str)].map((x) => x.segment); } catch { w = [...str]; }
  const u = []; for (const x of w) { if (u.length && (/^[。、」!?%ーっゃゅょ]/.test(x) || /^(は|が|を|に|で|と|の|も|ます|です|ので|いる|い|て|た|個|コイン|思い|はず|ほう|ば|から)$/.test(x) || /「$/.test(u.at(-1)) || /^[①-④]$/.test(u.at(-1)))) u[u.length - 1] += x; else u.push(x); }
  const out = ['']; for (const x of u) { if (out.at(-1) && (out.at(-1) + x).replace(/[。、」]+$/, '').length > n) out.push(''); out[out.length - 1] += x; } return out;
};
const at = (o, p, r = [0, 0, 0]) => { o.position.set(...p); o.rotation.set(...r); return o; };

function melon(b, p, s = 1, rot = [0, 0, 0]) {
  const q = new THREE.Euler(...rot), T = (v) => { const a = V(...v).multiplyScalar(s).applyEuler(q); return [a.x + p[0], a.y + p[1], a.z + p[2]]; };
  b.ball(.3 * s, 0xf6cf5a, p, [1, .72, 1], rot); b.ball(.29 * s, 0xe09a3c, T([0, -.05, 0]), [1, .6, 1], rot, false);
  for (const a of [-.17, 0, .17]) for (const d of [0, 1]) { const pts = []; for (let i = 0; i <= 8; i++) { const t = -1.15 + i * 2.3 / 8, R = Math.sqrt(.3 * .3 - a * a), u = Math.sin(t) * R, y = Math.cos(t) * R * .72 + .004; pts.push(T(d ? [u, y, a] : [a, y, u])); } b.rope(pts, .011 * s, .011 * s, 0xc97f22, false); }
}

function awning(b, w, y, z, color, x0 = 0) {
  const n = Math.round(w / .34), s = w / n;
  for (let i = 0; i < n; i++) { const c = i % 2 ? CREAM : color, x = x0 - w / 2 + s * (i + .5); b.box(s, .07, 1.0, c, [x, y, z + .38], [.55, 0, 0], .01, false); b.cyl(s / 2, s / 2, .07, c, [x, y - .28, z + .82], [Math.PI / 2 + .1, 0, 0], false); }
  b.box(w + .05, .1, .1, INK, [x0, y + .27, z - .04], undefined, .03, false);
}
function shop({ w = 3.4, h = 3, color, wall, roof, mark, name, up = 1.7 }) {
  const b = new Batch(), z = 0;
  b.box(w, h, 2.4, wall, [0, h / 2, -1.2]); b.box(w - .3, up, 2.1, new THREE.Color(wall).offsetHSL(0, -.02, .05).getHex(), [0, h + up / 2, -1.3]);
  // 屋根
  for (let i = 0; i < 3; i++) b.box(w + .25 - i * .55, .24, 2.6 - i * .6, i % 2 ? new THREE.Color(roof).offsetHSL(0, 0, .05).getHex() : roof, [0, h + up + .1 + i * .23, -1.3], undefined, .1);
  for (const x of [-w * .24, w * .24]) { b.box(.82, .92, .1, INK, [x, h + up * .5, -.25], undefined, .08); b.box(.66, .76, .1, 0xffd98a, [x, h + up * .5, -.2], undefined, .05, false); b.box(.06, .76, .12, INK, [x, h + up * .5, -.18], undefined, .01, false); b.box(.66, .06, .12, INK, [x, h + up * .5, -.18], undefined, .01, false); b.box(.95, .12, .26, color, [x, h + up * .5 - .5, -.14], undefined, .04); for (let k = 0; k < 4; k++) b.ball(.12, k % 2 ? 0x27a56f : 0x1d8a60, [x - .33 + k * .22, h + up * .5 - .38, -.1], [1, .9, 1], undefined, false); }
  // シャッター
  b.box(w - .5, h - .75, .12, INK, [0, (h - .75) / 2, .02]); for (let i = 0; i < 8; i++) b.box(w - .66, (h - .95) / 8 - .03, .1, i % 2 ? 0x8f99b6 : 0xa7b0cb, [0, .1 + (i + .5) * (h - .95) / 8, .08], undefined, .03, false);
  awning(b, w, h - .42, .05, color);
  const g = b.done(); g.add(at(plate(1.5, 1.5, (x) => text(x, '?', .75, .78, 1.2, '#fff1d6', '#1a1233')), [0, 1.0, .16], [0, 0, -.12]));
  g.add(at(plate(w - .4, .62, (x, W, H) => { x.fillStyle = '#1a1233'; x.beginPath(); x.roundRect(0, 0, W, H, .14); x.fill(); x.fillStyle = '#' + new THREE.Color(color).getHexString(); x.beginPath(); x.roundRect(.05, .05, W - .1, H - .1, .1); x.fill(); text(x, name, W / 2, H / 2 + .01, .34, '#1a1233'); }), [0, h + .12, .06]));
  return g;
}

function bakery() {
  const b = new Batch(), w = 5.2, h = 2.9;
  b.box(w, .25, 2.4, 0x8a4a2c, [0, .12, -1.2]); b.box(w, 2.3, .3, 0xffe2a8, [0, 3.6, -.15]); b.box(w, h, .3, 0xffc46b, [0, h / 2, -2.2]);
  for (const x of [-1, 1]) b.box(.5, h, 2.4, 0xd9743a, [x * (w / 2 - .25), h / 2, -1.2]);
  b.box(w, .2, 2.4, 0xd9743a, [0, h + .02, -1.2]);
  for (let i = 0; i < 4; i++) b.box(w + .45 - i * .62, .28, 2.9 - i * .55, i % 2 ? 0x3f7fe0 : 0x2d63c4, [0, 4.85 + i * .26, -1.2], undefined, .12);
  // えんとつ
  b.box(.6, 1.3, .6, 0xd9743a, [1.5, 5.9, -1.4], undefined, .06); b.box(.76, .2, .76, INK, [1.5, 6.55, -1.4], undefined, .06);
  for (const x of [-1.55, 1.55]) { b.cyl(.46, .46, .1, INK, [x, 3.75, .03], [Math.PI / 2, 0, 0]); b.cyl(.37, .37, .1, 0xffd98a, [x, 3.75, .08], [Math.PI / 2, 0, 0], false); b.box(.05, .74, .12, INK, [x, 3.75, .09], undefined, .01, false); b.box(.74, .05, .12, INK, [x, 3.75, .09], undefined, .01, false); }
  // 売り場
  for (const [y, z, d] of [[.95, -1.05, .7], [1.6, -1.6, .6], [2.2, -1.9, .5]]) { b.box(w - 1.1, .1, d, 0xa65a30, [0, y, z], undefined, .03); for (let i = 0; i < 5; i++) { const x = -1.65 + i * .82; if (y < 1) melon(b, [x, y + .2, z], .95, [.35, i, 0]); else if ((i + (y > 2 ? 1 : 0)) % 2) b.rope([[x - .28, y + .14, z], [x, y + .24, z + .05], [x + .28, y + .14, z]], (t) => .05 + .1 * Math.sin(t * Math.PI), 0, 0xd98a3d); else b.box(.4, .34, .3, 0xeab061, [x, y + .23, z], undefined, .12); } }
  b.box(w - 1, .9, .3, 0xc4602f, [0, .45, -.55]); for (let i = 0; i < 6; i++) b.box(.55, .6, .06, 0xe88a4a, [-1.75 + i * .7, .45, -.38], undefined, .04, false);
  awning(b, w + .1, 2.75, .1, P.math);
  const g = b.done(), s = at(plate(3.1, 1.15, (x, W, H) => { x.fillStyle = '#1a1233'; x.beginPath(); x.roundRect(0, 0, W, H, .3); x.fill(); x.fillStyle = '#ffd84a'; x.beginPath(); x.roundRect(.07, .07, W - .14, H - .14, .24); x.fill(); text(x, 'なるほどパン', W / 2, H / 2 + .02, .43, '#1a1233'); }), [0, 3.85, .2]); g.add(s);
  const glow = new THREE.PointLight(0xffb85a, 7, 6, 1.6); glow.position.set(0, 2.1, .1); g.add(glow); return g;
}

// ---- カピカピパン男爵 ----
function baron() {
  const root = new THREE.Group(), body = new Batch(), CR = 0xd9924a;
  const prof = [[0, 0], [.75, .0], [1.02, .12], [1.14, .4], [1.1, .78], [.92, 1.16], [.6, 1.42], [.25, 1.53], [0, 1.55]].map((p) => new THREE.Vector2(...p));
  const shape = new THREE.SplineCurve(prof).getPoints(40).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y));
  const lathe = new THREE.LatheGeometry(shape, 48); const p = lathe.attributes.position;
  const bump = (x, y, z) => 1 + .022 * Math.sin(x * 7 + y * 5) + .018 * Math.sin(z * 9 - y * 4);
  for (let i = 0; i < p.count; i++) { const k = bump(p.getX(i), p.getY(i), p.getZ(i)); p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k * .86); } lathe.computeVertexNormals();
  body.add(lathe, CR);
  const R = (y) => { let r = 0; for (let i = 1; i < shape.length; i++) if ((shape[i - 1].y - y) * (shape[i].y - y) <= 0) r = Math.max(r, shape[i].x); return r; };
  const on = (a, y, out = 0) => { const r = R(y), x = Math.sin(a) * r, z = Math.cos(a) * r, k = bump(x, y, z); return [x * k * (1 + out), y, z * k * .86 * (1 + out)]; };
  // 下の白っぽい焼き目と、ひび
  for (let i = 0; i < 46; i++) { const a = i * 2.4, y = .95 + ((i * 37) % 50) / 100; const s = on(a, Math.min(y, 1.45), .0); body.ball(.028 + (i % 3) * .009, 0xfff0c9, s, [1, 1, 1], undefined, false); }
  const crack = (pts) => body.rope(pts.map(([a, y]) => on(a, y, -.004)), (t) => .024 * (1 - t * .7), 0, 0x4a1f10, false);
  for (const c of [[[.5, 1.5], [.36, 1.41], [.56, 1.35], [.44, 1.27]], [[.36, 1.41], [.16, 1.39]], [[-.75, 1.44], [-.6, 1.36], [-.8, 1.29], [-.7, 1.22]], [[-.9, .5], [-.74, .42], [-.88, .32], [-.7, .22], [-.8, .12]], [[-.74, .42], [-.58, .44]], [[1.2, 1.2], [1.05, 1.1], [1.25, 1.0]], [[-1.3, 1.0], [-1.1, .9], [-1.3, .78]]]) crack(c);
  // 顔
  for (const s of [-1, 1]) { const e = on(s * .33, .98, -.06); body.ball(.2, 0xffffff, e, [1, 1.12, .6]); body.ball(.085, INK, [e[0] - s * .03 + .03, e[1] - .035, e[2] + .105], [1, 1.2, .5], undefined, false); body.ball(.028, 0xffffff, [e[0] - s * .03 + .06, e[1] + .02, e[2] + .145], undefined, undefined, false);
    body.add(new THREE.SphereGeometry(.212, 24, 12, 0, Math.PI * 2, 0, Math.PI * .4), 0xb56a2c, [e[0], e[1] - .005, e[2] + .004], [.12, 0, s * -.28], [1.02, 1.14, .64]);
    body.rope([[e[0] + s * .25, e[1] + .34, e[2] - .02], [e[0] + s * .05, e[1] + .3, e[2] + .13], [e[0] - s * .19, e[1] + .15, e[2] + .14]], (t) => .045 + .035 * Math.sin(t * Math.PI), 0, 0x4a2212);
    // ひげ
    body.rope([[s * .02, .73, 1.06], [s * .26, .64, 1.14], [s * .58, .62, 1.04], [s * .86, .78, .86], [s * .93, 1.0, .8], [s * .78, 1.08, .88], [s * .72, .97, .93]], (t) => .03 + .12 * Math.sin(Math.min(1, t * 1.15 + .12) * Math.PI) * (1 - t * .55), 0, 0x4a2212); }
  body.ball(.15, 0xe8743c, [0, .84, 1.03], [1.1, .95, .9]);
  const mouth = new THREE.Shape(); mouth.moveTo(-.27, .06); mouth.quadraticCurveTo(0, -.02, .27, .06); mouth.quadraticCurveTo(.2, -.24, 0, -.25); mouth.quadraticCurveTo(-.2, -.24, -.27, .06);
  body.add(new THREE.ExtrudeGeometry(mouth, { depth: .03, bevelEnabled: false }), 0x5a1030, [0, .46, .97], [-.05, 0, 0]); body.box(.34, .07, .04, 0xffffff, [0, .455, 1.005], undefined, .015, false); body.ball(.09, 0xff6b7d, [0, .29, .985], [1.2, .6, .35], undefined, false);
  // えり
  for (const s of [-1, 1]) { const c = new THREE.Shape(); c.moveTo(0, 0); c.quadraticCurveTo(.5, .1, .74, .78); c.quadraticCurveTo(.3, .62, -.16, .5); c.closePath(); body.add(new THREE.ExtrudeGeometry(c, { depth: .07, bevelEnabled: false }), 0x8e1c4f, [s * .72, .72, -.1], [0, s > 0 ? .5 : Math.PI - .5, 0]); }
  const B = body.done(); root.add(B);
  // マント
  const W = 26, H = 16, cg = new THREE.PlaneGeometry(1, 1, W, H), mk = (mat) => new THREE.Mesh(cg, mat);
  cg.setAttribute('on', new THREE.BufferAttribute(new Float32Array(cg.attributes.position.count * 3), 3));
  const cape = new THREE.Group(), outC = mk(new THREE.MeshToonMaterial({ color: 0xb3225f, gradientMap: ramp, side: THREE.DoubleSide })); outC.castShadow = true; cape.add(outC); root.add(cape);
  const hem = new THREE.Line(new THREE.BufferGeometry().setFromPoints(Array(W + 1 + H * 2).fill(0).map(() => V(0, 0, 0))), new THREE.LineBasicMaterial({ color: INK })); cape.add(hem);
  const flap = (t) => { const q = cg.attributes.position; for (let j = 0; j <= H; j++) for (let i = 0; i <= W; i++) { const u = i / W * 2 - 1, v = j / H, k = j * (W + 1) + i, a = u * (1.5 - v * .12), r = 1.0 + v * 1.05; q.setXYZ(k, Math.sin(a) * r * (1.12 + v * .12) + v * v * .3, 1.28 - v * 1.2 + .1 * v * Math.sin(u * 9 + t * 3), -Math.cos(a) * r * .6 - .15 - v * .2 + v * .13 * Math.sin(u * 8 - t * 4)); } q.needsUpdate = true; cg.computeVertexNormals(); };
  flap(0); cape.remove(hem);
  // 手足
  const limbs = new Batch();
  limbs.rope([[-.98, .62, .2], [-1.32, .62, .42], [-1.36, .98, .6]], .1, .09, 0x5c2a14); limbs.ball(.2, 0xffffff, [-1.36, 1.14, .62], [1, 1.05, .9]); for (const i of [0, 1, 2]) limbs.ball(.085, 0xffffff, [-1.5 + i * .14, 1.34, .64], [.9, 1.5, .9]); limbs.ball(.08, 0xffffff, [-1.16, 1.14, .7], [1.5, .9, .9]);
  limbs.rope([[.98, .6, .2], [1.34, .42, .4], [1.16, .22, .74]], .1, .09, 0x5c2a14); limbs.ball(.2, 0xffffff, [1.12, .2, .84]); 
  root.add(limbs.done());
  const legs = [-1, 1].map((s) => { const l = new Batch(); l.rope([[0, .1, 0], [0, -.18, .03], [0, -.36, 0]], .12, .1, 0x5c2a14); l.ball(.2, INK, [0, -.43, .1], [.95, .62, 1.45]); l.box(.16, .06, .05, 0xffd84a, [0, -.38, .37], undefined, .015, false); const g = l.done(); g.position.set(s * .42, 0, .05); root.add(g); return g; });
  // 売れ残りの札
  const tag = plate(.86, .46, (x, w, h) => { x.fillStyle = '#1a1233'; x.beginPath(); x.roundRect(0, 0, w, h, .08); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.roundRect(.03, .03, w - .06, h - .06, .06); x.fill(); text(x, '売れ残り', w / 2, h / 2 + .01, .185, '#d6204e'); }, 320);
  at(tag, [.56, .22, 1.0], [.1, .42, -.16]); root.add(tag);
  // 盾（シャッターの板）
  const shields = [[-1.85, .95, .3, .5], [1.85, 1.02, .3, -.5], [-.35, 2.3, -.3, 0]].map(([x, y, z, ry], i) => { const s = new Batch(); s.box(1.0, 1.25, .1, INK, [0, 0, 0], undefined, .1); for (let k = 0; k < 6; k++) s.box(.86, .16, .1, k % 2 ? 0x8f99b6 : 0xb9c2dc, [0, -.47 + k * .188, .05], undefined, .04, false); s.box(.36, .12, .1, 0xffd84a, [0, -.42, .12], undefined, .04); const g = s.done(); if (i === 2) g.scale.set(1.05, .55, 1); g.position.set(x, y, z); g.rotation.y = ry; root.add(g); return g; });
  return { root, flap, legs, shields, tag };
}

// ---- 主人公 ----
function hero() {
  const root = new THREE.Group(), b = new Batch(), SK = 0xf7c193, HAIR = 0x3a2350, BL = 0x2f7fe8;
  b.add(new THREE.CylinderGeometry(.27, .37, .62, 26), 0xffffff, [0, .72, 0]); b.add(new THREE.CylinderGeometry(.3, .4, .5, 26, 1, false), 0xffd21f, [0, .62, .015]);
  b.box(.34, .2, .06, 0xff9d2e, [0, .62, .37], [-.15, 0, 0], .04); b.box(.14, .13, .12, INK, [0, .78, -.34], undefined, .04); for (const s of [-1, 1]) b.ball(.12, 0xff9d2e, [s * .13, .79, -.37], [1.2, .85, .4], [0, 0, s * .4]);
  // 頭
  b.ball(.46, SK, [0, 1.42, 0], [1.05, .95, .96]); for (const s of [-1, 1]) b.ball(.1, SK, [s * .48, 1.38, 0], [.6, 1, .9]);
  b.add(new THREE.SphereGeometry(.49, 26, 16, 0, Math.PI * 2, 0, Math.PI * .6), HAIR, [0, 1.46, -.05], [-.72, 0, 0], [1.06, 1, 1]);
  for (let i = 0; i < 4; i++) b.add(new THREE.ConeGeometry(.11, .27, 10), HAIR, [-.27 + i * .18, 1.69, .375 - Math.abs(i - 1.5) * .05], [-2.75, 0, (i - 1.5) * .18]);
  // パン職人の帽子
  b.cyl(.43, .45, .2, BL, [0, 1.83, -.05], [-.12, 0, 0]); b.ball(.5, 0xffffff, [0, 2.08, -.1], [1.06, .56, 1]); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; b.ball(.2, 0xffffff, [Math.sin(a) * .36, 2.1, -.1 + Math.cos(a) * .34], [1, .95, 1], undefined, false); }
  for (const s of [-1, 1]) { b.ball(.065, INK, [s * .17, 1.39, .43], [1, 1.35, .5], undefined, false); b.ball(.022, 0xffffff, [s * .17 + .02, 1.44, .47], undefined, undefined, false); b.ball(.07, 0xff8d7a, [s * .29, 1.28, .38], [1, .6, .4], undefined, false); b.rope([[s * .25, 1.55, .42], [s * .17, 1.565, .45], [s * .1, 1.53, .46]], .018, .018, HAIR, false); }
  b.rope([[-.1, 1.25, .445], [0, 1.2, .46], [.1, 1.25, .445]], .017, .017, 0x7a2340, false);
  root.add(b.done());
  const legs = [-1, 1].map((s) => { const l = new Batch(); l.rope([[0, .08, 0], [0, -.1, 0], [0, -.26, 0]], .12, .11, 0x35408a); l.ball(.15, 0xff4f79, [0, -.31, .05], [.95, .65, 1.4]); const g = l.done(); g.position.set(s * .16, .42, 0); root.add(g); return g; });
  const arm = (side, pts, hand) => { const a = new Batch(); a.rope(pts, .09, .08, 0xffffff); a.ball(.11, SK, hand); const g = a.done(); g.position.set(side * .18, .94, 0); root.add(g); return g; };
  const left = arm(-1, [[0, 0, 0], [-.22, -.2, .02], [-.32, -.42, .12]], [-.33, -.5, .14]), right = arm(1, [[0, 0, 0], [.28, .08, -.06], [.42, .36, -.02]], [.43, .45, 0]);
  const hand = new THREE.Object3D(); hand.position.set(.48, .74, .02); right.add(hand);
  return { root, legs, left, right, hand };
}
const price = (n) => plate(1.2, .5, (x, w, h) => { x.fillStyle = '#1a1233'; x.beginPath(); x.roundRect(0, 0, w, h, .12); x.fill(); x.fillStyle = '#ffd84a'; x.beginPath(); x.roundRect(.04, .04, w - .08, h - .08, .09); x.fill(); text(x, n.toLocaleString(), w / 2, h / 2 + .01, n > 999 ? .29 : .34, '#1a1233'); }, 320);
function sky() {
  return plate(90, 60, (x, W, H) => {
    const g = x.createLinearGradient(0, 0, 0, H); [[0, '#1f1650'], [.3, '#5b2a86'], [.52, '#c44a7e'], [.68, '#ff7d5a'], [.8, '#ffc36b']].forEach((a) => g.addColorStop(...a)); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.fillStyle = '#ffe08a'; x.beginPath(); x.arc(35, 33, 7.4, 0, 7); x.fill(); x.fillStyle = '#ffb35c';
    for (let j = 0; j < 14; j++) for (let i = -20; i < 20; i++) { const px = 35 + i * .9 + (j % 2) * .45, py = 33 + j * .62, r = .05 + j * .022; if (Math.hypot(px - 35, py - 33) < 7.2) { x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); } }
    const cloud = (cx, cy, s, c) => { x.fillStyle = c; x.beginPath(); for (const [a, b, r] of [[0, 0, 1.2], [1.4, -.5, 1.5], [3, -.1, 1.3], [4.3, .2, .9], [-1.2, .3, .8]]) { x.moveTo(cx + a * s, cy + b * s); x.arc(cx + a * s, cy + b * s, r * s, 0, 7); } x.fill(); x.fillRect(cx - 2 * s, cy + .4 * s, 7.2 * s, .7 * s); };
    cloud(24, 27, 1.1, '#ff9a78'); cloud(44, 22, 1.5, '#e0608a'); cloud(58, 30, 1.2, '#ff9a78'); cloud(14, 19, 1.4, '#a13f8c'); cloud(34, 14, 1.1, '#7a3796');
    x.fillStyle = '#fff'; for (let i = 0; i < 90; i++) { x.globalAlpha = .4 + (i % 5) * .12; x.beginPath(); x.arc((i * 37.7) % W, (i * 13.3) % 17, .05 + (i % 4) * .025, 0, 7); x.fill(); } x.globalAlpha = 1;
    for (const [c, base, k] of [['#b0437c', 41, 3], ['#6d2d78', 43.5, 5]]) { x.fillStyle = c; for (let i = 0; i < 34; i++) { const px = i * 2.8 - 2, h = 2 + ((i * k * 7) % 11) * .34; x.fillRect(px, base - h, 2.9, 30); if (i % 3 === 0) { x.beginPath(); x.moveTo(px - .3, base - h); x.lineTo(px + 1.45, base - h - 1.4); x.lineTo(px + 3.2, base - h); x.fill(); } } }
  }, 22);
}
function ground() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#8f5a86'; x.fillRect(0, 0, 512, 512);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const o = j % 2 * 64; x.fillStyle = ['#b4789a', '#a66c96', '#bd829d', '#ab7196'][(i * 3 + j * 5) % 4]; for (const d of [0, -512]) { x.beginPath(); x.roundRect(i * 128 + o + 5 + d, j * 128 + 5, 118, 118, 16); x.fill(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(14, 14); t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(46, 46), new THREE.MeshToonMaterial({ map: t, gradientMap: ramp })); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; return m;
}


// 夕方の商店街。クエスト1と2のボス戦で使う
function town(scene, { cart = true } = {}) {
  const add = (o) => { scene.add(o); return o; }, lamps = [];
  add(at(sky(), [4, 11, -34])); add(ground());
  add(new THREE.HemisphereLight(0xffd9c2, 0x7a4a9a, 1.5)); const sun = new THREE.DirectionalLight(0xffe6bd, 2.6); sun.position.set(-7, 10, 8); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 32 }); sun.shadow.normalBias = .03; scene.add(sun, sun.target);
  add(at(bakery(), [0, 0, -6.2]));
  for (const [x, z, ry, color, wall, roof, name] of [[-4.55, -3.4, 1.15, P.soc, 0x6b4a9c, 0x3a2a78, 'ちず屋'], [-4.75, .6, 1.4, P.jp, 0x8a3f86, 0x4b2470, 'ことば堂'], [4.55, -3.4, -1.15, P.sci, 0x4a5cae, 0x2b2f7a, 'じっけん屋'], [4.75, .6, -1.4, P.en, 0x9a4a78, 0x55245f, 'ハロー食堂']]) add(at(shop({ color, wall, roof, name }), [x, 0, z], [0, ry, 0]));
  const st = new Batch();
  if (cart) {
    st.box(1.2, 1.5, .08, 0x8a4a2c, [-2.6, .86, -3.1], [-.16, .42, 0]); st.box(1.5, .5, .9, 0xb9683a, [2.6, .62, -3.2], [0, -.35, 0]);
    for (const s of [-1, 1]) { st.add(new THREE.TorusGeometry(.26, .06, 8, 18), INK, [2.6 + s * .5, .28, -2.72 + s * .18], [0, -.35, 0]); st.cyl(.07, .07, .14, 0xffd84a, [2.6 + s * .5, .28, -2.7 + s * .18], [Math.PI / 2, 0, .35], false); }
    for (let i = 0; i < 8; i++) melon(st, [2.1 + (i % 4) * .33, 1.0, -3.42 + (i % 4) * .13 + (i > 3 ? .42 : 0)], .82, [.2, i, 0]);
  }
  for (const [x, z] of [[-3.3, 2.4], [3.3, 2.5]]) { st.cyl(.32, .26, .5, 0xe0703c, [x, .25, z]); for (let i = 0; i < 6; i++) st.ball(.24, i % 2 ? 0x27a56f : 0x1d8a60, [x + Math.sin(i) * .2, .65 + (i % 3) * .14, z + Math.cos(i) * .2], undefined, undefined, i < 3); }
  const K = [['国', P.jp], ['社', P.soc], ['算', P.math], ['理', P.sci], ['金', P.money], ['英', P.en]], pt = (t) => [-4.3 + 8.6 * t, 6.3 - Math.sin(t * Math.PI) * .8, -3.4]; st.rope([0, .15, .3, .5, .7, .85, 1].map(pt), .022, .022, INK, false);
  K.forEach(([k, c], i) => { const b = new Batch(); b.ball(.34, c, [0, -.5, 0], [1, 1.12, 1]); b.cyl(.17, .17, .09, INK, [0, -.13, 0]); b.cyl(.17, .17, .09, INK, [0, -.87, 0]); const g = b.done(false); g.add(at(plate(.5, .5, (x) => text(x, k, .25, .27, .36, '#1a1233')), [0, -.5, .37])); g.scale.setScalar(.9); g.position.set(...pt(.14 + i * .144)); add(g); lamps.push(g); });
  add(st.done()); return { lamps };
}
// 使い回す、けむり・かけら・紙ふぶき
const pool = (scene, n, make) => Array.from({ length: n }, (_, i) => { const g = make(i); scene.add(g); g.visible = false; return { g, v: V(0, 0, 0), w: V(0, 0, 0), life: 0, max: 1 }; });
const emit = (p, pos, v, w, life) => { const q = p.find((x) => x.life <= 0) ?? p[0]; q.g.visible = true; q.g.position.copy(pos); q.v.copy(v); q.w.copy(w); q.life = q.max = life; q.g.scale.setScalar(1); return q; };
const makePuff = () => { const b = new Batch(); b.ball(.2, 0xffe6c9, [0, 0, 0]); b.ball(.14, 0xffe6c9, [.17, -.02, .04]); b.ball(.13, 0xffe6c9, [-.16, -.03, .06]); return b.done(false); };
const makeConfetti = (i) => { const b = new Batch(); b.box(.16, .1, .02, Object.values(P)[i % 6], undefined, undefined, .005, false); return b.done(false); };

// 町の人
function person(i) {
  const b = new Batch(), C = [P.jp, P.math, P.money, P.sci, P.en, P.soc][i % 6], HR = [0x3a2350, 0x6b3416, 0x1a1233, 0x8a4a2c][i % 4]; b.add(new THREE.CylinderGeometry(.22, .34, .72, 18), C, [0, .58, 0]); for (const s of [-1, 1]) { b.ball(.11, INK, [s * .13, .1, .04], [1, .7, 1.35]); b.rope([[s * .2, .85, 0], [s * .38, .98, .05], [s * .46, 1.22, .08]], .07, .06, C); b.ball(.08, 0xf7c193, [s * .47, 1.28, .09]); }
  b.ball(.36, 0xf7c193, [0, 1.24, 0]); b.add(new THREE.SphereGeometry(.385, 20, 12, 0, Math.PI * 2, 0, Math.PI * .55), HR, [0, 1.27, -.03], [-.5, 0, 0]); if (i % 2) b.ball(.17, HR, [0, 1.65, -.12]); for (const s of [-1, 1]) b.ball(.042, INK, [s * .12, 1.22, .335], [1, 1.3, .5], undefined, false); b.rope([[-.08, 1.11, .33], [0, 1.07, .345], [.08, 1.11, .33]], .014, .014, 0x7a2340, false); return b.done();
}

export { THREE, V, P, INK, CREAM, Batch, plate, text, at, wrap, melon, baron, hero, price, town, person, sky, ground, shop, bakery, pool, emit, makePuff, makeConfetti };
