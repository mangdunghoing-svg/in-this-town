// 마을의 12곳. 가운데 반지름 6 정도는 배우 자리로 비워 둔다. 글자판(board)은 배우 머리 위 뒤쪽에 놓는다
import { THREE, TAU, box, mesh, at, mat, glow, geo, canvasTex, rng, shade, fitText, bake, live } from './kit.js';
const L = (c, o) => new THREE.MeshLambertMaterial({ color: c, ...o });
const flatIco = c => mat(c, { flatShading: true });

function tree(k, c = '#4fae3f', c2 = '#68c94c') { const g = new THREE.Group(); g.add(at(box(.5, 2, .5, '#8a5a35', .08), 0, 1, 0), at(mesh(geo.ico, flatIco(c), 1.7, 1.5, 1.7), 0, 2.9, 0), at(mesh(geo.ico, flatIco(c2), 1.2, 1.1, 1.2), .5, 4, .2), at(mesh(geo.ico, flatIco(c2), .9), -1, 3.4, .6)); g.scale.setScalar(k); return g; }
function pine(k, r) { const g = new THREE.Group(); g.add(at(box(.5, 3, .5, '#6b4529', .08), 0, 1.5, 0)); const cs = ['#1f5e3a', '#27704a', '#2f8453']; for (let i = 0; i < 4; i++) { const c = at(mesh(geo.cone, flatIco(cs[i % 3]), 2.3 - i * .48, 2.5, 2.3 - i * .48), 0, 3 + i * 1.5, 0); c.rotation.y = r * 6 + i; g.add(c); } g.scale.setScalar(k); return g; }
function lamp(E) { const g = new THREE.Group(); g.add(at(box(.18, 4, .18, '#39414f', .04), 0, 2, 0), at(box(.6, .16, .6, '#39414f', .04), 0, 4.72, 0)); const b = at(mesh(geo.sph, E.bulb, .32), 0, 4.35, 0); b.castShadow = false; g.add(b); return g; }
function house(E, c, roof, w = 5, h = 4, d = 5) {
  const g = new THREE.Group(); g.add(at(box(w, h, d, c, .06), 0, h / 2, 0), at(box(w + .3, .4, d + .3, '#cfc6b8', .05), 0, .2, 0));
  const s = new THREE.Shape(); s.moveTo(-w / 2 - .5, 0); s.lineTo(w / 2 + .5, 0); s.lineTo(0, w * .52); s.closePath();
  g.add(at(shade(new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: d + .9, bevelEnabled: false }), flatIco(roof))), 0, h, -d / 2 - .45), at(box(.7, 1.6, .7, '#a8644c', .04), w * .28, h + w * .42, -d * .2));
  g.add(at(box(1.2, 2.2, .2, '#7a4a2c', .05), 0, 1.3, d / 2 + .02), at(mesh(geo.sph, '#ffd65a', .08), .38, 1.3, d / 2 + .16));
  for (const x of [-w * .32, w * .32]) { const y = h * .6; g.add(at(box(1.15, 1.25, .14, '#fffaf0', .04), x, y, d / 2 + .02), at(box(.92, 1.02, .16, E.win, .03), x, y, d / 2 + .04), at(box(.07, 1.02, .18, '#fffaf0', 0), x, y, d / 2 + .05), at(box(.92, .07, .18, '#fffaf0', 0), x, y, d / 2 + .05), at(box(1.3, .2, .4, '#c96f4a', .04), x, y - .72, d / 2 + .15)); }
  return g;
}
const PAL = [['#ffb3a0', '#c9483b'], ['#ffe08a', '#4a78b8'], ['#a9dcf5', '#d9643f'], ['#c8e6a0', '#8a5aa8'], ['#f7c4dd', '#3f8f86'], ['#fff0cf', '#c9483b'], ['#b9c8f5', '#e08a2f']];
const ground = (E, c, r = 120) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 48), E.snowy(L(c))); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; return m; };
const hills = (g, c, zs = -85) => { for (const [x, z, sx] of [[-60, zs + 5, 34], [-15, zs - 10, 40], [40, zs, 36], [80, zs + 25, 30], [-88, zs + 35, 28]]) g.add(at(mesh(geo.sph, c, sx, sx * .42, sx * .7, false), x, -2, z)); };
const disc = (c, r, y, h = .1) => { const m = at(mesh(geo.cyl, c, r, h, r), 0, y, 0); m.castShadow = false; return m; };
const strip = (w, d, c, x, z, y = .02) => { const m = at(box(w, .06, d, c, 0), x, y, z); m.castShadow = false; return m; };
function flowers(g, r, n, d0, d1) { for (let i = 0; i < n; i++) { const a = r() * TAU, d = d0 + r() * (d1 - d0), x = Math.cos(a) * d, z = Math.sin(a) * d; if (z > 4 && Math.abs(x) < 4) continue; g.add(at(box(.07, .4, .07, '#3c8a34', 0), x, .2, z), at(mesh(geo.ico, ['#ff6f91', '#ffd84a', '#ffffff', '#b58bff'][i % 4], .16), x, .45, z)); } }

