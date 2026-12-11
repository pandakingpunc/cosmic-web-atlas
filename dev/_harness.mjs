// Smoke-test harness: runs index.html's module script in Node with stubs.
import fs from 'fs';

/* ---------- self-contained THREE stub (injected into the app source) ---------- */
const THREE_STUB = `
export class Vector3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
  setScalar(s) { this.x = this.y = this.z = s; return this; }
  copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; }
  clone() { return new Vector3(this.x, this.y, this.z); }
  add(v) { this.x += v.x; this.y += v.y; this.z += v.z; return this; }
  addScaledVector(v, s) { this.x += v.x * s; this.y += v.y * s; this.z += v.z * s; return this; }
  sub(v) { this.x -= v.x; this.y -= v.y; this.z -= v.z; return this; }
  subVectors(a, b) { this.x = a.x - b.x; this.y = a.y - b.y; this.z = a.z - b.z; return this; }
  multiply(v) { this.x *= v.x; this.y *= v.y; this.z *= v.z; return this; }
  multiplyScalar(s) { this.x *= s; this.y *= s; this.z *= s; return this; }
  divide(v) { this.x /= v.x; this.y /= v.y; this.z /= v.z; return this; }
  divideScalar(s) { return this.multiplyScalar(1 / s); }
  length() { return Math.hypot(this.x, this.y, this.z); }
  lengthSq() { return this.x * this.x + this.y * this.y + this.z * this.z; }
  normalize() { const l = this.length() || 1; return this.divideScalar(l); }
  dot(v) { return this.x * v.x + this.y * v.y + this.z * v.z; }
  crossVectors(a, b) { this.x = a.y * b.z - a.z * b.y; this.y = a.z * b.x - a.x * b.z; this.z = a.x * b.y - a.y * b.x; return this; }
  distanceTo(v) { return Math.hypot(this.x - v.x, this.y - v.y, this.z - v.z); }
  distanceToSquared(v) { const dx = this.x - v.x, dy = this.y - v.y, dz = this.z - v.z; return dx * dx + dy * dy + dz * dz; }
  lerpVectors(a, b, t) { this.x = a.x + (b.x - a.x) * t; this.y = a.y + (b.y - a.y) * t; this.z = a.z + (b.z - a.z) * t; return this; }
  applyMatrix4(m) { const e = m.elements; const x = this.x, y = this.y, z = this.z;
    this.x = e[0] * x + e[4] * y + e[8] * z + e[12]; this.y = e[1] * x + e[5] * y + e[9] * z + e[13]; this.z = e[2] * x + e[6] * y + e[10] * z + e[14]; return this; }
}
export class Matrix4 {
  constructor() { this.elements = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; }
  set(...a) { this.elements = a.slice(0, 16); return this; }
  copy(m) { this.elements = m.elements.slice(); return this; }
  clone() { const m = new Matrix4(); m.elements = this.elements.slice(); return m; }
  transpose() { const e = this.elements; let t;
    t = e[1]; e[1] = e[4]; e[4] = t; t = e[2]; e[2] = e[8]; e[8] = t; t = e[6]; e[6] = e[9]; e[9] = t;
    t = e[3]; e[3] = e[12]; e[12] = t; t = e[7]; e[7] = e[13]; e[13] = t; t = e[11]; e[11] = e[14]; e[14] = t; return this; }
}
export class Float32BufferAttribute { constructor(arr, itemSize) { this.array = Float32Array.from(arr); this.itemSize = itemSize; this.needsUpdate = false; } }
export class BufferGeometry {
  constructor() { this.attributes = {}; }
  setAttribute(name, attr) { this.attributes[name] = attr; return this; }
  dispose() {}
}
class Obj3D {
  constructor() { this.position = new Vector3(); this.scale = new Vector3(1, 1, 1); this.children = []; this.visible = true; this.matrixAutoUpdate = true; this.matrix = new Matrix4(); }
  add(o) { this.children.push(o); return this; }
  remove(o) { const i = this.children.indexOf(o); if (i >= 0) this.children.splice(i, 1); return this; }
}
export class Points extends Obj3D { constructor(g, m) { super(); this.geometry = g; this.material = m; this.frustumCulled = true; } }
export class Mesh extends Obj3D { constructor(g, m) { super(); this.geometry = g; this.material = m; } }
export class Line extends Obj3D { constructor(g, m) { super(); this.geometry = g; this.material = m; } }
export class LineLoop extends Line {}
export class LineSegments extends Line {}
export class Group extends Obj3D {}
export class Scene extends Obj3D {}
export class PerspectiveCamera extends Obj3D {
  constructor(fov, aspect, near, far) { super(); this.fov = fov; this.aspect = aspect; this.near = near; this.far = far; this.up = new Vector3(); }
  updateProjectionMatrix() {}
}
class Material { constructor(o = {}) { Object.assign(this, o); if (o.uniforms) this.uniforms = o.uniforms; } }
export class ShaderMaterial extends Material {}
export class MeshBasicMaterial extends Material {}
export class LineBasicMaterial extends Material {}
export class SphereGeometry {}
export class IcosahedronGeometry {}
export const AdditiveBlending = 2, DoubleSide = 2;
export class Clock { getDelta() { return 0.016; } }
export class WebGLRenderer {
  constructor() { this.domElement = mkEl('canvas'); this.domElement.toDataURL = () => 'data:,'; this._pr = 1; }
  setPixelRatio(p) { this._pr = p; } getPixelRatio() { return this._pr; }
  setSize() {} setClearColor() {} render() {}
  setAnimationLoop(cb) { globalThis.__animLoop = cb; }
}
`;
const ORBIT_STUB = `
export class OrbitControls {
  constructor(camera, dom) { this.object = camera; this.domElement = dom; this.target = new THREE.Vector3(0, 0, 0); this._l = {}; }
  addEventListener(t, f) { (this._l[t] = this._l[t] || []).push(f); }
  update() {}
}
`;
const CSS2D_STUB = `
export class CSS2DObject extends Obj3D { constructor(el) { super(); this.element = el; this.center = { set() {} }; this.isCSS2DObject = true; } }
export class CSS2DRenderer {
  constructor() { this.domElement = mkEl('div'); }
  setSize() {} render() {}
}
`;

