// 영상 제작: 목소리 → 소리 섞기 → 한 장씩 그리면서 원본(깨끗함)과 감상용(워터마크)을 동시에 인코딩
import { Output, Mp4OutputFormat, BufferTarget, CanvasSource, AudioBufferSource, canEncodeVideo, canEncodeAudio } from 'mediabunny';
import { Director, timeline } from './engine/director.js';
import { watermark, W, H } from './engine/overlay.js';
import { mix } from './audio/mix.js';
import { readable, voiceOf } from './audio/say.js';
import { NARR } from './script.js';
export const FPS = 30;
const base = new URL('.', document.baseURI).href;
export async function fonts() { await Promise.all([['korean', ''], ['latin', 'U+0000-00FF,U+2000-206F']].map(async ([n, r]) => { const f = new FontFace('Black Han Sans', `url(${base}fonts/black-han-sans-${n}.woff2)`, r ? { unicodeRange: r } : {}); document.fonts.add(await f.load()); })); }

let W1, ready; const wait = new Map(); let onLoad = () => { };
/** 목소리 파일(약 96MB)을 받아 둔다. 두 번째부터는 저장된 것을 쓴다 */
export function voiceReady(cb) {
  if (cb) onLoad = cb; if (ready) return ready;
  return ready = new Promise((ok, no) => { W1 = new Worker(base + 'voice.js'); W1.onerror = e => { ready = null; no(new Error('목소리 엔진을 켜지 못했습니다. ' + (e.message || ''))); }; W1.onmessage = ({ data: m }) => { if (m.t === 'load') onLoad(m.k, m.mb); else if (m.t === 'ready') ok(); else if (m.t === 'wav') { wait.get(m.id)?.ok(m.w); wait.delete(m.id); } else if (m.t === 'err') { const e = new Error(m.m); if (m.id != null) { wait.get(m.id)?.no(e); wait.delete(m.id); } else { ready = null; W1.terminate(); no(e); } } }; W1.postMessage({ t: 'init', base: base + 'voice/' }); });
}
let vid = 0; const speak = o => new Promise((ok, no) => { const id = ++vid; wait.set(id, { ok, no }); W1.postMessage({ t: 'say', id, ...o }); });

export async function able() {
  if (!('VideoEncoder' in window)) return { ok: false, why: '이 브라우저는 영상 만들기를 지원하지 않습니다. 크롬이나 삼성 인터넷 최신 버전으로 열어 주세요.' };
  try { const g = document.createElement('canvas').getContext('webgl2'); if (!g) return { ok: false, why: '이 브라우저에서 3D 화면을 켤 수 없습니다. 크롬 최신 버전으로 열어 주세요.' }; g.getExtension('WEBGL_lose_context')?.loseContext(); } catch { /* 계속 */ }
  for (const [w, h, br] of [[1080, 1920, 5e6], [720, 1280, 3e6]]) for (const codec of ['avc', 'hevc', 'vp9']) if (await canEncodeVideo(codec, { width: w, height: h, bitrate: br }).catch(() => false)) { if (codec !== 'avc' && w === 1080 && await canEncodeVideo('avc', { width: 720, height: 1280, bitrate: 3e6 }).catch(() => false)) return { ok: true, w: 720, h: 1280, br: 3e6, codec: 'avc' }; return { ok: true, w, h, br, codec }; }
  return { ok: false, why: '이 기기에서는 영상 인코딩을 할 수 없습니다. 다른 기기나 크롬 최신 버전으로 시도해 주세요.' };
}
async function audioCodec() { if (await canEncodeAudio('aac', { numberOfChannels: 2, sampleRate: 48000, bitrate: 160000 }).catch(() => false)) return 'aac'; const { registerAacEncoder } = await import('@mediabunny/aac-encoder'); registerAacEncoder(); return 'aac'; }
function envelope(w, pitch) { const n = Math.floor(44100 / 30 * pitch), o = []; let m = .001; for (let i = 0; i < w.length; i += n) { let s = 0; const e = Math.min(w.length, i + n); for (let j = i; j < e; j++) s += w[j] * w[j]; o.push(Math.sqrt(s / (e - i))); } for (const v of o) m = Math.max(m, v); return o.map(v => Math.min(1, v / m * 1.15)); }

/** 대본의 모든 대사를 소리로 만든다 */
export async function voices(script, step) {
  const kinds = {}, dup = {}; script.cast.forEach(c => { dup[c.name] = kinds[c.kind] = (kinds[c.kind] ?? -1) + 1; }); const look = {}; script.cast.forEach(c => look[c.name] = c.look); const all = script.shots.reduce((n, s) => n + s.say.length, 0); let done = 0; const out = [];
  for (const [i, s] of script.shots.entries()) { for (const a of s.on) if (a.as) look[a.who] = a.as; else if (a.act === 'transform') look[a.who] = look[a.who] === 'duck' ? 'human' : 'duck'; const row = []; for (const [j, l] of s.say.entries()) { const c = l.who === NARR ? null : script.cast.find(k => k.name === l.who), v = voiceOf(c, look[l.who], dup[l.who]), text = readable(l.text); if (!text || !/[\p{L}]/u.test(text)) { row.push({ dur: .5, env: [], w: null }); done++; continue; } const w = await speak({ text, sid: v.sid, speed: v.speed / v.pitch, seed: i * 97 + j * 13 + 5 }); row.push({ w, pitch: v.pitch, dur: w.length / 44100 / v.pitch, env: envelope(w, v.pitch), robot: look[l.who] === 'robot' }); step(++done / all); } out.push(row); }
  return out;
}

