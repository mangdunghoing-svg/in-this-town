// 화면 위 2D 층: 자막, 제목 표지판, 효과, 워터마크. 기준 크기 1080×1920
import { clamp, ease, outBack, rng } from './kit.js';
export const W = 1080, H = 1920, FONT = '"Black Han Sans"';
const SPEAK = ['#ffffff', '#7fe3ff', '#ffb3d1', '#b8f28a', '#ffc27a', '#d5bcff'];

/** 한 줄 대사를 짧은 자막 덩어리로 나눈다. *별표*는 강조 */
export function chunks(text) {
  const words = []; let em = false; for (const raw of String(text).trim().split(/\s+/)) { let w = raw, hit = em; const n = (w.match(/\*/g) || []).length; if (n) hit = true; if (n % 2) em = !em; w = w.replace(/\*/g, ''); if (w) words.push({ w, em: hit }); }
  const out = []; let cur = [], len = 0; for (const x of words) { if (cur.length && (len + x.w.length > 8 || cur.length >= 3 || /[.,!?…]$/.test(cur.at(-1).w))) { out.push(cur); cur = []; len = 0; } cur.push(x); len += x.w.length; } if (cur.length) out.push(cur); return out;
}
export const syl = s => Math.max(1, [...s].reduce((n, c) => n + (c >= '가' && c <= '힣' ? 1 : /\d/.test(c) ? 1.6 : /[a-z]/i.test(c) ? .5 : /[.,!?…]/.test(c) ? .7 : 0), 0));

function layout(x, words, size, max) { let lines = [[]], w = 0; const sp = size * .24; for (const o of words) { x.font = `${size}px ${FONT}, sans-serif`; const ww = x.measureText(o.w).width; if (w && w + sp + ww > max) { lines.push([]); w = 0; } lines.at(-1).push({ ...o, ww }); w += (w ? sp : 0) + ww; } return lines; }
export function caption(x, words, age, color, name) {
  let size = 128, lines; for (; size > 60; size -= 8) { lines = layout(x, words, size, 930); if (lines.length <= 2 && lines.every(l => l.reduce((a, b) => a + b.ww, 0) + (l.length - 1) * size * .24 <= 930)) break; }
  const k = outBack(clamp(age / .13)), sc = .72 + .28 * k; x.save(); x.translate(W / 2, 1330); x.scale(sc, sc); x.font = `${size}px ${FONT}, sans-serif`; x.textAlign = 'left'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  lines.forEach((l, i) => { const tw = l.reduce((a, b) => a + b.ww, 0) + (l.length - 1) * size * .24; let px = -tw / 2; const y = (i - (lines.length - 1) / 2) * size * 1.12; for (const pass of [0, 1, 2]) { let q = px; for (const o of l) { if (pass === 0) { x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = size * .2; x.strokeText(o.w, q, y + size * .07); } else if (pass === 1) { x.strokeStyle = '#15120f'; x.lineWidth = size * .2; x.strokeText(o.w, q, y); } else { x.fillStyle = o.em ? '#ffd93b' : color; x.fillText(o.w, q, y); } q += o.ww + size * .24; } } });
  if (name) { const y = -(lines.length * size * .56) - 48; x.font = `46px ${FONT}, sans-serif`; const w = x.measureText(name).width + 44; x.fillStyle = color; rr(x, -w / 2, y - 32, w, 64, 14); x.fill(); x.fillStyle = '#17130f'; x.textAlign = 'center'; x.fillText(name, 0, y + 3); }
  x.restore();
}
export const speakColor = i => SPEAK[i % SPEAK.length];
export function rr(x, a, b, w, h, r) { x.beginPath(); x.roundRect ? x.roundRect(a, b, w, h, r) : x.rect(a, b, w, h); }