/* ---------- DOM stub (lives in the harness; app code reaches it via globals) ---------- */
function mkEl(tag = 'div') {
  const el = {
    tagName: (tag || 'div').toUpperCase(), children: [], style: {}, dataset: {},
    className: '', textContent: '', innerHTML: '', value: '', checked: true, hidden: false, disabled: false, tabIndex: 0,
    classList: { _s: new Set(), toggle(c, f) { if (f === undefined ? !this._s.has(c) : f) this._s.add(c); else this._s.delete(c); }, contains(c) { return this._s.has(c); }, add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); } },
    setAttribute(k, v) { (this._attrs = this._attrs || {})[k] = String(v); }, getAttribute(k) { return (this._attrs || {})[k]; }, removeAttribute(k) { delete (this._attrs || {})[k]; },
    addEventListener() {}, removeEventListener() {},
    appendChild(c) { this.children.push(c); return c; }, append(...cs) { this.children.push(...cs); }, remove() {},
    focus() {}, blur() {}, click() {}, select() {}, scrollIntoView() {},
    dispatchEvent() { return true; }, contains() { return false; },
  };
  return el;
}
globalThis.mkEl = mkEl;   // stub code içindeki WebGLRenderer / CSS2DRenderer kullanır
globalThis.__els = {};
const scaleBtns = [0, 1, 2, 3, 4].map(i => { const b = mkEl('button'); b.dataset.s = String(i); return b; });
const langBtns = ['en', 'tr'].map(l => { const b = mkEl('button'); b.dataset.l = l; return b; });
globalThis.document = {
  documentElement: mkEl('html'), body: mkEl('body'), title: '',
  getElementById: id => globalThis.__els[id] || (globalThis.__els[id] = mkEl()),
  createElement: t => mkEl(t),
  querySelectorAll: sel => {
    if (sel === '.scales button') return scaleBtns;
    if (sel === '.lang button') return langBtns;
    return [];
  },
};
globalThis.window = globalThis;
globalThis.innerWidth = 1600; globalThis.innerHeight = 900; globalThis.devicePixelRatio = 1;
globalThis.addEventListener = () => {};
globalThis.matchMedia = () => ({ matches: false });
const store = {};
globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } };
globalThis.location = { hash: '', search: '', pathname: '/index.html', href: 'http://localhost/index.html' };
globalThis.history = { replaceState() {} };
globalThis.fetch = () => Promise.reject(new Error('offline-stub'));