/** script → { clean, preview, thumb, dur }. on({ step, k, eta }) 로 진행 상황을 알린다 */
export async function make(script, { on = () => { }, view, signal, spec } = {}) {
  const stop = () => { if (signal?.aborted) throw new DOMException('멈춤', 'AbortError'); }; const cap = spec || await able(); if (!cap.ok) throw new Error(cap.why); let lock; const wake = async () => { try { lock = await navigator.wakeLock?.request('screen'); } catch { /* 없어도 된다 */ } }; await wake(); const again = () => document.visibilityState === 'visible' && wake(); document.addEventListener('visibilitychange', again); let d;
  try {
    on({ step: 'voice', k: 0 }); await fonts(); await voiceReady((k, mb) => on({ step: 'voice', k, mb })); stop(); on({ step: 'speak', k: 0 }); const vs = await voices(script, k => { on({ step: 'speak', k }); stop(); });
    const tl = timeline(script, vs), clips = []; tl.shots.forEach((s, i) => s.lines.forEach((l, j) => { const v = vs[i][j]; if (v.w) clips.push({ at: s.start + l.at, w: v.w, pitch: v.pitch, robot: v.robot }); })); on({ step: 'mix', k: 0 }); const audio = await mix(tl, clips); stop();
    const gl = document.createElement('canvas'); let lost = false; gl.addEventListener('webglcontextlost', () => { lost = true; }); d = new Director(gl, cap.w, cap.h); d.load(script, tl);
    const A = canvas(cap.w, cap.h), B = canvas(720, 1280), ax = A.getContext('2d', { alpha: false }), bx = B.getContext('2d', { alpha: false }), wm = canvas(720, 1280); watermark(wm.getContext('2d'), 720, 1280);
    const ac = await audioCodec(), mk = async (c, codec, br, ab) => { const o = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: new BufferTarget() }), v = new CanvasSource(c, { codec, bitrate: br, keyFrameInterval: 2 }), a = new AudioBufferSource({ codec: ac, bitrate: ab }); o.addVideoTrack(v, { frameRate: FPS }); o.addAudioTrack(a); o.setMetadataTags?.({ title: script.title, artist: 'IN THIS TOWN' }); await o.start(); return { o, v, a }; };
    const out = [await mk(A, cap.codec, cap.br, 160000), await mk(B, cap.codec, 1.9e6, 128000)]; const sound = Promise.all(out.map(async q => { await q.a.add(audio); q.a.close(); })); sound.catch(() => { });
    const N = Math.round(tl.dur * FPS), t0 = performance.now(); let thumb; const ts = tl.shots[Math.min(1, tl.shots.length - 1)], tn = Math.min(N - 1, Math.round((ts.start + ts.dur * .6) * FPS));
    for (let i = 0; i < N; i++) {
      if (lost) throw new Error('3D 화면이 중간에 꺼졌습니다. 다른 앱을 닫고 다시 시도해 주세요.'); d.compose(ax, i / FPS); if (i === tn) thumb = await blob(A, 216, 384); bx.drawImage(A, 0, 0, 720, 1280); bx.drawImage(wm, 0, 0); if (view && i % 3 === 0) view.drawImage(B, 0, 0, view.canvas.width, view.canvas.height);
      await Promise.all(out.map(q => q.v.add(i / FPS, 1 / FPS))); if (i % 3 === 0) { on({ step: 'draw', k: i / N, eta: (performance.now() - t0) / (i + 1) * (N - i) / 1000 }); await tick(); stop(); }
    }
    on({ step: 'save', k: 0 }); await sound; for (const q of out) { q.v.close(); await q.o.finalize(); } const [clean, preview] = out.map(q => new Blob([q.o.target.buffer], { type: 'video/mp4' })); return { clean, preview, thumb, dur: tl.dur };
  } finally { d?.dispose(); lock?.release?.().catch(() => { }); document.removeEventListener('visibilitychange', again); }
}
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const blob = (c, w, h) => { const k = canvas(w, h); k.getContext('2d').drawImage(c, 0, 0, w, h); return new Promise(r => k.toBlob(r, 'image/jpeg', .74)); };
const ch = new MessageChannel(), qs = []; ch.port1.onmessage = () => qs.shift()?.(); const tick = () => new Promise(r => { qs.push(r); ch.port2.postMessage(0); });
