// 브라우저 안에서 도는 한국어 목소리 (Supertonic 2, onnxruntime-web). 글도 소리도 밖으로 나가지 않는다
import * as ort from 'onnxruntime-web/wasm';
const FILES = { dp: ['duration_predictor.onnx', 1521526], te: ['text_encoder.onnx', 27431318], ve: ['vector_estimator.onnx', 40686657], vo: ['vocoder.onnx', 25977132], ix: ['unicode_indexer.bin', 262144], vs: ['voice.bin', 517168] };
const ALL = Object.values(FILES).reduce((a, f) => a + f[1], 0), CACHE = 'itt-voice-1', SR = 44100, CH = 512 * 6, LD = 24 * 6;
let S, ix, ttl, dp, seed = 1; const post = (m, t) => self.postMessage(m, t || []);
const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
async function pull(base, [name, size], tick) {
  const url = base + name; let c = null; try { c = await caches.open(CACHE); const hit = await c.match(url); if (hit) { const b = await hit.arrayBuffer(); if (b.byteLength === size) { tick(size); return b; } await c.delete(url); } } catch { c = null; }
  for (let n = 0; ; n++) { let got = 0; try { const r = await fetch(url); if (!r.ok) throw new Error('HTTP ' + r.status); const rd = r.body.getReader(), out = new Uint8Array(size); for (;;) { const { done, value } = await rd.read(); if (done) break; if (got + value.length > size) throw new Error('size'); out.set(value, got); got += value.length; tick(value.length); } if (got !== size) throw new Error('short'); try { await c?.put(url, new Response(out)); } catch { /* 저장 공간 부족: 이번에만 쓰고 넘어간다 */ } return out.buffer; } catch (e) { tick(-got); if (n >= 3) throw e; await new Promise(r => setTimeout(r, 900 * (n + 1))); } }
}
async function init(base) {
  ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 2) : 1; ort.env.wasm.wasmPaths = base + '../ort/'; ort.env.logLevel = 'error';
  let have = 0; const tick = n => post({ t: 'load', k: (have += n) / ALL, mb: ALL / 1e6 }), b = {}; for (const k in FILES) b[k] = await pull(base, FILES[k], tick); post({ t: 'load', k: 1, mb: ALL / 1e6 });
  ix = new Int32Array(b.ix); const f = new Float32Array(b.vs, 48); ttl = f.subarray(0, 10 * 12800); dp = f.subarray(10 * 12800); const o = { executionProviders: ['wasm'], graphOptimizationLevel: 'all' }; S = {}; for (const k of ['dp', 'te', 've', 'vo']) { S[k] = await ort.InferenceSession.create(new Uint8Array(b[k]), o); b[k] = null; }
}
const T = (type, d, dims) => new ort.Tensor(type, d, dims);
async function speak(text, sid, speed, steps, sd) {
  seed = sd; let s = text.normalize('NFKD'); if (!/[.!?,'"]$/.test(s)) s += '.'; s = `<ko>${s}</ko>`; const n = s.length, ids = new BigInt64Array(n); for (let i = 0; i < n; i++) ids[i] = BigInt(ix[s.charCodeAt(i)] ?? 0);
  const tid = T('int64', ids, [1, n]), tm = T('float32', new Float32Array(n).fill(1), [1, 1, n]), st = T('float32', ttl.slice(sid * 12800, (sid + 1) * 12800), [1, 50, 256]), sp = T('float32', dp.slice(sid * 128, (sid + 1) * 128), [1, 8, 16]);
  const dur = (await S.dp.run({ text_ids: tid, style_dp: sp, text_mask: tm })).duration.data[0] / speed, emb = (await S.te.run({ text_ids: tid, style_ttl: st, text_mask: tm })).text_emb, L = Math.max(1, Math.ceil(dur * SR / CH)); let x = new Float32Array(LD * L); for (let i = 0; i < x.length; i++) x[i] = Math.sqrt(-2 * Math.log(Math.max(1e-4, rnd()))) * Math.cos(2 * Math.PI * rnd());
  const lm = T('float32', new Float32Array(L).fill(1), [1, 1, L]), tot = T('float32', new Float32Array([steps]), [1]); for (let i = 0; i < steps; i++) x = (await S.ve.run({ noisy_latent: T('float32', x, [1, LD, L]), text_emb: emb, style_ttl: st, latent_mask: lm, text_mask: tm, current_step: T('float32', new Float32Array([i]), [1]), total_step: tot })).denoised_latent.data;
  const w = (await S.vo.run({ latent: T('float32', new Float32Array(x), [1, LD, L]) })).wav_tts.data; return w.slice(0, Math.min(w.length, Math.floor(dur * SR)));
}
/** 앞뒤 빈 소리를 잘라 자막과 딱 맞춘다 */
function trim(w) { let m = 0; for (const v of w) m = Math.max(m, Math.abs(v)); const h = m * .025; let a = 0, b = w.length; while (a < b && Math.abs(w[a]) < h) a++; while (b > a && Math.abs(w[b - 1]) < h) b--; a = Math.max(0, a - 900); b = Math.min(w.length, b + 2600); const o = w.slice(a, b), g = m > 0 ? .82 / m : 1; for (let i = 0; i < o.length; i++) o[i] *= g; const f = Math.min(1800, o.length); for (let i = 0; i < f; i++) o[o.length - 1 - i] *= i / f; return o; }
let q = Promise.resolve(); self.onmessage = e => { q = q.then(async () => { const m = e.data; try { if (m.t === 'init') { await init(m.base); post({ t: 'ready' }); } else if (m.t === 'say') { const w = trim(await speak(m.text, m.sid, m.speed, m.steps || 6, m.seed || 1)); post({ t: 'wav', id: m.id, w }, [w.buffer]); } } catch (x) { post({ t: 'err', id: m.id, m: String(x?.message || x) }); } }); };
