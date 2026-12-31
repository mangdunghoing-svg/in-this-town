// 마을 사람: 블록 몸 + 바뀌는 얼굴(사람·장야즈·고등어·고양이…) + 머리·모자·소품
import { THREE, box, mesh, at, mat, glow, geo, canvasTex, clamp, ease, hash, live, fitText } from './kit.js';

/* ---------- 표정 (256 캔버스) ---------- */
function drawFace(x, e, mouth, blink, look, o) {
  x.lineCap = 'round'; x.lineJoin = 'round';
  const ey = 112, ex = 52, ink = o.ink || '#241a18';
  for (const s of [-1, 1]) {
    const cx = 128 + s * ex;
    if (o.blush !== false) { x.fillStyle = e === 'love' ? 'rgba(255,80,110,.55)' : 'rgba(244,120,110,.35)'; x.beginPath(); x.ellipse(cx + s * 22, 166, 20, 12, 0, 0, 7); x.fill(); }
    x.strokeStyle = x.fillStyle = ink; x.lineWidth = 9;
    if (e === 'love') { x.fillStyle = '#ff3f6c'; x.beginPath(); x.moveTo(cx, ey + 24); x.bezierCurveTo(cx - 40, ey - 6, cx - 20, ey - 34, cx, ey - 12); x.bezierCurveTo(cx + 20, ey - 34, cx + 40, ey - 6, cx, ey + 24); x.fill(); }
    else if (e === 'dizzy') { x.lineWidth = 8; x.beginPath(); x.moveTo(cx - 16, ey - 16); x.lineTo(cx + 16, ey + 16); x.moveTo(cx + 16, ey - 16); x.lineTo(cx - 16, ey + 16); x.stroke(); }
    else if (e === 'sleepy') { x.beginPath(); x.arc(cx, ey - 6, 18, Math.PI * .15, Math.PI * .85); x.stroke(); }
    else if (blink || e === 'joy') { x.beginPath(); if (e === 'joy') x.arc(cx, ey + 12, 18, Math.PI * 1.1, Math.PI * 1.9); else { x.moveTo(cx - 16, ey); x.lineTo(cx + 16, ey); } x.stroke(); }
    else if (e === 'shock') {
      x.fillStyle = '#fff'; x.beginPath(); x.ellipse(cx, ey, 28, 34, 0, 0, 7); x.fill(); x.lineWidth = 6; x.stroke();
      x.fillStyle = ink; x.beginPath(); x.arc(cx, ey, 9, 0, 7); x.fill();
    } else {
      const ry = e === 'angry' ? 18 : e === 'smug' ? 12 : 25;
      x.beginPath(); x.ellipse(cx + look * 8, ey + (e === 'smug' ? 4 : 0), 15, ry, 0, 0, 7); x.fill();
      x.fillStyle = '#fff'; x.beginPath(); x.arc(cx + look * 8 + 5, ey - ry * .4, 5.5, 0, 7); x.fill();
      if (e === 'smug') { x.strokeStyle = ink; x.lineWidth = 8; x.beginPath(); x.moveTo(cx - 20, ey - 10); x.lineTo(cx + 20, ey - 10); x.stroke(); }
      if (e === 'sad') { x.fillStyle = '#6cc7ff'; x.beginPath(); x.ellipse(cx + s * 12, ey + 40, 8, 12, 0, 0, 7); x.fill(); }
    }
    if (e !== 'love') {
      x.strokeStyle = ink; x.lineWidth = 9; x.beginPath();
      const b = { angry: [-36, 14], sad: [-46, -10], shock: [-60, 0], curious: [s > 0 ? -58 : -44, 0], smug: [s > 0 ? -48 : -36, 4] }[e] || [-46, 0];
      x.moveTo(cx - s * 20, ey + b[0] + b[1]); x.lineTo(cx + s * 20, ey + b[0] - b[1] * .6); x.stroke();
    }
  }
  const my = o.snout ? 200 : 186; x.strokeStyle = ink; x.lineWidth = 8;
  if (mouth > .15 || e === 'shock') {
    const h = e === 'shock' ? 24 : 6 + mouth * 22, w = e === 'shock' ? 18 : 24;
    x.fillStyle = '#6d2226'; x.beginPath(); x.ellipse(128, my, w, h, 0, 0, 7); x.fill();
    x.save(); x.clip(); x.fillStyle = '#ef7d7d'; x.beginPath(); x.ellipse(128, my + h, w * .8, h * .7, 0, 0, 7); x.fill(); x.restore(); x.lineWidth = 6; x.stroke();
  } else {
    x.beginPath();
    if (e === 'happy' || e === 'joy' || e === 'love') x.arc(128, my - 18, 28, .15 * Math.PI, .85 * Math.PI);
    else if (e === 'angry' || e === 'sad') x.arc(128, my + 20, 24, 1.2 * Math.PI, 1.8 * Math.PI);
    else if (e === 'smug') { x.moveTo(108, my); x.quadraticCurveTo(136, my + 10, 154, my - 12); }
    else { x.moveTo(112, my); x.lineTo(144, my); }
    x.stroke();
  }
  if (o.wrinkle) { x.strokeStyle = 'rgba(90,50,30,.4)'; x.lineWidth = 5; for (const s of [-1, 1]) { x.beginPath(); x.arc(128 + s * 26, 160, 26, s > 0 ? -.5 : 2.5, s > 0 ? .9 : 3.7); x.stroke(); } x.beginPath(); x.moveTo(96, 34); x.lineTo(160, 34); x.moveTo(104, 20); x.lineTo(152, 20); x.stroke(); }
  if (o.whisker) { x.strokeStyle = 'rgba(30,20,20,.6)'; x.lineWidth = 4; for (const s of [-1, 1]) for (const d of [-8, 8]) { x.beginPath(); x.moveTo(128 + s * 60, 172 + d * .4); x.lineTo(128 + s * 112, 168 + d * 1.6); x.stroke(); } }
}