/** 글자판. 글자가 없으면 통째로 숨긴다 */
function board(g, w, h, x, y, z, { bg = '#0e6b47', fg = '#ffffff', frame = '#ffffff', post = '#8a929c', posts = 2, ry = 0, glowing = false, chalk = false, keep = false, legs = y } = {}) {
  const b = live(new THREE.Group()); b.position.set(x, y, z); b.rotation.y = ry; const W = 1024, H = Math.round(W * h / w), t = canvasTex(W, H);
  b.add(at(box(w + .3, h + .3, .18, chalk ? '#a0703f' : frame, .06), 0, 0, 0));
  const p = at(new THREE.Mesh(new THREE.PlaneGeometry(w, h), glowing ? new THREE.MeshBasicMaterial({ map: t, toneMapped: false }) : L('#ffffff', { map: t })), 0, 0, .1); p.receiveShadow = !glowing; b.add(p);
  for (let i = 0; i < posts; i++) b.add(at(box(.18, legs, .18, post, .03), posts === 1 ? 0 : (i ? 1 : -1) * w * .36, -h / 2 - legs / 2 + .05, -.08));
  g.add(b); let last;
  const draw = s => { if (s === last) return; last = s; b.visible = !!s || (keep && s !== null); t.redraw(c => { c.fillStyle = bg; c.fillRect(0, 0, W, H); if (chalk) { c.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < 14; i++) c.fillRect(i * 80, 60 + (i * 97) % (H - 120), 200, 26); } else if (!glowing) { c.strokeStyle = fg; c.lineWidth = 14; c.strokeRect(26, 26, W - 52, H - 52); } if (s) fitText(c, s, W / 2, H / 2 + 8, chalk ? W * .6 : W - 130, H - 110, { color: fg, max: 260 }); }); };
  draw(''); return draw;
}

