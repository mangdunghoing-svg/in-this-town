// 3D 부품 상자: 재질, 둥근 상자, 캔버스 그림, 합치기
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export { THREE };
export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const ease = k => { k = clamp(k); return k * k * (3 - 2 * k); };
export const outCubic = k => 1 - (1 - clamp(k)) ** 3;
export const outBack = k => { k = clamp(k); const c = 1.9; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; };
export function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const hash = s => { let h = 7; for (const c of String(s)) h = Math.imul(h, 31) + c.codePointAt(0) | 0; return h >>> 0; };
const mats = new Map();
export function mat(c, o) { const k = c + JSON.stringify(o || 0); if (!mats.has(k)) mats.set(k, new THREE.MeshLambertMaterial({ color: c, ...o })); return mats.get(k); }
export const glow = c => mat(c, { emissive: c, emissiveIntensity: 1 });
const geos = new Map();
export function box(w, h, d, c, r = .06, seg = 1) {
  const k = [w, h, d, r, seg].join();
  if (!geos.has(k)) geos.set(k, r ? new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d));
  return shade(new THREE.Mesh(geos.get(k), c.isMaterial ? c : mat(c)));
}
export function shade(m) { m.castShadow = m.receiveShadow = true; return m; }
export function at(m, x, y, z, ry = 0) { m.position.set(x, y, z); if (ry) m.rotation.y = ry; return m; }
export const geo = {
  ico: new THREE.IcosahedronGeometry(1, 1), sph: new THREE.SphereGeometry(1, 20, 14), cone: new THREE.ConeGeometry(1, 1, 8),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 24), cyl6: new THREE.CylinderGeometry(.8, 1, 1, 7), pyr: new THREE.ConeGeometry(1, 1, 4), plane: new THREE.PlaneGeometry(1, 1)
};
export function mesh(g, c, sx = 1, sy = sx, sz = sx, sh = true) { const m = new THREE.Mesh(g, c.isMaterial ? c : mat(c)); m.scale.set(sx, sy, sz); if (sh) shade(m); return m; }
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw?.(x, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  t.redraw = f => { x.clearRect(0, 0, w, h); f(x, w, h); t.needsUpdate = true; }; return t;
}
/** 글자를 상자 크기에 맞춰 여러 줄로 그린다 */
export function fitText(x, text, cx, cy, w, h, { font = '"Black Han Sans"', color = '#fff', max = 200, stroke, sw = 0, lh = 1.12 } = {}) {
  const words = String(text).split(/\s+/); let size = max, lines;
  for (; size > 14; size -= 4) {
    x.font = `${size}px ${font}, sans-serif`; lines = []; let cur = '';
    for (const wd of words) { const n = cur ? cur + ' ' + wd : wd; if (x.measureText(n).width > w && cur) { lines.push(cur); cur = wd; } else cur = n; }
    lines.push(cur); if (lines.length * size * lh <= h && lines.every(l => x.measureText(l).width <= w)) break;
  }
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  lines.forEach((l, i) => { const y = cy + (i - (lines.length - 1) / 2) * size * lh; if (stroke) { x.strokeStyle = stroke; x.lineWidth = sw || size * .16; x.strokeText(l, cx, y); } x.fillStyle = color; x.fillText(l, cx, y); });
  return size;
}
/** 움직이지 않는 물체를 재질별로 하나로 합쳐 휴대폰에서도 빠르게 그린다. userData.live 가 있으면 건너뛴다 */
export function bake(g) {
  g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), by = new Map(), gone = [];
  (function walk(o) {
    if (o.userData.live) return;
    if (o.isMesh && !o.isInstancedMesh) { const k = o.material.uuid + o.castShadow + o.receiveShadow + o.renderOrder; if (!by.has(k)) by.set(k, { m: o, list: [] }); by.get(k).list.push(o); gone.push(o); }
    o.children.forEach(walk);
  })(g);
  for (const { m, list } of by.values()) {
    const gs = list.map(o => { const q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); for (const a of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(a)) q.deleteAttribute(a); q.applyMatrix4(o.matrixWorld.clone().premultiply(inv)); return q; });
    const all = mergeGeometries(gs); gs.forEach(q => q.dispose()); if (!all) continue;
    const n = new THREE.Mesh(all, m.material); n.castShadow = m.castShadow; n.receiveShadow = m.receiveShadow; n.renderOrder = m.renderOrder; n.userData.own = true; g.add(n); list.forEach(o => o.removeFromParent());
  }
  return g;
}
export const live = o => { o.userData.live = true; return o; };