/* 머리 모양: 블록마다 [w,h,d, x,y,z, rx,rz] */
const HAIR = {
  neat: ['#1b1a1e', [[1.32, .42, 1.24, 0, .5, -.02], [1.3, .75, .4, 0, .12, -.46], [.16, .5, .72, -.62, .2, -.1], [.16, .5, .72, .62, .2, -.1], [.5, .34, .22, -.42, .37, .53, -.1, .1], [.46, .3, .22, .02, .4, .56, -.1, -.12], [.42, .36, .22, .44, .37, .53, -.1, -.22]]],
  curly: ['#221d1c', [[1.3, .4, 1.2, 0, .52, -.04], [1.28, .6, .4, 0, .2, -.44], [.15, .36, .6, -.62, .28, -.14], [.15, .36, .6, .62, .28, -.14], [.4, .34, .4, -.42, .66, .36, .3, .4], [.42, .38, .4, -.04, .72, .4, .2, -.3], [.4, .34, .4, .38, .66, .36, .4, .3], [.44, .34, .44, -.3, .76, -.1, .3, .5], [.44, .34, .44, .3, .76, -.06, -.3, .3], [.3, .24, .24, -.2, .47, .56, .2, .5], [.3, .22, .24, .24, .48, .56, .2, -.4]]],
  bowl: ['#17161a', [[1.36, .46, 1.28, 0, .48, 0], [1.34, .85, .42, 0, .08, -.46], [.18, .62, .8, -.64, .14, -.04], [.18, .62, .8, .64, .14, -.04], [.3, .42, .2, -.48, .32, .57, 0, .04], [.28, .38, .2, -.2, .35, .59, 0, -.03], [.28, .42, .2, .08, .32, .59, 0, .05], [.42, .36, .2, .42, .34, .57, 0, -.06]]],
  shaggy: ['#34343b', [[1.42, .5, 1.32, 0, .54, 0], [1.4, .95, .44, 0, .08, -.48], [.22, .72, .8, -.66, .12, -.02], [.22, .72, .8, .66, .12, -.02], [.34, .5, .24, -.5, .27, .57, -.05, .16], [.26, .56, .22, -.24, .27, .6, -.05, .06], [.28, .5, .24, .02, .29, .6, -.05, -.1], [.28, .56, .22, .28, .26, .59, -.05, .08], [.3, .5, .24, .53, .27, .55, -.05, -.18], [.5, .3, .5, -.32, .78, .1, .2, .3], [.5, .3, .5, .3, .8, 0, -.2, -.25]]],
  short: ['#4a3324', [[1.28, .34, 1.18, 0, .5, -.02], [1.26, .5, .4, 0, .22, -.42]]],
  spiky: ['#2a1d18', [[1.3, .34, 1.2, 0, .5, -.02], [1.28, .6, .4, 0, .2, -.44], [.34, .6, .34, -.42, .78, .3, .3, .35], [.34, .66, .34, -.1, .84, .34, .3, .05], [.34, .6, .34, .26, .8, .3, .3, -.3], [.34, .56, .34, .46, .74, -.1, -.1, -.5], [.34, .6, .34, -.36, .8, -.1, -.1, .4], [.34, .6, .34, .06, .84, -.2, -.3, 0]]],
  long: ['#5a3520', [[1.34, .44, 1.24, 0, .5, 0], [1.36, 1.5, .4, 0, -.2, -.46], [.18, 1.3, .5, -.64, -.15, -.1], [.18, 1.3, .5, .64, -.15, -.1], [.62, .3, .2, -.32, .38, .54, 0, .16], [.62, .3, .2, .32, .38, .54, 0, -.16]]],
  pony: ['#3b2418', [[1.34, .42, 1.24, 0, .5, 0], [1.32, .7, .4, 0, .16, -.46], [.16, .5, .6, -.63, .2, -.1], [.16, .5, .6, .63, .2, -.1], [1.1, .26, .2, 0, .42, .54], [.3, .3, .3, 0, .62, -.68], [.42, 1.1, .36, 0, .06, -.9, .24]]],
  bun: ['#2a201d', [[1.34, .42, 1.24, 0, .5, 0], [1.32, .7, .4, 0, .16, -.46], [.16, .46, .6, -.63, .22, -.1], [.16, .46, .6, .63, .22, -.1], [.6, .52, .56, 0, .9, -.2]]],
  perm: ['#2d2523', Array.from({ length: 26 }, (_, i) => { const a = i / 26 * 6.283 * 3, y = .3 + (i / 26) * .62, r = .66 * Math.sqrt(1 - ((y - .3) / .74) ** 2) + .06; const x = Math.cos(a) * r, z = Math.sin(a) * r - .06; return z > .3 && y < .48 ? null : [.4, .38, .4, x, y, z, a, a * .7]; }).filter(Boolean).concat([[1.2, .5, .6, 0, .2, -.42]])],
  bald: ['#000', []],
};
export const HAIRS = Object.keys(HAIR);