const P = {
  /* 마을 입구: 초록 표지판과 마을 전경 */
  gate(E) {
    const g = new THREE.Group(), r = rng(5); g.add(ground(E, '#7cc654'), strip(6.4, 90, '#5b6069', 0, 0), strip(.22, 90, '#ffd23f', 0, 0, .04)); for (const s of [-1, 1]) g.add(strip(.16, 90, '#f3f5f7', s * 2.9, 0, .04), strip(1.4, 90, '#cbb78f', s * 4, 0));
    [[-9, -11, .5], [9.5, -12, -.5], [-7.2, -20, .3], [7.4, -21, -.3], [-13, -25, .4], [13, -25, -.4], [-6, -31, .1], [6.5, -32, -.1]].forEach(([x, z, a], i) => { const c = PAL[i % 7]; g.add(at(house(E, c[0], c[1], 5, 4 + i % 2, 5), x, 0, z, a)); });
    [[-6.8, -5, 1], [7.4, -4, 1.1], [-12, -2, 1.3], [12, -3, 1.3], [-8, 6, 1.2], [8.4, 7, 1.1], [-16, -14, 1.5], [17, -15, 1.5]].forEach(([x, z, k]) => g.add(at(tree(k), x, 0, z, r() * 6)));
    const st = at(mesh(geo.ico, flatIco('#a7adb0'), 1.2, 1.7, .6), -4.9, 1.2, -1.6); g.add(st, at(lamp(E), 5, 0, -2.4)); flowers(g, r, 40, 6.5, 14); hills(g, '#5fae52');
    return { g, board: board(g, 5.2, 2.5, 0, 5.9, -4, { keep: true }) };
  },
  /* 마을 광장: 시계탑과 분수 */
  square(E) {
    const g = new THREE.Group(), r = rng(11); g.add(ground(E, '#77c552'), disc('#e3d3b4', 11, .03), disc('#d1bd99', 7.6, .05), disc('#e9dcc2', 7.2, .06), strip(5, 60, '#dccaa8', 0, 38), strip(70, 4.4, '#dccaa8', 0, 2, .015));
    const tw = new THREE.Group(); tw.position.set(0, 0, -11); tw.add(at(box(5, 1, 5, '#b9a98f', .1), 0, .5, 0), at(box(3.8, 11, 3.8, '#f0dfc0', .08), 0, 6, 0), at(box(4.3, .5, 4.3, '#b5764e', .08), 0, 11.4, 0), at(box(4.4, 4.4, 4.4, '#f7ead0', .1), 0, 13.7, 0), at(box(4.9, .5, 4.9, '#b5764e', .08), 0, 16, 0));
    const rf = at(mesh(geo.pyr, flatIco('#d9543f'), 3.9, 4.2, 3.9), 0, 18.3, 0, Math.PI / 4); tw.add(rf, at(box(1.5, 2.8, .3, '#7a4a2c', .1), 0, 2.2, 1.9)); const cf = at(mesh(geo.cyl, mat('#fffdf2', { emissive: '#6a5a30' }), 1.85, .16, 1.85), 0, 13.7, 2.22); cf.rotation.x = Math.PI / 2; tw.add(cf, at(mesh(new THREE.TorusGeometry(1.88, .14, 8, 40), '#8a5232'), 0, 13.7, 2.28));
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, b = at(box(i % 3 ? .09 : .16, i % 3 ? .24 : .42, .05, '#3a2a22', 0), Math.sin(a) * 1.5, 13.7 + Math.cos(a) * 1.5, 2.34); b.rotation.z = -a; tw.add(b); }
    const hand = (l, w, c, z) => { const p = live(new THREE.Group()); p.position.set(0, 13.7, z); p.add(at(box(w, l, .06, c, 0), 0, l / 2 - .1, 0)); tw.add(p); return p; }; const hH = hand(.95, .19, '#2b1e1a', 2.4), mH = hand(1.4, .12, '#d33a2c', 2.46); g.add(tw);
    [[-13, -8, .45], [13, -8, -.45], [-15.5, 3, 1.2], [15.5, 3, -1.2], [-7.6, -17, .15], [7.6, -17, -.15], [-21, -17, .4], [21, -17, -.4], [0, -27, 0], [-13, -27, .1], [13, -27, -.1]].forEach(([x, z, a], i) => { const c = PAL[i % 7]; g.add(at(house(E, c[0], c[1], 5 + (i % 3) * .5, 4 + (i % 2) * 1.3, 5), x, 0, z, a)); });
    [[-6.4, -7.5, .9], [6.4, -7.5, 1], [-11, 8.6, 1.1], [11, 8.6, .9], [-18, -4, 1.3], [18, -4, 1.2], [-22, 8, 1.3], [22, 8, 1.3], [-17, -23, 1.5], [17, -23, 1.5], [28, -10, 1.7], [-28, -10, 1.7]].forEach(([x, z, k]) => g.add(at(tree(k), x, 0, z, r() * 6)));
    for (const [x, z] of [[-5.2, -3.6], [5.2, -3.6], [-7.4, 4.6], [7.4, 4.6]]) g.add(at(lamp(E), x, 0, z)); flowers(g, r, 26, 11.6, 19); hills(g, '#5fae52');
    return { g, board: board(g, 4.8, 2.3, 0, 5.7, -4.6, { bg: '#fffaf0', fg: '#e8432e', frame: '#c98a4e', post: '#8a5a35' }), clock(h) { hH.rotation.z = -(h % 12) / 12 * TAU; mH.rotation.z = -(h % 1) * TAU; } };
  },
  /* 골목길 */
  alley(E) {
    const g = new THREE.Group(), r = rng(9); g.add(ground(E, '#b9b2a6'), strip(5.4, 70, '#8f9299', 0, -8)); for (let i = 0; i < 26; i++) g.add(strip(5.2, .05, '#7f828a', 0, 8 - i * 1.6, .055));
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const c = PAL[(i * 2 + (s > 0 ? 3 : 0)) % 7], z = 1.5 - i * 6.4; const h = house(E, c[0], c[1], 6, 4.6 + (i % 2) * 1.2, 4.6); g.add(at(h, s * 6.3, 0, z, -s * Math.PI / 2)); g.add(at(box(.7, .55, .7, '#8a5a35', .06), s * 3.2, .28, z + 2.3), at(mesh(geo.ico, flatIco('#57a94c'), .5), s * 3.2, .85, z + 2.3)); }
    for (let i = 0; i < 4; i++) g.add(at(box(.2, 7.4, .2, '#7a7f88', .02), (i % 2 ? 1 : -1) * 2.95, 3.7, -1 - i * 6.2), at(box(1.4, .12, .12, '#7a7f88', .02), (i % 2 ? 1 : -1) * 2.95, 6.9, -1 - i * 6.2)); for (const x of [-2.4, -3.3, 2.4, 3.2]) { const w = at(box(.03, .03, 34, '#2d3138', 0), x, 6.95, -10); w.castShadow = false; g.add(w); }
    g.add(at(house(E, '#fff0cf', '#4a78b8', 7, 5, 5), 0, 0, -32), at(lamp(E), 2.9, 0, 2.2)); for (let i = 0; i < 5; i++) { const c = ['#ff6f61', '#ffffff', '#5bb0ff', '#ffd84a', '#8fd18a'][i]; g.add(at(box(.8, .95, .05, c, .05), -1.9 + i * .95, 5.1 - Math.abs(i - 2) * -.08, -9)); } g.add(at(box(6, .04, .04, '#eeeeee', 0), 0, 5.6, -9)); hills(g, '#7aa86a', -95);
    return { g, board: board(g, 4.2, 2.3, 0, 5.6, -5, { bg: '#ffd23f', fg: '#1b1b1f', frame: '#1b1b1f', post: '#4a505b' }) };
  },
  /* 공원 벤치 */
  park(E) {
    const g = new THREE.Group(), r = rng(3); g.add(ground(E, '#82cc58'), strip(60, 3.4, '#e6d3ac', 0, 2.6, .03)); const pond = at(mesh(geo.cyl, '#d8cdb8', 5.9, .06, 3.8), -5, .03, -11), wt = at(mesh(geo.cyl, mat('#6fc7ea', { emissive: '#12384a' }), 5.5, .08, 3.4), -5, .04, -11); g.add(pond, wt);
    const b = new THREE.Group(); b.position.z = -.35; for (const s of [-1, 1]) b.add(at(box(.2, 1.1, 1.1, '#4a5160', .04), s * 1.9, .55, 0), at(box(.2, 1.5, .16, '#4a5160', .04), s * 1.9, 1.8, -.55)); for (let i = 0; i < 3; i++) b.add(at(box(4.7, .14, .36, '#c98a4e', .05), 0, 1.12, -.36 + i * .42), at(box(4.7, .34, .12, '#c98a4e', .05), 0, 1.6 + i * .44, -.58)); g.add(b);
    [[-6, -4.5, 1.2], [6.5, -5, 1.4], [-11, -13, 1.5], [3.5, -15, 1.3], [12, -13, 1.6], [-3, -20, 1.6], [16, -5, 1.5], [-15, -3, 1.5], [8, -23, 1.8], [-14, -24, 1.8], [-9, 9, 1.2], [9, 9, 1.2]].forEach(([x, z, k]) => g.add(at(tree(k), x, 0, z, r() * 6))); g.add(at(lamp(E), 3.9, 0, -1));
    for (let i = 0; i < 70; i++) { const a = box(.08, .3 + r() * .25, .08, i % 5 ? '#5fae40' : ['#ff7f9f', '#fff', '#ffd84a'][i % 3], 0); a.castShadow = false; g.add(at(a, (r() - .5) * 24, .15, -2.4 - r() * 12)); } g.add(at(house(E, '#ffe08a', '#4a78b8'), -10, 0, -34, .3), at(house(E, '#ffb3a0', '#c9483b'), 12, 0, -36, -.3)); hills(g, '#6bb757');
    return { g, seat: { y: .06, z: -.2 }, board: board(g, 4.6, 2.1, 0, 5.8, -4.6, { bg: '#fffaf0', fg: '#0e6b47', frame: '#c98a4e', post: '#8a5a35' }) };
  },
  /* 숲 */
  forest(E) {
    const g = new THREE.Group(), r = rng(21); g.add(ground(E, '#4c8f45'), strip(2.8, 60, '#8a7448', 0, 4)); for (let i = 0; i < 90; i++) { const a = r() * TAU, d = 9 + r() * 34, x = Math.cos(a) * d, z = -8 + Math.sin(a) * d; if (Math.abs(x) < 5 && z > -9) continue; if (z > 7) continue; g.add(at(pine(.9 + r() * .9, r()), x, 0, z)); }
    for (let i = 0; i < 60; i++) { const x = (r() - .5) * 28, z = 5 - r() * 24; if (Math.hypot(x, z) < 5.2) continue; g.add(at(mesh(geo.ico, flatIco(i % 2 ? '#3a8a42' : '#57a94c'), .3 + r() * .45, .25 + r() * .35, .3 + r() * .4), x, .15, z)); if (i % 6 == 0) g.add(at(box(.14, .4, .14, '#fff3dd', .04), x + .7, .2, z), at(mesh(geo.sph, '#e5402f', .26, .16, .26), x + .7, .42, z)); }
    for (let i = 0; i < 9; i++) g.add(at(mesh(geo.ico, flatIco('#8d9490'), .4 + r() * .7, .3 + r() * .5, .5 + r() * .5), (i % 2 ? -1 : 1) * (4.6 + r() * 4), .15, 1 - r() * 9));
    return { g, dim: .82, board: board(g, 4.2, 2, 0, 5.3, -4.4, { bg: '#c99a5c', fg: '#3a2214', frame: '#8a5a35', post: '#6b4529' }) };
  },
  /* 바닷가 선착장 */
  sea(E) {
    const g = new THREE.Group(), r = rng(31); g.add(ground(E, '#ecd9a6', 60)); const sea = at(mesh(new THREE.PlaneGeometry(260, 160), mat('#2f93c8', { emissive: '#06324a' }), 1, 1, 1, false), 0, .08, -86.5); sea.rotation.x = -Math.PI / 2; g.add(sea); for (let i = 0; i < 5; i++) { const f = strip(60, .3 + r() * .3, '#ffffff', 0, -6.7 - i * 1.5 - i * i * .6, .12); g.add(f); }
    for (let i = 0; i < 15; i++) g.add(at(box(4.8, .16, .78, i % 2 ? '#b98650' : '#a97842', .03), 0, .45, 1 - i * .86)); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) g.add(at(box(.3, 1.9, .3, '#7d5530', .05), s * 2.4, .7, .6 - i * 3.4));
    const boat = (x, z, c, a) => { const b = new THREE.Group(); b.add(at(box(2.6, 1, 5.4, c, .3, 2), 0, .5, 0), at(box(2.1, .3, 4.8, '#f4ead2', .1), 0, 1, 0), at(box(1.6, 1.5, 1.7, '#ffffff', .1), 0, 1.9, -.6), at(box(1.3, .6, .1, '#8fd0f0', .03), 0, 2.1, .3), at(box(.1, 2.6, .1, '#4a505b', 0), 0, 3.4, -.6), at(box(.9, .5, .04, '#e8432e', 0), .5, 4.4, -.6)); return at(b, x, 0, z, a); }; g.add(boat(-6.4, -11, '#e8574a', .5), boat(6.8, -13, '#3f7fd1', -.4), boat(1, -30, '#4aa564', 1.2));
    const li = new THREE.Group(); for (let i = 0; i < 5; i++) li.add(at(mesh(geo.cyl, i % 2 ? '#e8432e' : '#ffffff', 1.5 - i * .14, 2, 1.5 - i * .14), 0, 1 + i * 2, 0)); li.add(at(mesh(geo.cyl, E.bulb, .7, 1.2, .7), 0, 10.6, 0), at(mesh(geo.cone, '#e8432e', 1.1, 1, 1.1), 0, 11.7, 0)); g.add(at(li, 11, 0, -24)); for (const [x, z, s] of [[-26, -60, 12], [22, -76, 16], [-6, -90, 14]]) g.add(at(mesh(geo.sph, '#4f9c63', s, s * .5, s, false), x, -1, z));
    for (let i = 0; i < 12; i++) g.add(at(mesh(geo.ico, flatIco('#8d9490'), .4 + r() * .8, .3 + r() * .5, .5 + r() * .6), (i % 2 ? -1 : 1) * (5 + r() * 7), .1, -4 + r() * 6));
    return { g, seat: { y: .5 }, lift: .53, board: board(g, 4.6, 2.2, 0, 6.2, -5, { bg: '#ffffff', fg: '#1d5fa8', frame: '#1d5fa8', post: '#7d5530', legs: 5 }) };
  },
  /* 논밭 */
  farm(E) {
    const g = new THREE.Group(), r = rng(41); g.add(ground(E, '#8fc458'), strip(4.6, 60, '#b08a58', 0, 4, .03)); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const x = s * (4 + i * 1.5); g.add(strip(.9, 34, '#7a5634', x, -10, .06)); for (let j = 0; j < 15; j++) { const z = 5 - j * 2.1; if (i % 3 === 0) g.add(at(mesh(geo.ico, flatIco('#6fc24a'), .42, .34, .42), x, .32, z)); else if (i % 3 === 1) g.add(at(box(.08, 1, .08, '#e7f0d0', 0), x, .5, z), at(box(.3, .9, .05, '#4d9e3a', .02), x, 1.2, z, r() * 3)); else g.add(at(mesh(geo.sph, '#e8712e', .3, .24, .3), x, .24, z), at(box(.1, .2, .1, '#3c8a34', 0), x, .5, z)); } }
    g.add(at(house(E, '#e8574a', '#6b4a35', 7, 5.4, 6), -9, 0, -32, .3), at(house(E, '#fff0cf', '#4a78b8'), 9, 0, -30, -.3)); [[-15, -8, 1.4], [15, -9, 1.4], [-4, -26, 1.2], [18, -24, 1.7]].forEach(([x, z, k]) => g.add(at(tree(k), x, 0, z)));
    const tr = new THREE.Group(); tr.add(at(box(1.6, 1.1, 2.8, '#e8432e', .12), 0, 1.4, .4), at(box(1.6, 1.7, 1.3, '#e8432e', .1), 0, 1.9, -1.2), at(box(1.4, .9, .1, '#8fd0f0', .02), 0, 2.4, -.52)); for (const [x, z, k] of [[-1, -1.2, .95], [1, -1.2, .95], [-.9, 1.3, .55], [.9, 1.3, .55]]) { const w = at(mesh(geo.cyl, '#23252b', k, .5, k), x, k, z); w.rotation.z = Math.PI / 2; tr.add(w); } g.add(at(tr, 5.8, 0, -8, -.7)); hills(g, '#79b85a');
    return { g, board: board(g, 4.4, 2.1, 0, 5.5, -4.6, { bg: '#fff3cf', fg: '#7a3a14', frame: '#b98650', post: '#8a5a35' }) };
  },
  /* ---------- 실내 ---------- */
  classroom(E) {
    const g = room('#d9b98a', '#f4ecd8', '#9fc9b4', 13, 14, 8); windows(E, g, 6.4, 8);
    const bd = board(g, 7.6, 3, 0, 4.6, -6.7, { bg: '#1f5a43', fg: '#ffffff', chalk: true, keep: true, posts: 0 }); g.add(at(box(2.6, 1.3, 1.1, '#c98a4e', .06), -3.8, .65, -4.8), at(box(1.6, 1.1, .1, '#ffd23f', .03), 4.9, 5, -6.75));
    for (const x of [-4.6, 4.6]) for (const z of [-2.4, .8]) g.add(at(box(1.9, .12, 1.2, '#d9a05e', .04), x, 1.35, z), at(box(.1, 1.3, .1, '#6d7480', 0), x - .8, .65, z), at(box(.1, 1.3, .1, '#6d7480', 0), x + .8, .65, z), at(box(1, .1, 1, '#c98a4e', .04), x, .8, z + 1.2), at(box(1, .9, .1, '#c98a4e', .04), x, 1.4, z + 1.7), at(box(.5, .1, .4, ['#3f7fd1', '#e8574a'][(x > 0) ^ (z > 0) ? 1 : 0], .02), x + .3, 1.46, z));
    return { g, indoor: true, board: bd };
  },
  home(E) {
    const g = room('#c99a6a', '#ffe9cf', '#ffd9b0', 12, 13, 7.4); windows(E, g, 5.9, 7.4); const rug = at(mesh(geo.cyl, '#e8574a', 3.6, .05, 2.6), 0, .04, 0); rug.castShadow = false; g.add(rug, at(mesh(geo.cyl, '#ffd9a0', 3.1, .06, 2.1), 0, .05, 0));
    g.add(at(box(4.6, 1, 1.5, '#3f8f86', .2, 2), -3.4, .8, -4.6), at(box(4.6, 1.6, .5, '#3f8f86', .2, 2), -3.4, 1.7, -5.3), at(box(.5, 1.4, 1.5, '#357a72', .16), -5.7, 1.1, -4.6), at(box(1.1, .9, .3, '#ffd23f', .14), -4.4, 1.8, -4.9), at(box(1.6, 3.9, 1, '#a9703f', .06), 4.8, 1.95, -5.6)); for (let i = 0; i < 9; i++) g.add(at(box(.18, .7, .6, ['#e8574a', '#3f7fd1', '#ffd23f'][i % 3], .02), 4.3 + (i % 5) * .22, 1.4 + Math.floor(i / 5) * 1.3, -5.05));
    g.add(at(box(.8, .8, .8, '#e8574a', .06), 5, .4, 1), at(mesh(geo.ico, flatIco('#4fae3f'), .8, 1, .8), 5, 1.6, 1), at(box(1.4, 1.1, .1, '#ffffff', .02), -4, 5, -6.2), at(box(1.2, .9, .12, '#8fd8ff', 0), -4, 5, -6.18));
    return { g, indoor: true, board: board(g, 4.2, 2.3, .6, 5.1, -6.1, { bg: '#0f1a2a', fg: '#ffffff', frame: '#1b1d23', glowing: true, keep: true, posts: 0 }) };
  },
  shop(E) {
    const g = room('#dfe3e6', '#f7fbff', '#cfe6f5', 12, 13, 7.6); const cs = ['#e8574a', '#ffd23f', '#3f7fd1', '#4aa564', '#ff9bd0', '#ff7a2e', '#ffffff'], r = rng(51);
    const shelf = (x, z, ry, n) => { const s = new THREE.Group(); s.add(at(box(n * 1.0 + .3, 4.6, .3, '#c7ced6', .04), 0, 2.3, -.5)); for (let k = 0; k < 4; k++) { s.add(at(box(n * 1.0 + .3, .1, 1, '#eef2f5', .02), 0, .5 + k * 1.15, 0)); for (let i = 0; i < n * 2; i++) { const h = .4 + r() * .4; s.add(at(box(.34, h, .4, cs[Math.floor(r() * 7)], .04), (i - n + .5) * .48, .56 + k * 1.15 + h / 2, .15)); } } return at(s, x, 0, z, ry); };
    g.add(shelf(0, -5.8, 0, 10), shelf(-5.3, -1, Math.PI / 2, 7), shelf(5.3, -2.6, -Math.PI / 2, 5)); g.add(at(box(2.8, 1.5, 1.2, '#3f8f86', .08), 4.2, .75, 2.4), at(box(.9, .6, .6, '#30343d', .06), 4.2, 1.8, 2.4)); for (const x of [-3, 0, 3]) g.add(at(box(.4, .1, 5, glow('#ffffff'), 0), x, 7.4, -1));
    return { g, indoor: true, board: board(g, 5.4, 1.9, 0, 6, -5, { bg: '#e8432e', fg: '#ffffff', frame: '#ffd23f', posts: 0 }) };
  },
  hall(E) {
    const g = room('#b9814c', '#7d2f35', '#8a363c', 15, 15, 9.4); g.add(at(box(13, 1, 7, '#c98a4e', .05), 0, -.5, -2.6)); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) g.add(at(mesh(geo.cyl, i % 2 ? '#c8333a' : '#a92730', .5, 9.4, .5), s * (7 - i * .72), 4.7, -5.6 + i * .16)); for (let i = 0; i < 15; i++) g.add(at(box(1, 1.3, .5, i % 2 ? '#c8333a' : '#a92730', .2), -7 + i, 8.7, -4.9)); g.add(at(box(14, .2, .2, '#ffcf2e', 0), 0, 8.05, -4.7));
    for (const s of [-1, 1]) for (const y of [1, 2.4]) { const c = at(mesh(geo.cyl, '#3b3f4a', .58, .1, .58), s * 5, y, -3.27); c.rotation.x = Math.PI / 2; g.add(c); } for (const s of [-1, 1]) g.add(at(box(1.7, 3.4, 1.4, '#1d1f26', .08), s * 5, 1.7, -4));
    const cone = L('#fff3c4', { transparent: true, opacity: .13, depthWrite: false, side: 2, emissive: '#fff3c4' }); for (const s of [-1, 1]) { const c = at(new THREE.Mesh(new THREE.ConeGeometry(2.4, 9.6, 24, 1, true), cone), s * 1.7, 4.7, -1.4); c.rotation.z = -s * .2; g.add(c); }
    return { g, indoor: true, stage: true, board: board(g, 7.2, 1.9, 0, 6.4, -5.2, { bg: '#fffaf0', fg: '#c8333a', frame: '#ffcf2e', posts: 0, keep: true }) };
  },
  lab(E) {
    const g = room('#8d9aa6', '#dfe8ee', '#c9d6de', 11, 14, 7.6), cy = glow('#6fe4ff'); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) g.add(at(box(.4, 6, 2.2, '#eef3f6', .12), s * 5.2, 3, 5 - i * 2.8), at(box(.08, .16, 2.0, cy, 0), s * 4.98, 4.2, 5 - i * 2.8)); g.add(strip(2.6, 16, '#e9f0f3', 0, 0, .02)); for (const s of [-1, 1]) g.add(at(box(.08, .05, 16, cy, 0), s * 1.4, .04, 0));
    for (const s of [-1, 1]) for (const z of [-3.6, -5.6]) g.add(at(mesh(geo.cyl, '#8fa0ab', .85, .5, .85), s * 3.9, .25, z), at(mesh(geo.cyl, mat('#ffd21a', { emissive: '#b87a00', transparent: true, opacity: .85 }), .7, 3.6, .7, false), s * 3.9, 2.3, z), at(mesh(geo.cyl, '#8fa0ab', .85, .5, .85), s * 3.9, 4.3, z));
    g.add(at(box(3.4, 1.4, 1.2, '#9fb0bb', .1), 0, .7, -4.9), at(box(3.6, .2, 1.5, '#d5e0e6', .06), 0, 1.48, -4.8), at(mesh(geo.cyl, '#59646e', .44, .16, .44), 0, 1.62, -4.7), at(mesh(geo.cyl, mat('#f02418', { emissive: '#a00800' }), .34, .3, .34), 0, 1.76, -4.7)); for (let i = 0; i < 8; i++) g.add(at(box(.18, .08, .18, glow(['#6fe4ff', '#7dff9a', '#ffd21a', '#ff7a7a'][i % 4]), 0), (i < 4 ? -1.45 : .9) + (i % 4) * .28, 1.6, -4.5));
    return { g, indoor: true, board: board(g, 5, 2.5, 0, 5.4, -6.2, { bg: '#07202b', fg: '#7df3ff', frame: '#33414d', glowing: true, keep: true, posts: 0 }) };
  },
};
function room(floor, wall, side, w, d, h) {
  const g = new THREE.Group(), f = at(box(w, .2, d + 8, floor, 0), 0, -.1, 2); f.castShadow = false; g.add(f); for (let i = 1; i < w; i++) { g.add(at(box(.03, .01, d + 8, mat('#6b4a2c', { transparent: true, opacity: .25 }), 0), -w / 2 + i, .01, 2)); }
  const b = at(box(w, h, .3, wall, 0), 0, h / 2, -d / 2); g.add(b); for (const s of [-1, 1]) g.add(at(box(.3, h, d + 8, side, 0), s * w / 2, h / 2, 2)); const c = at(box(w, .3, d + 8, '#fffdf6', 0), 0, h, 2); c.castShadow = false; g.add(c, at(box(w, .5, .4, '#ffffff', .04), 0, .25, -d / 2 + .12)); g.traverse(o => { if (o.isMesh) o.castShadow = false; }); return g;
}
function windows(E, g, x, h) { for (const z of [-3, 1]) { g.add(at(box(.12, 2.8, 2.6, '#ffffff', .03), -x, h * .55, z), at(box(.14, 2.4, 2.2, E.pane, 0), -x + .03, h * .55, z), at(box(.16, 2.4, .1, '#ffffff', 0), -x + .05, h * .55, z), at(box(.16, .1, 2.2, '#ffffff', 0), -x + .05, h * .55, z)); } }