/* ---------- build runnable module ---------- */
let src = fs.readFileSync('dev/_check.mjs', 'utf8');
src = src.replace("import * as THREE from 'three';", THREE_STUB + '\nconst THREE = { Vector3, Matrix4, Float32BufferAttribute, BufferGeometry, Points, Mesh, Line, LineLoop, LineSegments, Group, Scene, PerspectiveCamera, ShaderMaterial, MeshBasicMaterial, LineBasicMaterial, SphereGeometry, IcosahedronGeometry, AdditiveBlending, DoubleSide, Clock, WebGLRenderer };');
src = src.replace("import {OrbitControls} from 'three/addons/controls/OrbitControls.js';", ORBIT_STUB);
src = src.replace("import {CSS2DRenderer, CSS2DObject} from 'three/addons/renderers/CSS2DRenderer.js';", CSS2D_STUB);
fs.writeFileSync('dev/_run.mjs', src);
await import('./_run.mjs');
// birkaç kare çalıştır
for (let i = 0; i < 3; i++) globalThis.__animLoop && globalThis.__animLoop();
const cw = globalThis.__cw;
console.log('RUN OK · known ids:', Object.keys(cw.OBJ).length, '· known pts:', cw.known, '· guess pts:', cw.guess, '· haze pts:', cw.haze, '· nodes:', cw.nodes, '· edges:', cw.edges);
console.log('labels:', cw.labels, '· far:', cw.far, '· sc:', cw.sc, '· voids:', cw.voids, '· tour ok:', cw.tourOk, '· records tour ok:', cw.tour2Ok, cw.tour2Missing.length ? '· missing: ' + cw.tour2Missing.join(', ') : '');
// Roman ilk görüntüleri: her img anahtarı ROMAN'da tanımlı mı, bilgi kartı kutusu doluyor mu
const romanObjs = Object.values(cw.OBJ).filter(o => o.img);
const romanBad = romanObjs.flatMap(o => o.img.filter(k => !cw.ROMAN[k]).map(k => o.id + ':' + k));
let romanFigs = 0;
for (const o of romanObjs) { if (globalThis.__els.iImg) globalThis.__els.iImg.children.length = 0; cw.romanRender({img: o.img}); romanFigs += globalThis.__els.iImg.children.length - 1; }
console.log('roman: objects', romanObjs.length, '· images', Object.keys(cw.ROMAN).length, '· figures rendered', romanFigs, '· bad keys:', romanBad.length ? romanBad.join(', ') : '—', '· roman tour ok:', cw.tour3Ok, cw.tour3Missing.length ? '· missing: ' + cw.tour3Missing.join(', ') : '');
// Roman turu (TOUR3): her durak etiketi bulunuyor, d mesafesinde görünür ve bilgi kartı açılıyor mu
{
  const must = (c, m) => { if (!c) throw new Error('TOUR3 test başarısız: ' + m); };
  must(cw.tour3Ok && cw.TOUR3.length === 4, 'eksik durak: ' + cw.tour3Missing.join(', '));
  globalThis.__els.info = globalThis.__els.info || mkEl('aside');
  globalThis.__els.info.hidden = true;
  cw.tourStart(3);
  for (let i = 0; i < cw.TOUR3.length; i++) {
    const s = cw.TOUR3[i], l = cw.findStop(s.q);
    must(l && l.info, `durak ${i + 1} etiketi/bilgisi yok: ${s.q}`);
    must(s.d >= l.rng[0] && s.d <= l.rng[1], `durak ${i + 1} (${s.q}) d=${s.d} görünürlük aralığı dışında [${l.rng}]`);
    if (s.q === 'NGC 1316 · Fırın A') {
      const l2 = cw.findStop('NGC 1317');
      must(l2 && s.d >= l2.rng[0] && s.d <= l2.rng[1], `durak ${i + 1} komşusu NGC 1317 d=${s.d} mesafesinde görünmüyor`);
    }
    globalThis.__els.info.hidden = true;
    cw.tourGo(i);
    must(!globalThis.__els.info.hidden, `durak ${i + 1} bilgi kartını açmadı`);
    must(!globalThis.__els.iImg.hidden, `durak ${i + 1} Roman görsellerini göstermedi`);
  }
  cw.tourEnd();
  must(!globalThis.__els.info.hidden, 'tur bitince bilgi kartı kapandı');
  globalThis.__els.info.hidden = true;
  cw.tourStart(1);
  must(globalThis.__els.info.hidden, 'TOUR1 bilgi kartını açmamalı');
  cw.tourEnd();
  console.log('roman tour: all', cw.TOUR3.length, 'stops visible at d and open info card (TOUR1 unchanged)');
}
console.log('DC(0.05) =', cw.DC(0.05).toFixed(1), 'Mpc · zOfD(DC(0.05)) =', cw.zOfD(cw.DC(0.05)).toFixed(4), '· TL(1090) =', cw.TL(1090).toFixed(5), 'Gyr');