const SPECIES = {
  duck: { skin: '#ffd21a', face: false }, fish: { skin: '#5f8fb4', face: false },
  cat: { skin: '#f3a953', whisker: true }, dog: { skin: '#d9a066', snout: true }, bear: { skin: '#8a5a38', snout: true },
  frog: { skin: '#6cc24a', eyesOnly: true }, robot: { skin: '#aab6c2', blush: false, ink: '#0b3d4a' }, ghost: { skin: '#f6f8ff' }, alien: { skin: '#8fe06a', blush: false },
};
export const LOOKS = ['human', ...Object.keys(SPECIES)];

const ears = {
  cat(h, m) { for (const s of [-1, 1]) { const e = at(mesh(geo.pyr, m, .3, .5, .22), s * .38, .74, 0); e.rotation.z = -s * .16; const i = at(mesh(geo.pyr, '#ffc6bd', .17, .3, .12), s * .38, .7, .09); i.rotation.z = -s * .16; h.add(e, i); } h.add(at(mesh(geo.sph, '#ff8f8f', .07, .05, .05), 0, -.17, .58)); },
  dog(h) { for (const s of [-1, 1]) { const e = at(box(.24, .7, .5, '#a56a35', .1), s * .7, .12, 0); e.rotation.z = s * .2; h.add(e); } h.add(at(box(.6, .36, .36, '#f4dcbd', .14, 2), 0, -.28, .62), at(mesh(geo.sph, '#2a1c18', .13, .1, .09), 0, -.13, .82)); },
  bear(h, m) { for (const s of [-1, 1]) h.add(at(mesh(geo.sph, m, .24, .24, .14), s * .46, .6, 0), at(mesh(geo.sph, '#c99a6a', .14, .14, .08), s * .46, .6, .1)); h.add(at(box(.56, .36, .3, '#e2bd93', .14, 2), 0, -.26, .6), at(mesh(geo.sph, '#2a1c18', .12, .09, .08), 0, -.13, .77)); },
  frog(h, m) { for (const s of [-1, 1]) { h.add(at(mesh(geo.sph, m, .27), s * .36, .56, .2), at(mesh(geo.sph, '#ffffff', .2), s * .36, .6, .32), at(mesh(geo.sph, '#16161a', .1), s * .36, .61, .47)); } },
  robot(h) { h.add(at(box(.08, .4, .08, '#6d7a86', 0), 0, .72, 0), at(mesh(geo.sph, glow('#ff5a4a'), .13), 0, .96, 0)); for (const s of [-1, 1]) h.add(at(mesh(geo.cyl, '#6d7a86', .18, .16, .18), s * .66, 0, 0)).children.at(-1).rotation.z = Math.PI / 2; h.add(at(box(1.02, .98, .06, '#d6f4ff', .1), 0, -.08, .53)); },
  alien(h, m) { for (const s of [-1, 1]) { const a = at(box(.06, .5, .06, m, 0), s * .26, .74, 0); a.rotation.z = -s * .3; h.add(a, at(mesh(geo.sph, m, .12), s * .34, 1.0, 0)); } },
  ghost() { },
  fish(h, m) {
    const lip = mat('#f2a09a'); h.add(at(mesh(geo.sph, '#dfe9ee', .6, .34, .5), 0, -.3, .3), at(mesh(geo.sph, lip, .2, .1, .16), 0, -.12, .78), at(mesh(geo.sph, m, .5, .42, .42), 0, .02, .42));
    for (const s of [-1, 1]) { h.add(at(mesh(geo.sph, '#ffffff', .19, .21, .12), s * .45, .16, .54), at(mesh(geo.sph, '#15131c', .1, .12, .08), s * .46, .16, .62)); const f = at(mesh(geo.cone, '#3f6f96', .28, .6, .08), s * .84, -.1, -.1); f.rotation.z = s * 1.9; h.add(f); }
    const d = at(mesh(geo.cone, '#3f6f96', .12, .7, .5), 0, .74, -.08); d.rotation.x = -.5; h.add(d); for (let i = 0; i < 5; i++) { const b = at(box(.1, .06, .9, '#33607f', .02), (i - 2) * .22, .56, .0); b.rotation.y = .3; h.add(b); }
  },
};
const HATS = {
  cap: (h, c, m) => h.add(at(box(1.4, .5, 1.34, m, .2, 2), 0, .62, -.02), at(box(1.16, .1, .62, m, .05), 0, .44, .86), at(mesh(geo.sph, c, .08), 0, .9, 0)),
  straw: h => h.add(at(mesh(geo.cyl, '#e8c66a', 1.15, .08, 1.15), 0, .56, 0), at(mesh(geo.cyl, '#edd07e', .64, .5, .64), 0, .82, 0), at(mesh(geo.cyl, '#c84a3a', .655, .14, .655), 0, .66, 0)),
  crown: h => { h.add(at(mesh(new THREE.CylinderGeometry(.62, .58, .34, 8, 1, true), mat('#ffcf2e', { side: 2, emissive: '#8a5a00' })), 0, .74, 0)); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; h.add(at(mesh(geo.cone, mat('#ffcf2e', { emissive: '#8a5a00' }), .16, .3, .1), Math.cos(a) * .6, 1.0, Math.sin(a) * .6), at(mesh(geo.sph, ['#ff4a5a', '#4ab0ff'][i % 2], .07), Math.cos(a) * .63, .74, Math.sin(a) * .63)); } },
  police: h => h.add(at(box(1.34, .3, 1.26, '#1f3a73', .1), 0, .6, 0), at(box(1.6, .26, 1.5, '#274a90', .12), 0, .84, 0), at(box(1, .08, .5, '#15181f', .03), 0, .48, .82), at(mesh(geo.sph, '#ffd65a', .14, .16, .06), 0, .72, .7)),
  chef: h => h.add(at(mesh(geo.cyl, '#ffffff', .62, .5, .62), 0, .8, 0), at(mesh(geo.sph, '#ffffff', .78, .44, .78), 0, 1.16, 0)),
  party: h => { const c = at(mesh(geo.cone, '#ff5a8a', .42, 1, .42), 0, 1.06, 0); h.add(c, at(mesh(geo.sph, '#ffe14a', .14), 0, 1.58, 0)); },
  helmet: h => h.add(at(mesh(geo.sph, '#ffb020', .82, .62, .8), 0, .5, 0), at(mesh(geo.cyl, '#ffb020', .96, .08, .96), 0, .44, .06), at(box(.2, .2, 1.4, '#ffd070', .08), 0, .98, 0)),
};
export const HATNAMES = ['none', ...Object.keys(HATS)];