export const PLACES = Object.keys(P);
/** 공용 재질(창문·전등·눈 덮이는 땅)을 시간·날씨에 맞춰 바꾼다 */
export function makePlaces(scene) {
  const E = { win: L('#bfe6ff', { emissive: '#000000' }), bulb: L('#fff3c4', { emissive: '#000000' }), pane: new THREE.MeshBasicMaterial({ color: '#bfe6ff' }), snow: [], snowy(m) { m.userData.c = m.color.clone(); this.snow.push(m); return m; } }, made = {};
  return {
    get(k) { if (!P[k]) k = 'square'; if (!made[k]) { const p = made[k] = P[k](E); bake(p.g); scene.add(p.g); } return made[k]; },
    show(k) { const p = this.get(k); for (const q in made) made[q].g.visible = made[q] === p; return p; },
    mood(night, snow, sky) { E.win.emissive.set(night ? '#ffcf63' : '#101820'); E.win.color.set(night ? '#ffe7a8' : '#bfe6ff'); E.bulb.emissive.set(night ? '#ffd977' : '#332a14'); E.pane.color.set(sky); for (const m of E.snow) m.color.copy(m.userData.c).lerp(new THREE.Color('#f4f8ff'), snow ? .86 : 0); },
    dispose() { for (const k in made) { made[k].g.traverse(o => { if (o.isMesh && o.userData.own) o.geometry.dispose(); }); made[k].g.removeFromParent(); } }
  };
}
