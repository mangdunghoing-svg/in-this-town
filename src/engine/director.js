// 감독: 대본 + 목소리 길이 → 시간표, 그리고 t초의 화면 한 장
import { THREE, clamp, lerp, ease, live, hash, rng, mesh, geo, mat, at, box, TAU } from './kit.js';
import { makePerson, makePuff } from './people.js';
import { makePlaces } from './places.js';
import { ACT, CAM } from './acting.js';
import { W, H, FX, caption, chunks, syl, speakColor, titleSign, grade } from './overlay.js';
import { NARR } from '../script.js';

/** voices[i][j] = { dur, env[] } (목소리가 없으면 글자 수로 어림잡는다) */
export function timeline(script, voices) {
  let t = 0; const state = {}; for (const c of script.cast) state[c.name] = c.look;
  const shots = script.shots.map((q, i) => {
    const first = i === 0, last = i === script.shots.length - 1, s = { ...q, i, start: t, lines: [] }; let u = first ? .55 : .1;
    q.say.forEach((l, j) => {
      const v = voices?.[i]?.[j], dur = v?.dur ?? syl(l.text) / 6.2 + .15, cs = chunks(l.text), n = cs.map(c => syl(c.map(w => w.w).join(''))), tot = n.reduce((a, b) => a + b, 0); let k = 0;
      s.lines.push({ who: l.who, at: u, dur, env: v?.env, cues: cs.map((c, x) => { const at = u + dur * k / tot; k += n[x]; return { at, words: c }; }) }); u += dur + (j < q.say.length - 1 ? .2 : 0);
    });
    s.dur = q.say.length ? u + (last ? 1.1 : .22) : Math.max(1.7, u + 1.4); if (q.on.some(a => a.act === 'transform')) { const c = s.lines.at(-1)?.cues.at(-1)?.at ?? 0; s.mt = Math.max(.7, c - .05); s.dur = Math.max(s.dur, s.mt + 1.2); } s.dur = Math.round(s.dur * 30) / 30;
    const on = q.on.map(a => ({ ...a })); for (const l of q.say) if (l.who !== NARR && !on.some(a => a.who === l.who) && on.length < 5) on.push({ who: l.who, act: 'talk', face: 'normal', prop: 'none', text: '', as: '' });
    s.on = on.map(a => { const from = state[a.who], to = a.as || (a.act === 'transform' ? (from === 'duck' ? 'human' : 'duck') : from); state[a.who] = to; return { ...a, from, to }; }); t += s.dur; return s;
  });
  return { shots, dur: t, title: script.title };
}

const TIME = {
  morning: { sky: ['#6fb7ee', '#fbe7c6'], sun: '#ffe2b0', si: 2.5, pos: [-12, 11, 12], hemi: ['#e9f3ff', '#a9b57a'], hi: 1.55, fog: '#e6ecec', night: 0, clock: 8.1 },
  day: { sky: ['#3f9df0', '#cfeeff'], sun: '#fff4dc', si: 2.9, pos: [8, 15, 15], hemi: ['#e4f3ff', '#9fc27a'], hi: 1.6, fog: '#cdeaf8', night: 0, clock: 14.2 },
  sunset: { sky: ['#4a4f9e', '#ffab6b'], sun: '#ffb26b', si: 2.6, pos: [-15, 7, 9], hemi: ['#ffd0b0', '#8a7a86'], hi: 1.25, fog: '#f3b38c', night: 1, clock: 18.6 },
  night: { sky: ['#0b1238', '#2c3b78'], sun: '#9db8ff', si: 1.15, pos: [8, 16, 11], hemi: ['#7d90d8', '#2b3350'], hi: 1.05, fog: '#27346a', night: 1, clock: 21 },
};
const SLOTS = { 1: [[0, 0]], 2: [[-1.35, 0], [1.35, 0]], 3: [[-2, 0], [0, -.35], [2, 0]], 4: [[-1.9, .4], [1.9, .4], [-.75, -1.1], [.85, -1.1]], 5: [[-2, .5], [0, .1], [2, .5], [-1.1, -1.5], [1.1, -1.5]] };