/** 첫 장면 위에 내려오는 초록 마을 표지판 */
export function titleSign(x, title, t, until) {
  if (t > until + .35) return; const drop = outBack(clamp(t / .42)), out = ease((t - until) / .35), y = -330 + 520 * drop - out * 620; x.save(); x.translate(W / 2, y); x.rotate(Math.sin(t * 5) * .02 * Math.exp(-t * 1.4));
  x.fillStyle = '#7d858e'; x.fillRect(-300, -900, 16, 800); x.fillRect(284, -900, 16, 800); let s = 104, lines; for (; s > 50; s -= 4) { x.font = `${s}px ${FONT}, sans-serif`; lines = []; let c = ''; for (const w of title.split(/\s+/)) { const n = c ? c + ' ' + w : w; if (x.measureText(n).width > 800 && c) { lines.push(c); c = w; } else c = n; } lines.push(c); if (lines.length <= 2 && lines.every(l => x.measureText(l).width <= 800)) break; }
  const h = 120 + lines.length * s * 1.12; x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 30; x.shadowOffsetY = 12; x.fillStyle = '#0e6b47'; rr(x, -450, -h / 2, 900, h, 34); x.fill(); x.shadowColor = 'transparent'; x.strokeStyle = '#fff'; x.lineWidth = 8; rr(x, -434, -h / 2 + 16, 868, h - 32, 24); x.stroke();
  x.fillStyle = '#ffd93b'; x.font = `34px ${FONT}, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('IN THIS TOWN', 0, -h / 2 + 52); x.fillStyle = '#fff'; x.font = `${s}px ${FONT}, sans-serif`; lines.forEach((l, i) => x.fillText(l, 0, 28 + (i - (lines.length - 1) / 2) * s * 1.12)); x.restore();
}

/* ---------- 화면 효과 ---------- */
const rnd = Array.from({ length: 400 }, rng(77));
const R = (i, j) => rnd[(i * 7 + j * 13) % 400];
function heart(x, s) { x.beginPath(); x.moveTo(0, s * .9); x.bezierCurveTo(-s * 1.5, -s * .1, -s * .7, -s * 1.2, 0, -s * .4); x.bezierCurveTo(s * .7, -s * 1.2, s * 1.5, -s * .1, 0, s * .9); x.fill(); }
export const FX = {
  confetti(x, t) { for (let i = 0; i < 90; i++) { const v = 420 + R(i, 1) * 420, y = -100 - R(i, 2) * 900 + t * v; if (y < -60 || y > H) continue; x.save(); x.translate(R(i, 3) * W + Math.sin(t * 3 + i) * 50, y); x.rotate(t * (3 + R(i, 4) * 6) + i); x.fillStyle = ['#ff4d6d', '#ffd23f', '#3fc1ff', '#7ae582', '#ff9f1c', '#c77dff'][i % 6]; x.scale(1, Math.cos(t * 9 + i)); x.fillRect(-13, -8, 26, 16); x.restore(); } },
  hearts(x, t) { for (let i = 0; i < 16; i++) { const q = (t * .45 + R(i, 1)) % 1; x.save(); x.translate(R(i, 2) * W + Math.sin(t * 2 + i) * 40, H * .8 - q * H * .8); x.globalAlpha = Math.sin(q * Math.PI); x.rotate(Math.sin(t * 2 + i) * .3); x.fillStyle = i % 3 ? '#ff4d7d' : '#ff9bbb'; heart(x, 34 + R(i, 3) * 44); x.restore(); } },
  sparkle(x, t) { for (let i = 0; i < 26; i++) { const q = (t * 1.1 + R(i, 1)) % 1, s = Math.sin(q * Math.PI) * (26 + R(i, 4) * 46); x.save(); x.translate(R(i, 2) * W, R(i, 3) * H * .62); x.fillStyle = i % 2 ? '#fff' : '#ffe98a'; x.beginPath(); for (let j = 0; j < 8; j++) { const a = j / 8 * 6.283, r = j % 2 ? s * .22 : s; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.fill(); x.restore(); } },
  money(x, t) { for (let i = 0; i < 34; i++) { const y = -200 - R(i, 2) * 1300 + t * (620 + R(i, 1) * 300); if (y < -80 || y > H) continue; x.save(); x.translate(R(i, 3) * W + Math.sin(t * 2.4 + i) * 70, y); x.rotate(Math.sin(t * 2 + i) * .8); x.scale(1, .35 + .65 * Math.abs(Math.cos(t * 3 + i))); x.fillStyle = '#63bf73'; x.fillRect(-64, -32, 128, 64); x.fillStyle = '#dff7e0'; x.fillRect(-54, -23, 108, 46); x.fillStyle = '#3e9a52'; x.font = `40px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('원', 0, 3); x.restore(); } },
  question: (x, t, f) => mark(x, t, f, '?', '#ffd93b'), exclaim: (x, t, f) => mark(x, t, f, '!', '#ff4d3d'),
  lightning(x, t) { const f = t < .09 ? .95 : t < .16 ? .1 : t < .24 ? .7 : Math.max(0, .35 - (t - .24) * 1.6); if (f > 0) { x.fillStyle = `rgba(240,248,255,${f})`; x.fillRect(0, 0, W, H); } if (t < .3) { x.strokeStyle = '#fffbd6'; x.lineWidth = 16; x.lineJoin = 'miter'; x.shadowColor = '#9fd8ff'; x.shadowBlur = 50; x.beginPath(); let a = W * .68, b = 0; x.moveTo(a, b); for (let i = 0; i < 9; i++) { a += (R(i, 5) - .56) * 210; b += 95; x.lineTo(a, b); } x.stroke(); x.shadowBlur = 0; } },
  fire(x, t) { x.save(); x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 26; i++) { const q = (t * 1.5 + R(i, 1)) % 1, px = (i % 2 ? R(i, 2) * .28 : 1 - R(i, 2) * .28) * W, y = H - q * 900, s = (1 - q) * 190; const g = x.createRadialGradient(px, y, 0, px, y, s); g.addColorStop(0, 'rgba(255,190,60,.55)'); g.addColorStop(1, 'rgba(255,60,0,0)'); x.fillStyle = g; x.fillRect(px - s, y - s, s * 2, s * 2); } x.restore(); },
  spotlight(x, t, f) { const g = x.createRadialGradient(f.sx, f.sy + 180, 190, f.sx, f.sy + 180, 900); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.45, 'rgba(4,4,20,.62)'); g.addColorStop(1, 'rgba(4,4,20,.86)'); x.fillStyle = g; x.fillRect(0, 0, W, H); },
  speedlines(x, t, f) { x.save(); x.translate(f.sx, f.sy + 60); const n = Math.floor(t * 15); x.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 60; i++) { const a = i / 60 * 6.283 + R(i, n) * .1, r = 520 + R(i, n + 3) * 330, w = .008 + R(i, n + 5) * .014; x.beginPath(); x.moveTo(Math.cos(a) * r, Math.sin(a) * r); x.lineTo(Math.cos(a - w) * 2300, Math.sin(a - w) * 2300); x.lineTo(Math.cos(a + w) * 2300, Math.sin(a + w) * 2300); x.fill(); } x.restore(); },
  alarm(x, t) { const k = .5 + .5 * Math.sin(t * 9); const g = x.createRadialGradient(W / 2, H * .42, 260, W / 2, H * .42, 1200); g.addColorStop(0, 'rgba(255,0,0,0)'); g.addColorStop(1, `rgba(255,10,0,${.2 + .55 * k})`); x.fillStyle = g; x.fillRect(0, 0, W, H); },
  freeze(x, t) { if (t < .1) { x.fillStyle = `rgba(255,255,255,${1 - t * 10})`; x.fillRect(0, 0, W, H); } x.save(); x.globalCompositeOperation = 'saturation'; x.fillStyle = '#777'; x.fillRect(0, 0, W, H); x.restore(); const g = x.createRadialGradient(W / 2, H * .42, 380, W / 2, H * .42, 1150); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.6)'); x.fillStyle = g; x.fillRect(0, 0, W, H); },
  gloom(x, t, f) { x.fillStyle = 'rgba(24,18,70,.38)'; x.fillRect(0, 0, W, H); x.strokeStyle = 'rgba(20,14,60,.55)'; x.lineWidth = 7; for (let i = 0; i < 16; i++) { const a = f.sx - 330 + i * 44; x.beginPath(); x.moveTo(a, f.sy - 470); x.lineTo(a, f.sy - 250 + R(i, 1) * 130); x.stroke(); } },
};
function mark(x, t, f, c, col) { const k = outBack(clamp(t * 5)); if (k <= 0) return; x.save(); x.translate(clamp(f.sx + 190, 120, W - 120), Math.max(170, f.sy - 230) + Math.sin(t * 5) * 10); x.rotate(.18 + Math.sin(t * 6) * .06); x.scale(k, k); x.font = `300px ${FONT}, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.strokeStyle = '#15120f'; x.lineWidth = 46; x.strokeText(c, 0, 0); x.fillStyle = col; x.fillText(c, 0, 0); x.restore(); }
export const FXS = ['none', ...Object.keys(FX)];

export function grade(x) { const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(10,14,40,.16)'); g.addColorStop(.18, 'rgba(0,0,0,0)'); g.addColorStop(.6, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(8,8,24,.42)'); x.fillStyle = g; x.fillRect(0, 0, W, H); }

/** 만든 사람이 보는 영상에만 들어가는 대각선 워터마크. 투명도 80% = 불투명도 0.2 */
export function watermark(x, w, h, text = '장야즈') {
  x.save(); x.globalAlpha = .2; x.translate(w / 2, h / 2); x.rotate(-Math.PI / 6); const s = w * .115; x.font = `${s}px ${FONT}, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.strokeStyle = '#000'; x.lineWidth = s * .05; x.lineJoin = 'round';
  const dx = s * 4.1, dy = s * 2.5; for (let r = -6; r <= 6; r++) for (let c = -4; c <= 4; c++) { const px = c * dx + (r & 1 ? dx / 2 : 0), py = r * dy; x.strokeText(text, px, py); x.fillText(text, px, py); } x.restore();
}
