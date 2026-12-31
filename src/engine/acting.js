// 연기 사전: 동작 이름 -> 시간에 따른 자세. 카메라 사전: 이름 -> 위치
import { clamp, lerp, ease, outCubic, outBack } from './kit.js';
const S = Math.sin, C = Math.cos, PI = Math.PI;
/** c: { t 초, T 장면 길이, k 0~1, s 씨앗, side 바라보는 쪽(-1·1), v 목소리 크기 } */
export const ACT = {
  stand: () => ({}),
  talk: c => ({ ar: [-.5 - .5 * Math.max(0, S(c.t * 4.6 + c.s)) * (c.v > .05 ? 1 : .2), .16], al: [-.3 - .35 * Math.max(0, S(c.t * 3.4 + c.s + 2)) * (c.v > .05 ? 1 : .1), -.12], hx: -.03 + S(c.t * 7) * .05 * (c.v > .05 ? 1 : 0) }),
  walk: c => ({ x: lerp(-2.6, 0, ease(c.t / Math.min(2.2, c.T * .8))) * c.side, walk: c.t < Math.min(2.2, c.T * .8) ? c.t * 9 : null, ry: c.t < Math.min(2.2, c.T * .8) ? c.side * 1.25 : c.side * .3 * (1 - ease((c.t - 2.2) * 3)) }),
  run: c => ({ x: lerp(-6.5, 6.5, c.k) * c.side, walk: c.t * 17, amp: 1.15, ry: c.side * 1.45, lean: .22, al: [S(c.t * 17) * 1.3 - .5, -.1], ar: [-S(c.t * 17) * 1.3 - .5, .1] }),
  leave: c => ({ x: lerp(0, 6.5, clamp((c.k - .25) / .75) ** 1.4) * c.side, walk: c.k > .22 ? c.t * 10 : null, ry: c.side * 1.35 * ease(c.k * 4) }),
  jump: c => { const q = (c.t * 1.7 + c.s * .13) % 1, j = S(q * PI); return { bob: j * 1.25, al: [-2.7 * j - .2, -.25], ar: [-2.7 * j - .2, .25], sy: 1 - Math.max(0, .12 - j) * 1.1 }; },
  dance: c => { const b = c.t * 2 * PI + c.s * 0; return { bob: Math.abs(S(b)) * .24, roll: S(b) * .13, ry: S(b / 2) * .5, al: [-1.6 - S(b) * 1.1, -.3], ar: [-1.6 + S(b) * 1.1, .3], hz: -S(b) * .16, walk: b, amp: .3 }; },
  wave: c => ({ ar: [-2.75, .25 + S(c.t * 11) * .38], hz: S(c.t * 5) * .06 }),
  sit: c => ({ sit: 1, bob: .35, al: [-.7, -.06], ar: [-.7, .06] }),
  cry: c => ({ al: [-2.1, .42], ar: [-2.1, -.42], hx: .3, lean: .12, bob: S(c.t * 24) * .018, expr: 'sad' }),
  laugh: c => ({ lean: -.12 + S(c.t * 16) * .07, hx: -.25 + S(c.t * 16) * .06, al: [-.95, .45], ar: [-.95, -.45], bob: Math.abs(S(c.t * 16)) * .06, expr: 'joy', mouth: .55 + S(c.t * 16) * .35 }),
  shock: c => { const p = outBack(c.t * 5); return { al: [-2.3 * p, -.45], ar: [-2.3 * p, .45], lean: -.16 * p, bob: Math.max(0, S(clamp(c.t * 4) * PI)) * .55, x: S(c.t * 46) * .02, expr: 'shock' }; },
  sleep: c => ({ sit: 1, bob: .35, hx: .42 + S(c.t * 1.6) * .06, hz: .16, expr: 'sleepy', mouth: .1 + Math.max(0, S(c.t * 1.6)) * .25 }),
  point: c => ({ ar: [-1.52 * outBack(c.t * 4), .12 + c.side * .1], al: [-.5, .5], lean: .07, ry: c.side * .25 }),
  fall: c => { const p = clamp(c.t * 1.9) ** 2; return { lean: -p * 1.5, bob: p * .1, al: [-2.6 * p, -.6], ar: [-2.6 * p, .6], walk: p < 1 ? c.t * 20 : null, expr: p < 1 ? 'shock' : 'dizzy' }; },
  bow: c => ({ lean: .95 * S(clamp(c.t / Math.min(c.T, 2.2)) * PI) ** .6, al: [0, -.05], ar: [0, .05] }),
  spin: c => ({ ry: c.t * 9, al: [-1.5, -1.1], ar: [-1.5, 1.1] }),
  sing: c => ({ ar: [-2.05, -.34], al: [-1.3 - S(c.t * 3) * .5, -.55], lean: -.07, roll: S(c.t * 3) * .06, hx: -.16, bob: Math.abs(S(c.t * 6)) * .05, mouth: .5 + S(c.t * 9) * .35, prop: 'mic' }),
  cheer: c => ({ al: [-2.85 + S(c.t * 13 + c.s) * .25, -.3], ar: [-2.85 - S(c.t * 13 + c.s) * .25, .3], bob: Math.abs(S(c.t * 8 + c.s)) * .34, expr: 'joy', mouth: .7 }),
  sneak: c => ({ x: lerp(-2.4, .3, c.k) * c.side, walk: c.t * 4.4, amp: .55, ry: c.side * 1.15, lean: .3, al: [-1.25, .1], ar: [-1.25, -.1], hy: -c.side * (.5 + S(c.t * 2) * .5), look: -c.side }),
  fly: c => ({ y: 1.5 * ease(c.t * 1.4) + S(c.t * 3) * .25, lean: .5, al: [-2.9, -.4], ar: [-2.9, .4], ry: S(c.t * 1.2) * .4 }),
  eat: c => ({ ar: [-1.75 - Math.abs(S(c.t * 5.5)) * .45, -.34], hx: .1 + S(c.t * 11) * .05, mouth: Math.max(0, S(c.t * 11)) * .7, prop: 'food' }),
  fight: c => { const q = S(c.t * 13); return { al: [-1.5 * Math.max(0, q) - .7, .1], ar: [-1.5 * Math.max(0, -q) - .7, -.1], ry: c.side * .9 + q * .3, lean: .16, x: q * .14, walk: c.t * 9, amp: .3, expr: 'angry' }; },
  clap: c => { const q = Math.abs(S(c.t * 10)); return { al: [-1.35, .16 + q * .3], ar: [-1.35, -.16 - q * .3], bob: q * .05 }; },
  shiver: c => ({ x: S(c.t * 52) * .035, al: [-1.1, .5], ar: [-1.1, -.5], lean: .1, hx: .14 }),
  transform: c => { const q = c.t - (c.mt ?? .7); return { morph: q / .5, x: q < 0 && q > -.7 ? S(q * 58) * .05 : 0, bob: q > 0 && q < .5 ? S(q * 2 * PI) * .45 : 0, al: q > -.7 && q < .6 ? [-1.9, -.7] : null, ar: q > -.7 && q < .6 ? [-1.9, .7] : null, expr: q < 0 && q > -.7 ? 'shock' : null }; },
  vanish: c => ({ visible: c.k < .55, s: c.k > .47 ? 1 - (c.k - .47) * 6 : 1, ry: c.k > .3 ? (c.k - .3) * 26 : 0 }),
  appear: c => ({ visible: c.t > .25, s: outBack((c.t - .25) * 3.2), ry: (1 - outCubic((c.t - .25) * 2.4)) * 7 }),
  think: c => ({ ar: [-1.95, -.5], al: [-.95, .62], hz: .16, hx: -.12, look: S(c.t * 1.4) > 0 ? 1 : -1, expr: 'curious' }),
  salute: c => ({ ar: [-2.25 * outBack(c.t * 4), -.42], hx: -.07 }),
  push: c => ({ ar: [-1.45 - S(clamp((c.k - .3) * 5) * PI) * .3, 0], lean: .3 * S(clamp((c.k - .2) * 3) * PI), ry: PI * .0 }),
  cower: c => ({ sit: .9, bob: .3, al: [-2.7, .5], ar: [-2.7, -.5], hx: .5, lean: .3, x: S(c.t * 45) * .02, expr: 'sad' }),
  flex: c => ({ al: [-2.7, -1.15 + S(c.t * 7) * .08], ar: [-2.7, 1.15 - S(c.t * 7) * .08], hx: -.12, sy: 1 + S(c.t * 7) * .02, expr: 'smug' }),
  pose: c => { const p = outBack(c.t * 4); return { ar: [-2.95 * p, .5], al: [-.7 * p, .7], roll: -.12 * p, ry: .3, expr: 'smug' }; },
};
export const ACTS = Object.keys(ACT);