export class Director {
  constructor(canvas, w = W, h = H, { shadow = 2048 } = {}) {
    this.w = w; this.h = h; const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); r.setPixelRatio(1); r.setSize(w, h, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.36;
    const s = this.scene = new THREE.Scene(); s.fog = new THREE.Fog('#cdeaf8', 40, 150); this.cam = new THREE.PerspectiveCamera(40, w / h, .1, 400);
    this.hemi = new THREE.HemisphereLight(); s.add(this.hemi); const d = this.sun = new THREE.DirectionalLight(); d.castShadow = true; d.shadow.mapSize.set(shadow, shadow); Object.assign(d.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 70 }); d.shadow.bias = -.0006; d.shadow.normalBias = .035; d.shadow.radius = 1.6; s.add(d, d.target);
    this.lamps = [-1, 1].map(k => { const p = new THREE.PointLight('#ffd08a', 0, 26, 1.6); p.position.set(k * 5, 4.6, k < 0 ? 1 : 2.4); s.add(p); return p; });
    this.skyU = { a: { value: new THREE.Color() }, b: { value: new THREE.Color() } }; const sky = this.sky = new THREE.Mesh(new THREE.SphereGeometry(200, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.skyU, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 a,b;varying vec3 p;void main(){float k=smoothstep(-.02,.55,normalize(p).y);gl_FragColor=vec4(mix(b,a,k),1.);\n#include <colorspace_fragment>\n}' })); s.add(sky);
    const q = rng(4), st = new Float32Array(900); for (let i = 0; i < 300; i++) { const a = q() * TAU, e = .06 + q() * 1.2; st.set([Math.cos(a) * Math.cos(e) * 150, Math.sin(e) * 150, Math.sin(a) * Math.cos(e) * 150], i * 3); } const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(st, 3)); this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#fff', size: Math.max(2, w / 260), sizeAttenuation: false, fog: false })); s.add(this.stars);
    this.disc = new THREE.Mesh(geo.sph, new THREE.MeshBasicMaterial({ color: '#fff3c9', fog: false, toneMapped: false })); this.disc.scale.setScalar(6); s.add(this.disc);
    this.clouds = new THREE.Group(); const cm = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#8b98a8', fog: false }); this.cloudMat = cm; for (let i = 0; i < 9; i++) { const g = new THREE.Group(); for (let j = 0; j < 5; j++) { const m = box(2.4 + q() * 3, 1.3 + q() * 1.2, 1.8, cm, .4, 2); m.castShadow = m.receiveShadow = false; m.position.set((j - 2) * 2, q() * 1.1, q()); g.add(m); } this.clouds.add(at(g, -58 + i * 14.5, 24 + q() * 16, -70 - q() * 20)); } s.add(this.clouds);
    const rn = this.rain = new THREE.InstancedMesh(new THREE.BoxGeometry(.022, .75, .022), new THREE.MeshBasicMaterial({ color: '#cfe6ff', transparent: true, opacity: .5, fog: false }), 520); rn.frustumCulled = false; s.add(rn); const sn = this.snow = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.07, 0), new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false }), 620); sn.frustumCulled = false; s.add(sn); this.drops = Array.from({ length: 620 }, () => [q() * 22 - 11, q() * 13, q() * 24 - 12, q()]);
    this.shadowMat = new THREE.MeshBasicMaterial({ color: '#10131c', transparent: true, opacity: .26, depthWrite: false }); this.places = makePlaces(s); this.puffs = [makePuff(s), makePuff(s), makePuff(s)]; this.people = {}; this.crowd = {}; this.m4 = new THREE.Matrix4(); this.v3 = new THREE.Vector3();
  }
  load(script, tl) {
    for (const k in this.people) this.people[k].dispose(); this.people = {}; this.tl = tl; this.colors = {};
    script.cast.forEach((c, i) => { const p = this.people[c.name] = makePerson(c); this.blob(p); this.scene.add(p.root); p.root.visible = false; this.colors[c.name] = speakColor(i + 1); });
    for (const s of tl.shots) this.places.get(s.place);
  }
  blob(p) { const b = new THREE.Mesh(new THREE.CircleGeometry(.95, 24), this.shadowMat); b.rotation.x = -Math.PI / 2; b.renderOrder = 1; live(b); this.scene.add(b); p.blob = b; const d = p.dispose; p.dispose = () => { b.removeFromParent(); d(); }; }
  villager(i) { if (!this.crowd[i]) { const kinds = ['man', 'woman', 'boy', 'grandma', 'girl', 'grandpa', 'man', 'woman'], hairs = ['short', 'bun', 'spiky', 'perm', 'pony', 'short', 'curly', 'long'], tops = ['#6fae6a', '#e08a5a', '#5a8fd1', '#c57ab0', '#f0c24a', '#7a8a6a', '#a95a4a', '#4aa5a0']; const p = this.crowd[i] = makePerson({ name: 'v' + i * 31, kind: kinds[i], hair: hairs[i], top: tops[i], hat: ['none', 'none', 'cap', 'none', 'none', 'straw', 'none', 'none'][i] }); this.blob(p); this.scene.add(p.root); } return this.crowd[i]; }
  shotAt(t) { const a = this.tl.shots; let i = a.length - 1; while (i > 0 && a[i].start > t + 1e-6) i--; return a[i]; }
  light(s, pl) {
    const T = TIME[s.time], bad = s.weather !== 'clear', inn = pl.indoor, dark = s.weather === 'storm' ? .45 : s.weather === 'rain' ? .62 : s.weather === 'fog' ? .8 : s.weather === 'snow' ? .86 : 1, c = this.skyU, grey = new THREE.Color(T.night && s.time === 'night' ? '#27304f' : '#aeb9c4');
    c.a.value.set(T.sky[0]).lerp(grey, bad ? .72 : 0); c.b.value.set(T.sky[1]).lerp(grey, bad ? .6 : 0); if (s.weather === 'storm') { c.a.value.multiplyScalar(.42); c.b.value.multiplyScalar(.5); }
    this.sun.color.set(T.sun); this.sun.intensity = T.si * (inn ? .75 : dark * (pl.dim || 1)); this.sun.position.set(...(inn ? [4, 12, 15] : T.pos)); this.hemi.color.set(inn ? '#fff6e6' : T.hemi[0]); this.hemi.groundColor.set(inn ? '#b79a78' : T.hemi[1]); this.hemi.intensity = inn ? (s.time === 'night' ? 1.35 : 1.75) : T.hi * (.55 + dark * .45);
    const f = this.scene.fog; f.color.set(T.fog).lerp(grey, bad ? .7 : 0); if (s.weather === 'storm') f.color.multiplyScalar(.5); f.near = s.weather === 'fog' ? 9 : 34; f.far = s.weather === 'fog' ? 38 : bad ? 90 : 150;
    this.lamps.forEach((l, i) => { l.intensity = !inn && T.night ? (s.time === 'night' ? 52 : 18) : pl.stage ? 40 : 0; l.color.set(pl.stage ? (i ? '#ff9bd0' : '#8fd8ff') : '#ffd08a'); }); this.stars.visible = !inn && s.time === 'night' && !bad; this.sky.visible = !inn; this.clouds.visible = !inn && s.weather !== 'fog'; this.cloudMat.emissive.set(s.time === 'night' ? '#1c2750' : s.time === 'sunset' ? '#a8705c' : bad ? '#4c545e' : '#8b98a8'); this.cloudMat.color.set(bad ? '#9aa4ae' : s.time === 'night' ? '#6a78b0' : '#ffffff');
    this.disc.visible = !inn && !bad; this.disc.material.color.set(s.time === 'night' ? '#fff3c9' : s.time === 'sunset' ? '#ffd08a' : '#fffbe0'); this.disc.position.set(...(s.time === 'night' ? [19, 52, -120] : s.time === 'sunset' ? [-17, 20, -120] : s.time === 'morning' ? [-22, 38, -120] : [30, 95, -110])); this.places.mood(T.night, s.weather === 'snow', '#' + c.b.value.getHexString()); pl.clock?.(T.clock + s.i * .03);
  }
  /** t초의 장면을 3D로 그리고, 화면 효과가 쓸 초점 위치를 돌려준다 */
  frame(t) {
    const s = this.shotAt(t), u0 = t - s.start, u = s.fx === 'freeze' ? Math.min(u0, .4) : u0, pl = this.places.show(s.place); if (this.lit !== s) { this.light(s, pl); pl.board(s.i === 0 ? null : s.board); this.lit = s; }
    const line = s.lines.find(l => u0 >= l.at - .05 && u0 < l.at + l.dur + .12) || [...s.lines].reverse().find(l => u0 >= l.at), talking = line && u0 >= line.at && u0 < line.at + line.dur, env = l => l?.env ? l.env[Math.floor((u0 - l.at) * 30)] || 0 : .35 + .35 * Math.sin(u0 * 23);
    const n = Math.min(5, s.on.length), slots = SLOTS[n] || [], heads = {}; for (const k in this.people) { this.people[k].root.visible = false; this.people[k].blob.visible = false; } this.puffs.forEach(p => p(0, 0, 0, -1)); let pf = 0;
    const lift = pl.lift || 0;
    s.on.forEach((a, i) => {
      const p = this.people[a.who]; if (!p) return; const [sx, sz] = slots[i] || [0, 0], side = n === 1 || ['run', 'leave', 'sneak'].includes(a.act) ? (s.i % 2 ? -1 : 1) : sx < -.1 ? 1 : sx > .1 ? -1 : 1, mine = talking && line.who === a.who, v = mine ? clamp(env(line) * 1.25) : 0; let act = a.act; if (mine && act === 'stand') act = 'talk';
      const c = { t: u, T: s.dur, k: clamp(u / s.dur), s: p.seed, side, v, mt: s.mt }, m = (ACT[act] || ACT.stand)(c), morph = a.from !== a.to ? (act === 'transform' ? m.morph : 1) : 1, seat = m.sit > .5 && pl.seat ? pl.seat : null, tw = n === 2 ? .5 : n > 2 ? .22 : .12, moving = m.walk != null;
      const bl = (u * .31 + p.seed * .137) % 1 < .028, X = sx + (m.x || 0) - (n === 1 && a.prop === 'sign' ? .62 : 0), Y = lift + (m.y || 0) + (seat?.y || 0), Z = (seat ? seat.z ?? sz : sz) + (m.z || 0), ry = (m.ry || 0) + (moving && act !== 'dance' && act !== 'fight' ? 0 : side * tw), S = m.s ?? 1;
      const look = line && line.who !== NARR && line.who !== a.who && s.on.length > 1 ? side : 0, face = m.expr && (a.face === 'normal' || ['transform', 'fall'].includes(act)) ? m.expr : a.face;
      const big = ['sign', 'umbrella', 'book'].includes(a.prop) && !['fall', 'transform'].includes(act) ? { ar: a.prop === 'book' ? [-.95, .1] : null } : null; p.pose({ ...m, ...big, x: X, y: Y, z: Z, ry, s: Math.max(.001, S), expr: face, mouth: mine ? v : (m.mouth || 0), blink: bl, look: m.look ?? look, hy: (m.hy || 0) + look * .16, as: morph < .5 ? a.from : a.to, morph: clamp(morph), t: u + s.start, prop: a.prop !== 'none' ? a.prop : m.prop || 'none', text: a.text });
      p.blob.visible = p.root.visible; p.blob.position.set(X, lift + .075, Z + .05); p.blob.scale.setScalar(p.size * S * (1 - clamp(((m.bob || 0) + (m.y || 0)) * .22, 0, .6)));
      if (pf < 3) { if (act === 'transform' && a.from !== a.to) this.puffs[pf++](X, Y + 2.6 * p.size, Z, u - s.mt + .02, ['close', 'shake', 'push'].includes(s.cam) ? .8 : 1.3); else if (act === 'vanish') this.puffs[pf++](X, Y + 1.8, Z, u - s.dur * .52, 1.6); else if (act === 'appear') this.puffs[pf++](X, Y + 1.8, Z, u - .2, 1.6); }
      const down = act === 'fall' ? clamp(u * 1.9) ** 2 : 0; heads[a.who] = { x: X, y: Y + lerp(2.94 + (moving ? 0 : m.bob || 0) - (m.sit || 0) * .34, 1, down) * p.size, z: Z + down * 1.4, side };
    });
    for (let i = 0; i < 8; i++) { const show = i < s.crowd; if (!show && !this.crowd[i]) continue; const p = this.villager(i); if (!show) { p.root.visible = p.blob.visible = false; continue; } const x = [-3.1, 3.1, -1.1, 1.2, -4.4, 4.5, 0, -2.2][i], z = [-2.5, -2.4, -3.3, -3.2, -1.4, -1.5, -4.2, -4.1][i] - (n > 3 ? .8 : 0), m = ACT[s.crowdAct]({ t: u + i * .21, T: s.dur, k: clamp(u / s.dur), s: i * 5, side: x < 0 ? 1 : -1, v: 0 }), still = ['walk', 'run', 'leave', 'sneak'].includes(s.crowdAct); p.pose({ ...m, x: x + (still ? (m.x || 0) * .6 : 0), y: lift + (m.y || 0), z, ry: (m.ry || 0) - x * .1, expr: m.expr || 'normal', as: s.crowdAs, blink: (u * .3 + i * .17) % 1 < .03, t: u + i, prop: m.prop || 'none' }); p.blob.visible = p.root.visible; p.blob.position.set(x + (still ? (m.x || 0) * .6 : 0), lift + .07, z); p.blob.scale.setScalar(p.size); }
    /* 카메라 */
    const list = Object.values(heads), xs = s.on.map((_, i) => (slots[i] || [0])[0]), who = line && heads[line.who] ? line.who : s.on[0]?.who, h = heads[who] || { x: 0, y: 2.6, z: s.crowd ? -2.6 : 0, side: 1 }; const f = { ...h, mx: list.length ? list.reduce((q, o) => q + o.x, 0) / list.length : 0, cx: xs.length ? (Math.min(...xs) + Math.max(...xs)) / 2 : 0, w: xs.length ? Math.max(...xs) - Math.min(...xs) : s.crowd ? 4 : 0 }; let name = s.cam; if (['close', 'push', 'shake'].includes(name) && s.on.some(a => ['sign', 'umbrella'].includes(a.prop))) name = 'medium'; if (s.board && s.i) name = { close: 'push', medium: 'wide' }[name] || name; if (!list.length && !s.crowd && ['close', 'medium', 'push', 'shake', 'follow'].includes(name)) name = 'wide'; if (s.on.some(a => a.act === 'run') && ['medium', 'close', 'push'].includes(name)) name = 'follow';
    const lineIdx = line ? s.lines.indexOf(line) : 0, cut = Math.min(u0, line && name === 'close' && lineIdx > 0 ? Math.max(0, u0 - line.at + .05) : u0), c = CAM[name](f, { t: u, T: s.dur, k: clamp(u / s.dur) }), cam = this.cam; const lim = pl.indoor ? 10.2 : 99; cam.position.set(c.p[0], Math.min(c.p[1], pl.indoor ? 6.4 : 99), Math.min(c.p[2], lim)); cam.fov = c.fov * (1 - .07 * (1 - ease(cut / .22))) * (pl.indoor && c.p[2] > lim ? 1 + (c.p[2] - lim) * .05 : 1); cam.up.set(Math.sin(c.roll || 0), Math.cos(c.roll || 0), 0); cam.lookAt(...c.l); cam.setViewOffset(this.w, this.h, 0, this.h * .045, this.w, this.h); cam.updateProjectionMatrix(); this.sky.position.copy(cam.position); this.stars.position.copy(cam.position);
    this.clouds.position.x = t * .25; const wet = !pl.indoor && (s.weather === 'rain' || s.weather === 'storm'), sn = !pl.indoor && s.weather === 'snow'; this.rain.visible = wet; this.snow.visible = sn; if (wet || sn) { const M = wet ? this.rain : this.snow, N = wet ? 520 : 620; for (let i = 0; i < N; i++) { const d = this.drops[i], y = 13 - ((d[1] + t * (wet ? 17 + d[3] * 5 : 1.4 + d[3])) % 13); this.m4.makeRotationZ(wet ? .09 : 0); this.m4.setPosition(d[0] + (wet ? y * .09 : Math.sin(t * .9 + i) * .4), y, d[2]); M.setMatrixAt(i, this.m4); } M.instanceMatrix.needsUpdate = true; }
    this.r.render(this.scene, cam); const p = this.v3.set(f.x, f.y, f.z).project(cam); return { s, u: u0, line, sx: clamp((p.x + 1) / 2, .1, .9) * W, sy: clamp((1 - p.y) / 2, .12, .6) * H };
  }
  /** 자막과 효과까지 얹은 완성 화면을 2D 캔버스(1080×1920 비율)에 그린다 */
  compose(x, t) {
    const f = this.frame(t), { s, u, line } = f, k = x.canvas.width / W; x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(this.r.domElement, 0, 0, x.canvas.width, x.canvas.height); x.setTransform(k, 0, 0, k, 0, 0); grade(x); const T = (s.on.some(a => a.act === 'transform') && s.fx !== 'freeze') ? u - s.mt + .1 : u; if (s.fx !== 'none' && T >= 0) FX[s.fx]?.(x, T, f); if (s.weather === 'storm' && s.fx !== 'lightning') { const q = (t + 1.3) % 3.1; if (q < .3) FX.lightning(x, q); }
    if (s.i === 0) titleSign(x, this.tl.title, u, Math.min(2.6, s.dur - .3)); if (line) { let c = null; for (const q of line.cues) if (u >= q.at - .03) c = q; if (c && u < line.at + line.dur + .25) caption(x, c.words, u - c.at + .03, line.who === NARR ? '#ffffff' : this.colors[line.who] || '#fff', line.who === NARR ? '' : line.who); }
  }
  dispose() { for (const k in this.people) this.people[k].dispose(); for (const k in this.crowd) this.crowd[k].dispose(); this.places.dispose(); this.r.dispose(); this.r.forceContextLoss?.(); }
}