/* ---------- 손에 드는 소품: 손 위치(0,0,0)에서 앞(+z)·위(+y)로 뻗게 ---------- */
const flat = (w, h, tex) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: tex, side: 2 })); m.castShadow = true; return m; };
export const PROPS = {
  mic: g => { g.add(at(box(.13, .6, .13, '#2b2b33', .05), 0, .12, 0), at(mesh(geo.sph, '#c8ccd4', .19), 0, .5, 0)); },
  leek: g => { g.add(at(mesh(geo.cyl, '#f5f7e8', .1, .9, .1), 0, .2, 0)); for (let i = 0; i < 4; i++) { const l = at(box(.12, 1.1, .05, ['#4d9e3a', '#69b84c'][i % 2], .02), (i - 1.5) * .1, 1.1, 0); l.rotation.z = -(i - 1.5) * .18; g.add(l); } },
  broom: g => { g.add(at(box(.1, 2.6, .1, '#c98a4e', .03), 0, .1, 0), at(box(.76, .6, .24, '#e2b04a', .05), 0, -1.4, 0), at(box(.5, .16, .26, '#c84a3a', .04), 0, -1.06, 0)); },
  fish: g => { const b = at(mesh(geo.sph, '#4f86ad', .24, .7, .16), 0, .3, 0); const t = at(mesh(geo.cone, '#3f6f96', .3, .4, .08), 0, -.5, 0); g.add(b, at(mesh(geo.sph, '#e6eef2', .17, .6, .165), .06, .28, .02), t, at(mesh(geo.sph, '#fff', .07), 0, .72, .13), at(mesh(geo.sph, '#111', .035), 0, .73, .19)); },
  book: g => g.add(at(box(.7, .9, .14, '#3b6fd1', .03), 0, .3, .08), at(box(.64, .82, .16, '#fffdf2', .01), .03, .3, .08)),
  phone: g => g.add(at(box(.36, .68, .07, '#17181d', .05), 0, .3, .05), at(box(.3, .58, .02, glow('#8fd8ff'), 0), 0, .3, .095)),
  money: g => { for (let i = 0; i < 4; i++) { const b = at(box(.8, .42, .02, i % 2 ? '#7fd08a' : '#5dbb6c', 0), (i - 1.5) * .1, .32 + i * .03, .03 * i); b.rotation.z = -(i - 1.5) * .2; g.add(b, at(box(.24, .24, .03, '#dff7e0', 0), (i - 1.5) * .1, .32 + i * .03, .03 * i)); } },
  flag: g => g.add(at(box(.08, 2.2, .08, '#e9e2d0', .02), 0, .7, 0), at(box(1.1, .7, .04, '#e8432e', .02), .56, 1.4, 0)),
  umbrella: g => { const c = at(mesh(new THREE.ConeGeometry(1.2, .6, 8, 1, true), mat('#e8432e', { side: 2, flatShading: true })), 0, 2.1, 0); g.add(at(box(.07, 2.3, .07, '#444a55', 0), 0, .9, 0), c); },
  guitar: g => { const q = new THREE.Group(); q.add(at(mesh(geo.sph, '#d9793a', .5, .5, .14), 0, -.3, 0), at(mesh(geo.sph, '#d9793a', .38, .38, .14), 0, .18, 0), at(mesh(geo.cyl, '#3a2216', .15, .3, .15), 0, -.1, .02), at(box(.14, 1.3, .1, '#5a3520', .02), 0, 1, 0), at(box(.24, .3, .1, '#3a2216', .03), 0, 1.7, 0)); q.children[2].rotation.x = Math.PI / 2; q.rotation.z = 1.0; q.position.set(.5, .1, .2); g.add(q); },
  food: g => { g.add(at(mesh(new THREE.CylinderGeometry(.46, .3, .34, 20), '#ffffff'), 0, .2, .1), at(mesh(geo.cyl, '#f0b429', .4, .06, .4), 0, .36, .1)); for (let i = 0; i < 6; i++) g.add(at(box(.1, .1, .4, i % 2 ? '#e4572e' : '#ffe08a', .04), Math.cos(i) * .2, .44, .1 + Math.sin(i) * .2, i)); },
  megaphone: g => { const c = at(mesh(new THREE.CylinderGeometry(.46, .14, .8, 20, 1, true), mat('#ffffff', { side: 2 })), 0, .3, .4); c.rotation.x = Math.PI / 2; const r = at(mesh(new THREE.TorusGeometry(.46, .05, 8, 24), '#e8432e'), 0, .3, .8); g.add(c, r, at(box(.14, .4, .14, '#e8432e', .04), 0, 0, .1)); },
  trophy: g => g.add(at(mesh(new THREE.CylinderGeometry(.36, .16, .6, 16), mat('#ffcf2e', { emissive: '#7a5200' })), 0, .6, 0), at(mesh(geo.cyl, '#ffcf2e', .08, .3, .08), 0, .2, 0), at(box(.44, .2, .44, '#5a3520', .03), 0, .02, 0)),
  sign: (g, text) => { const t = canvasTex(512, 340, (x, w, h) => { x.fillStyle = '#fffdf4'; x.fillRect(0, 0, w, h); x.strokeStyle = '#e8432e'; x.lineWidth = 16; x.strokeRect(12, 12, w - 24, h - 24); fitText(x, text || '!', w / 2, h / 2 + 6, w - 70, h - 60, { color: '#241a18', max: 170 }); }); const p = at(flat(1.7, 1.13, t), 0, 1.9, .06); g.add(at(box(.09, 2.2, .09, '#c98a4e', .02), 0, .6, 0), p, at(box(1.74, 1.17, .05, '#c98a4e', .02), 0, 1.9, .02)); },
  camera: g => { const l = at(mesh(geo.cyl, '#15161a', .2, .3, .2), 0, .28, .3); l.rotation.x = Math.PI / 2; g.add(at(box(.76, .5, .3, '#30323a', .06), 0, .28, .06), l, at(box(.2, .12, .2, '#e8432e', .03), .22, .58, .06)); },
  box: g => g.add(at(box(1.2, .9, .9, '#c99a5c', .04), 0, .3, .4), at(box(.2, .92, .92, '#e6c68f', 0), 0, .3, .4)),
  ball: g => g.add(at(mesh(geo.sph, '#ff7a2e', .36), 0, .3, .16)),
  flower: g => { for (let i = 0; i < 5; i++) { const a = (i - 2) * .22; const s = at(box(.05, .7, .05, '#3c8a34', 0), a * .6, .3, 0); s.rotation.z = -a; g.add(s, at(mesh(geo.ico, ['#ff6f91', '#ffd84a', '#ffffff', '#ff9bd0', '#b58bff'][i], .17), a * 1.3, .74 - Math.abs(a) * .3, .04)); } g.add(at(mesh(geo.cone, '#fff2dc', .3, .5, .2), 0, .1, 0)); g.children.at(-1).rotation.x = Math.PI; },
  sword: g => g.add(at(box(.16, 1.5, .06, '#dfe6ee', .02), 0, .9, 0), at(box(.5, .1, .14, '#ffcf2e', .02), 0, .14, 0), at(box(.12, .34, .12, '#5a3520', .02), 0, -.06, 0)),
};
export const PROPNAMES = ['none', ...Object.keys(PROPS)];