/** 카메라. f: { x,y,z 초점(머리), cx 무리 중심, w 무리 폭, side } → { p:[x,y,z], l:[x,y,z], fov } */
const wide = (f, d) => Math.max(d, (f.w / 2 + 1.2) / Math.tan(.2));
export const CAM = {
  wide: (f, c) => ({ p: [f.cx + lerp(-.5, .5, c.k), 4.3, 14.6 + (f.w > 5 ? 3 : 0) - c.k * .9], l: [f.cx, 3.3, -1.5], fov: 40 }),
  medium: (f, c) => { const d = wide(f, 8.4); return { p: [f.cx + lerp(-.18, .18, c.k), 2.9, d + f.z - c.k * .35], l: [f.cx, 2.35 + (d - 8.4) * .12, f.z], fov: 38 }; },
  close: (f, c) => ({ p: [f.x + f.side * .5, f.y + .15, f.z + 4.7 - c.k * .4], l: [f.x, f.y - .22, f.z], fov: 38 }),
  low: (f, c) => { const d = wide(f, 7); return { p: [f.cx + .7, .55, d + f.z], l: [f.cx, 2.9 + (d - 7) * .1, f.z], fov: 46 }; },
  high: (f, c) => ({ p: [f.cx + 1.5, 11.5 - c.k * .8, 10.5], l: [f.cx, .9, -.6], fov: 40 }),
  orbit: (f, c) => { const a = lerp(-.5, .5, c.k), d = wide(f, 9); return { p: [f.cx + S(a) * d, 3.3, f.z + C(a) * d], l: [f.cx, 2.3, f.z], fov: 40 }; },
  push: (f, c) => { const k = ease(c.t / Math.max(1.4, c.T * .8)), d = wide(f, 9.6); return { p: [lerp(f.cx, f.x + .2, k), lerp(3.2, f.y + .1, k), f.z + lerp(d, 4.2, k)], l: [lerp(f.cx, f.x, k), lerp(2.5, f.y - .2, k), f.z], fov: 39 }; },
  pull: (f, c) => { const k = ease(c.t / Math.max(1.4, c.T * .8)); return { p: [lerp(f.x, f.cx, k), lerp(f.y, 4.5, k), lerp(f.z + 3.7, 15.5, k)], l: [lerp(f.x, f.cx, k), lerp(f.y - .1, 3, k), lerp(f.z, -1.5, k)], fov: 39 }; },
  follow: (f, c) => { const d = wide(f, 9) + (f.w ? 1.7 : 0), q = f.w ? .5 * f.side : 0; return { p: [f.mx * .9 + 1.2 * f.side + q, 2.7, f.z + d], l: [f.mx + q, 2.2 + (d - 9) * .1, f.z], fov: 39 }; },
  shake: (f, c) => { const a = .13 * Math.exp(-c.t * .9) + .035; return { p: [f.x + S(c.t * 61) * a, f.y + .1 + S(c.t * 47 + 1) * a, f.z + 4.9], l: [f.x + S(c.t * 53) * a * .6, f.y - .2, f.z], fov: 38, roll: S(c.t * 39) * a * .16 }; },
};
export const CAMS = Object.keys(CAM);