/* ---------- 2MRS önbellek senaryoları (sahte caches + fetch) ---------- */
{
  const must = (c, m) => { if (!c) throw new Error('2MRS test başarısız: ' + m); };
  const store2 = new Map(), log = {put: 0, del: 0};
  globalThis.caches = { open: async () => ({
    match: async k => store2.has(k) ? new Response(store2.get(k)) : undefined,
    put: async (k, r) => { log.put++; store2.set(k, await r.text()); },
    delete: async k => { log.del++; return store2.delete(k); },
  }) };
  const KEY = 'https://vizier.cds.unistra.fr/viz-bin/asu-tsv?-source=J/ApJS/199/26/table3&-out.max=unlimited&-out=GLON,GLAT,Kcmag,cz&cz=200..40000&-out.form=%7C';
  const BAD = '<html><body>VizieR error</body></html>';
  const rows = ['GLON|GLAT|Kcmag|cz', 'deg|deg|mag|km/s', '------|-----|-----|-----'];
  for (let i = 0; i < 40500; i++) rows.push(' ' + (i % 360 + .27151).toFixed(5) + '| ' + ((i % 150) - 75 + .34017).toFixed(5) + '| 4.471|  ' + (563 + (i % 9000)));
  const GOOD = rows.join('\n');
  await new Promise(r => setTimeout(r, 20));   // açılışta başlayan yükleme bitsin

  // (i) bozuk önbellek + geçerli ağ
  store2.set(KEY, BAD); log.put = log.del = 0;
  globalThis.fetch = async () => ({ok: true, text: async () => GOOD});
  await cw.load2MRS();
  must(cw.real.n >= 40000, '(i) real.n=' + cw.real.n);
  must(log.del === 1, '(i) bozuk girdi silinmedi');
  must(store2.get(KEY) === GOOD, '(i) önbellekte geçerli gövde yok');
  console.log('2MRS (i) bozuk önbellek -> ağdan düzeldi: n=' + cw.real.n + ' · silinen=' + log.del + ' · yazılan=' + log.put);

  // (ii) boş önbellek + iki aynada da bozuk gövde
  store2.clear(); log.put = log.del = 0;
  let calls = 0;
  globalThis.fetch = async () => { calls++; return {ok: true, text: async () => BAD}; };
  await cw.load2MRS();
  must(cw.real.n === 0, '(ii) real dolu kaldı: ' + cw.real.n);
  must(log.put === 0 && store2.size === 0, '(ii) önbelleğe bozuk yazıldı');
  must(calls === 2, '(ii) iki ayna denenmedi: ' + calls);
  must(!/loaded/.test(globalThis.__els.realStatus.textContent), '(ii) durum ok görünüyor');
  console.log('2MRS (ii) iki ayna da bozuk -> fail: n=' + cw.real.n + ' · ayna denemesi=' + calls + ' · yazılan=' + log.put);
  delete globalThis.caches;
}