const KIND = { boy: [.94, '#f2c19c', 'bowl'], girl: [.92, '#f6cdaf', 'pony'], man: [1.04, '#ecb791', 'neat'], woman: [1, '#f6cdaf', 'long'], grandpa: [.98, '#e8b48f', 'short'], grandma: [.92, '#ecbd9b', 'perm'] };
export const KINDS = Object.keys(KIND);
const hex = (c, d) => /^#[0-9a-f]{6}$/i.test(c || '') ? c : d;

export function makePerson(o = {}) {
  const [size, skin0, hair0] = KIND[o.kind] || KIND.boy, old = /^grand/.test(o.kind || ''), seed = hash(o.name || 'x') % 97;
  const top = hex(o.top, ['#e8574a', '#3f7fd1', '#f0b429', '#4aa564', '#8a5ac2', '#ef7fae'][seed % 6]), bot = hex(o.bottom, ['#2f3a56', '#4b4f5c', '#6b4a35'][seed % 3]);
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); live(root);
  const base = new THREE.Color(skin0), skin = new THREE.MeshLambertMaterial({ color: base.clone() });
  body.add(at(box(1.2, 1.25, .66, top, .12, 2), 0, 1.72, 0), at(box(1.14, .3, .62, bot, .08), 0, 1.08, 0));
  const accent = '#' + new THREE.Color(top).lerp(new THREE.Color('#ffffff'), .72).getHexString();
  const st = seed % 4;
  if (o.sash) { const t = canvasTex(512, 96, (x, w, h) => { x.fillStyle = '#e8432e'; x.fillRect(0, 0, w, h); fitText(x, o.sash, w / 2, h / 2 + 4, w - 60, h - 10, { max: 84 }); }); const p = new THREE.Mesh(new THREE.PlaneGeometry(1.62, .3), new THREE.MeshLambertMaterial({ map: t })); p.position.set(0, 1.74, .345); p.rotation.z = -.68; body.add(p); }
  else if (st === 0) for (let i = 0; i < 3; i++) body.add(at(box(1.21, .1, .67, accent, .02), 0, 1.4 + i * .3, 0));
  else if (st === 1) body.add(at(box(.5, .34, .03, accent, .02), 0, 1.86, .33));
  else if (st === 2) body.add(at(box(.1, 1.2, .68, accent, .02), 0, 1.72, 0), at(mesh(geo.sph, accent, .05), .2, 1.9, .34));
  const legs = [], arms = [], hands = [];
  for (const s of [-1, 1]) {
    const l = new THREE.Group(); l.position.set(s * .29, 1.08, 0);
    if (o.kind === 'girl' || (o.kind === 'woman' && seed % 2)) l.add(at(box(.6, .5, .72, bot, .08), 0, -.2, 0), at(box(.38, .6, .4, skin, .06), 0, -.62, 0)); else l.add(at(box(.52, .92, .56, bot, .07), 0, -.46, 0));
    l.add(at(box(.48, .22, .68, old ? '#5a4a3f' : '#f4f4f4', .08), 0, -.97, .07)); legs.push(l); body.add(l);
    const a = new THREE.Group(); a.position.set(s * .8, 2.2, 0);
    a.add(at(box(.44, .62, .5, top, .1, 2), 0, -.22, 0), at(box(.36, .6, .4, st === 3 || old ? top : skin, .09), 0, -.72, 0), at(box(.36, .26, .4, skin, .11, 2), 0, -1.08, 0));
    const h = new THREE.Group(); h.position.set(0, -1.12, .05); h.rotation.x = Math.PI / 2; a.add(h); hands.push(h); arms.push(a); body.add(a);
  }
  const head = new THREE.Group(); head.position.set(0, 2.38, 0); body.add(head);
  const hc = new THREE.Group(); hc.position.y = .56; head.add(hc);
  const skull = box(1.2, 1.1, 1.1, skin, .2, 3); hc.add(skull);
  const human = new THREE.Group(); hc.add(human); for (const s of [-1, 1]) human.add(at(box(.14, .28, .24, skin, .06), s * .64, -.08, 0));
  const [hcol, hb] = HAIR[HAIR[o.hair] ? o.hair : hair0], hm = mat(hex(o.hairColor, old ? '#d9d9dc' : hcol));
  const hairG = new THREE.Group(), bangs = new THREE.Group(), under = ['cap', 'straw', 'police', 'chef', 'helmet'].includes(o.hat); hc.add(hairG); hairG.add(bangs); for (const [w, hh, d, x, y, z, rx = 0, rz = 0] of hb) { if (under && y + hh / 2 > .84) continue; const m = at(box(w, hh, d, hm, .1), x, y, z); m.rotation.set(rx, 0, rz); (z > .5 ? bangs : hairG).add(m); }
  if (o.kind === 'grandpa') human.add(at(box(.5, .12, .1, '#e9e9ec', .04), 0, -.26, .57));
  const ft = canvasTex(256, 256), face = new THREE.Mesh(new THREE.PlaneGeometry(1.04, 1.04), new THREE.MeshBasicMaterial({ map: ft, transparent: true, depthWrite: false, toneMapped: false }));
  face.position.set(0, -.1, .556); face.renderOrder = 2; hc.add(face);
  let glasses;
  if (o.glasses) { glasses = new THREE.Group(); const gm = mat('#2b2d33'); for (const s of [-1, 1]) { glasses.add(at(new THREE.Mesh(new THREE.TorusGeometry(.2, .026, 8, 28), gm), s * .225, -.03, .6), at(box(.03, .03, .6, gm, 0), s * .6, 0, .3), at(box(.2, .03, .03, gm, 0), s * .51, 0, .59)); } glasses.add(at(box(.08, .03, .03, gm, 0), 0, -.02, .61)); hc.add(glasses); }
  const hatG = new THREE.Group(); hc.add(hatG); if (HATS[o.hat]) { HATS[o.hat](hatG, accent, top); hatG.position.y = hb.length ? .06 : 0; }
  /* 장야즈 얼굴 */
  const duck = new THREE.Group(); hc.add(duck); const or = mat('#ff7a12'), blk = mat('#15131c');
  const up = mesh(geo.sph, or, .47, .17, .4); up.position.set(0, -.13, .64); up.rotation.x = .12; const bump = mesh(geo.sph, or, .24, .16, .26); bump.position.set(0, -.02, .62);
  const low = new THREE.Group(); low.position.set(0, -.22, .5); const lm = mesh(geo.sph, '#f2540c', .38, .12, .34); lm.position.set(0, -.03, .12); low.add(lm); duck.add(up, bump, low);
  const deyes = [], brows = []; for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(s * .33, .1, .55); g.add(mesh(geo.sph, blk, .1, .115, .07), at(mesh(geo.sph, glow('#ffffff'), .03, .03, .02, false), .03, .045, .065)); deyes.push(g); const b = at(box(.22, .05, .05, '#6b4a00', .02), s * .33, .3, .57); brows.push(b); duck.add(g, b); }
  const tuft = new THREE.Group(); tuft.position.set(0, hb.length ? .78 : .5, .05); for (let i = 0; i < 5; i++) { const c = mesh(geo.cone, '#fff1b0', .1, .5, .1); c.position.set((i - 2) * .09, .2, (i % 2) * .07); c.rotation.z = -(i - 2) * .28; tuft.add(c); } duck.add(tuft);
  /* 그 밖의 얼굴 */
  const extra = {}; const need = k => { if (k === 'human' || k === 'duck' || extra[k]) return extra[k]; const g = extra[k] = new THREE.Group(); ears[k](g, skin); hc.add(g); return g; };
  let props = {}, held = null; const hold = (name, text) => { const k = name === 'none' || !PROPS[name] ? null : name + (text || ''); if (k === held) return; if (held && props[held]) props[held].visible = false; held = k; if (!k) return; if (!props[k]) { const g = props[k] = new THREE.Group(); PROPS[name](g, text); hands[1].add(g); } props[k].visible = true; };
  let look = 'human', key = '';
  return {
    root, body, head, hands, o, seed, size, height: 3.62 * size,
    pose(p = {}) {
      const { x = 0, y = 0, z = 0, ry = 0, walk = null, amp = .7, sit = 0, bob = 0, hx = 0, hy = 0, hz = 0, al, ar, lean = 0, roll = 0, expr = 'normal', mouth = 0, blink = false, look: gaze = 0, as = 'human', morph = 1, t = 0, s = 1, sy = 1, prop = 'none', text = '', visible = true } = p;
      root.visible = visible; if (!visible) return; root.position.set(x, y, z); root.rotation.set(0, ry, 0);
      const w = walk == null ? 0 : Math.sin(walk) * amp, br = Math.sin(t * 2.4 + seed) * .012;
      body.position.y = bob + (walk == null ? 0 : Math.abs(Math.cos(walk)) * .09 * amp) - sit * .34; body.rotation.set(lean, 0, roll);
      legs[0].rotation.x = w - sit * 1.5; legs[1].rotation.x = -w - sit * 1.5;
      const A = (a, v, i, s0) => a.rotation.set(v ? v[0] : (i ? w : -w) * .9 + br * 2, 0, v ? v[1] : s0 * .07);
      A(arms[0], al, 0, -1); A(arms[1], ar || (prop !== 'none' ? [prop === 'broom' ? -.5 : -1.15, .12] : null), 1, 1); hold(prop, text);
      head.rotation.set(hx, hy, hz); head.position.y = 2.38 + br;
      const pop = morph < 1 ? 1 + Math.sin(clamp(morph) * Math.PI) * .34 : 1; hc.scale.set(pop, Math.max(.75, 2 - pop), pop); hc.position.y = .56 * hc.scale.y; root.scale.set(size * s, size * s * sy, size * s);
      if (as !== look || !key) { look = as; for (const k in extra) extra[k].visible = false; const g = need(as); if (g) g.visible = true; const h = as === 'human'; human.visible = h; hairG.visible = h || as === 'duck' || as === 'ghost'; bangs.position.set(0, as === 'duck' ? .24 : 0, as === 'duck' ? -.06 : 0); duck.visible = as === 'duck'; skin.color.set(h ? skin0 : SPECIES[as].skin); skin.emissive.set(as === 'duck' ? '#3d2c00' : '#000000'); face.visible = h || SPECIES[as].face !== false; hatG.visible = true; if (glasses) { glasses.visible = h || as === 'duck'; glasses.position.set(0, h ? 0 : .13, h ? 0 : .03); } key = '?'; }
      if (as === 'duck') {
        low.rotation.x = .1 + mouth * .55; tuft.rotation.z = Math.sin(t * 7 + seed) * .12;
        const sq = blink || expr === 'joy' || expr === 'sleepy' ? .18 : expr === 'angry' ? .7 : 1, big = expr === 'shock' ? 1.7 : 1; deyes.forEach(g => g.scale.set(big, sq * big, 1)); const bz = { angry: -.5, sad: .45, shock: 0, curious: .2, smug: -.25 }[expr]; brows.forEach((b, i) => { b.visible = bz != null; b.rotation.z = (i ? -1 : 1) * (bz || 0); b.position.y = expr === 'shock' ? .4 : .28; });
      } else if (face.visible) {
        const m = Math.round(mouth * 4) / 4, so = { ...(SPECIES[as] || {}), wrinkle: old && as === 'human' }, kk = [as, expr, m, blink, gaze].join();
        if (kk !== key) { key = kk; ft.redraw(c => { if (so.eyesOnly) { c.save(); c.beginPath(); c.rect(0, 150, 256, 106); c.clip(); } drawFace(c, expr, m, blink, gaze, so); if (so.eyesOnly) c.restore(); }); }
      }
    },
    dispose() { ft.dispose(); face.material.dispose(); skin.dispose(); root.removeFromParent(); }
  };
}

/** 변신·등장 때 터지는 연기 */
export function makePuff(scene, n = 14) {
  const ms = []; let q = 1; const r = () => (q = q * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) { const m = live(new THREE.Mesh(geo.ico, new THREE.MeshLambertMaterial({ color: i % 3 ? '#fff6d0' : '#ffd84a', emissive: '#77642a' }))); m.visible = false; scene.add(m); const a = i / n * 18.85; m.userData.d = [Math.cos(a) * (.7 + r()), r() * 2 - .7, Math.sin(a) * (.7 + r()), .22 + r() * .25]; ms.push(m); }
  return (x, y, z, age, s = 1) => { for (const m of ms) { m.visible = age >= 0 && age < .55; if (!m.visible) continue; const k = 1 - (1 - age / .55) ** 3, d = m.userData.d; m.position.set(x + d[0] * k * 1.25 * s, y + d[1] * k * s, z + d[2] * k * 1.1 * s); m.scale.setScalar(d[3] * s * (.6 + k * .8) * (1 - (age / .55) ** 2.5)); } };
}
