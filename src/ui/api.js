import { deviceId, print } from './store.js';
let BASE, me; const uuid = () => crypto.randomUUID?.() || Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
export class Bad extends Error { constructor(m, o = {}) { super(m); Object.assign(this, o); } }
const net = '서버에 연결하지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요.';
async function base() { if (BASE != null) return BASE; const r = await fetch('config.json', { cache: 'no-store' }).then(r => r.json()).catch(() => null); if (!r) throw new Bad(net); return BASE = String(r.server || '').replace(/\/$/, ''); }
export async function call(path, body, { method = 'POST', headers = {}, raw } = {}) { const b = await base(); if (path !== 'config' && b === '' && !location.hostname.match(/^(127\.0\.0\.1|localhost)$/)) throw new Bad('서버가 아직 연결되지 않았습니다.'); let r; try { r = await fetch(b + path, { method, headers: { ...(raw ? {} : { 'content-type': 'text/plain' }), ...headers }, body: method === 'GET' ? undefined : raw || JSON.stringify(body) }); } catch { throw new Bad(net, { net: true }); } const j = await r.json().catch(() => null); if (!r.ok) throw new Bad(j?.error || '서버에 문제가 생겼습니다. 잠시 뒤 다시 시도해 주세요.', { status: r.status, ...j }); return j; }
export const who = async () => me ||= { device: await deviceId(), print: await print() };
export const status = async () => call('/api/status', await who());
/** 대본 쓰기: 요청만 던져 두고 결과가 나올 때까지 물어본다 */
export async function write(o, signal) {
  const job = uuid(), b = await base(); if (!b && !location.hostname.match(/^(127\.0\.0\.1|localhost)$/)) throw new Bad('서버가 아직 연결되지 않았습니다.'); try { await fetch(b + '/write', { method: 'POST', mode: 'no-cors', headers: { 'content-type': 'text/plain' }, body: JSON.stringify({ job, ...await who(), ...o }) }); } catch { throw new Bad(net); }
  const t0 = Date.now(); let miss = 0; for (;;) { await new Promise(r => setTimeout(r, Date.now() - t0 < 12000 ? 3000 : 2000)); if (signal?.aborted) throw new DOMException('멈춤', 'AbortError'); let r; try { r = await call('/api/job?id=' + job, null, { method: 'GET' }); miss = 0; } catch (e) { if (++miss > 5) throw e; continue; } if (r.state === 'done') return r; if (r.state === 'error') throw new Bad(r.message); if (r.state === 'waiting' && Date.now() - t0 > 45000) throw new Bad('서버가 요청을 받지 못했습니다. 잠시 뒤 다시 눌러 주세요.'); if (Date.now() - t0 > 6 * 60e3) throw new Bad('시간이 너무 오래 걸려 멈췄습니다. 다시 눌러 주세요.'); }
}
export const start = async (make, script) => call('/api/start', { ...await who(), make, script });
export async function upload({ make, token, part, blob, thumb, dur }, on) {
  const n = Math.ceil(blob.size / part), again = async f => { for (let i = 0; ; i++) try { return await f(); } catch (e) { if (i >= 4 || (e.status && e.status < 500 && e.status !== 429)) throw e; await new Promise(r => setTimeout(r, 1200 * 2 ** i)); } };
  for (let i = 0; i < n; i++) { await again(() => call(`/api/part/${make}/${i}`, null, { method: 'PUT', raw: blob.slice(i * part, (i + 1) * part, 'application/octet-stream'), headers: { 'x-token': token } })); on((i + 1) / n); }
  const t = thumb && await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.onerror = () => r(''); f.readAsDataURL(thumb); }); await again(() => call('/api/finish', { make, token, parts: n, size: blob.size, dur, thumb: t }));
}
export { uuid };
