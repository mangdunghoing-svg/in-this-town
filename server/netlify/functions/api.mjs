// 나머지 전부: 기기 상태, 제작 시작(3일에 한 번), 영상 받기, 개발자 앱
import { tidy, problems } from '../../lib/script.mjs';
import { S, sha, rand, same, hashPw, change, who, device, remember, nextAt, okId, codeOf, month, REWRITES, WAIT, HOLD, PART, MAXPARTS, DAY, ORIGIN, MONTHLY } from '../../lib/store.mjs';
import { DEV_KEY_HASH } from '../../lib/devkey.mjs';
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET,POST,PUT,DELETE,OPTIONS', 'access-control-allow-headers': 'content-type,x-token,x-dev-key,authorization', 'access-control-max-age': '86400', 'cache-control': 'no-store' };
const json = (o, status = 200) => Response.json(o, { status, headers: CORS }), no = (m, s = 400) => json({ error: m }, s);
export default async (req, ctx) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS }); const u = new URL(req.url), p = u.pathname.replace(/^\/api\/?/, '').split('/').filter(Boolean);
  try {
    if (p[0] === 'dev') return await dev(req, ctx, p.slice(1));
    if (p[0] === 'health') return json({ ok: true, ai: !!process.env.ANTHROPIC_API_KEY });
    if (p[0] === 'job' && req.method === 'GET') { const id = u.searchParams.get('id'); if (!okId(id)) return no('잘못된 요청입니다.'); const j = await S('jobs').get(id, { type: 'json' }); if (!j) return json({ state: 'waiting' }); if (j.state === 'writing' && Date.now() - j.at > 6 * 60e3) return json({ state: 'error', message: '시간이 너무 오래 걸려 멈췄습니다. 다시 눌러 주세요.' }); return json(j); }
    if (p[0] === 'part' && req.method === 'PUT') return await part(req, p[1], +p[2]);
    if (req.method !== 'POST') return no('없는 주소입니다.', 404); const text = await req.text(); if (text.length > 4e5) return no('요청이 너무 큽니다.', 413); const b = JSON.parse(text || '{}');
    if (p[0] === 'status') return await status(req, ctx, b); if (p[0] === 'start') return await start(req, ctx, b); if (p[0] === 'finish') return await finish(b); return no('없는 주소입니다.', 404);
  } catch (e) { if (e instanceof SyntaxError) return no('잘못된 요청입니다.'); console.error(e); return no('서버에 문제가 생겼습니다. 잠시 뒤 다시 시도해 주세요.', 500); }
};
async function status(req, ctx, b) { const w = who(req, ctx, b); if (!w.id) return no('기기 번호가 없습니다.'); const { key, rec } = await device(w), used = rec.draftAt && Date.now() - rec.draftAt < WAIT ? rec.drafts || 0 : 0, us = await S('sys').get('usage-' + month(), { type: 'json' }); return json({ code: codeOf(key), nextAt: nextAt(rec), left: Math.max(0, REWRITES + 1 - used), open: (us?.usd || 0) < MONTHLY, now: Date.now() }); }
/** 제작 버튼: 여기서 3일 제한이 시작된다. 같은 작업을 이어 하는 것은 6시간까지 허용 */
async function start(req, ctx, b) {
  if (req.headers.get('origin') !== ORIGIN) return no('허용되지 않은 주소에서 온 요청입니다.', 403); const w = who(req, ctx, b); if (!w.id || !okId(b.make)) return no('기기 번호가 없습니다.'); const s = tidy(b.script), bad = problems(s); if (bad) return no(bad); const { key } = await device(w), token = rand(24); let wait = 0;
  await change(S('devices'), key, r => { r = r || {}; if (r.make === b.make && !r.done && Date.now() - r.madeAt < HOLD) return { ...r, token: sha(token) }; wait = nextAt(r); return wait ? null : { ...r, make: b.make, madeAt: Date.now(), done: false, token: sha(token), drafts: 0, draftAt: 0 }; }); if (wait) return json({ error: '이 기기는 3일에 한 번만 만들 수 있습니다.', nextAt: wait }, 429);
  await remember(w, key); await S('makes').setJSON(b.make, { device: key, token: sha(token), script: s, at: Date.now() }); return json({ token, part: PART, nextAt: Date.now() + WAIT });
}
async function part(req, id, n) { if (!okId(id) || !(n >= 0 && n < MAXPARTS)) return no('잘못된 요청입니다.'); const m = await S('makes').get(id, { type: 'json' }); if (!m || m.done || !same(m.token, sha(req.headers.get('x-token') || ''))) return no('업로드 권한이 없습니다.', 403); if (Date.now() - m.at > HOLD * 2) return no('업로드 시간이 지났습니다.', 403); const a = await req.arrayBuffer(); if (!a.byteLength || a.byteLength > PART + 1024) return no('조각 크기가 맞지 않습니다.', 413); if (n === 0 && Buffer.from(a, 4, 4).toString('latin1') !== 'ftyp') return no('영상 파일이 아닙니다.'); await S('parts').set(`${id}/${n}`, a, { metadata: { size: a.byteLength } }); return json({ ok: true, size: a.byteLength }); }
/** 개발자 앱 알림용: 최근 영상의 번호·시각·제목만 따로 적어 둔다 (15분마다 확인해도 가볍도록) */
const latest = f => change(S('sys'), 'latest', o => ({ items: f(o?.items || []).slice(0, 30) })).catch(e => console.error('latest', e));
async function finish(b) {
  if (!okId(b.make)) return no('잘못된 요청입니다.'); const m = await S('makes').get(b.make, { type: 'json' }); if (!m || !same(m.token, sha(b.token || ''))) return no('업로드 권한이 없습니다.', 403); if (m.done) return json({ ok: true }); const parts = Math.round(+b.parts), size = Math.round(+b.size); if (!(parts > 0 && parts <= MAXPARTS && size > 0)) return no('잘못된 요청입니다.');
  let sum = 0; for (let i = 0; i < parts; i++) { const q = await S('parts').getMetadata(`${b.make}/${i}`); if (!q) return json({ error: '빠진 조각이 있습니다.', missing: i }, 409); sum += q.metadata.size; } if (sum !== size) return no('파일 크기가 맞지 않습니다.', 409); const thumb = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]{100,40000}$/.test(b.thumb || '') ? b.thumb : '';
  await S('videos').setJSON(b.make, { id: b.make, at: Date.now(), title: m.script.title, situation: m.script.situation, script: m.script, dur: Math.min(180, Math.max(0, +b.dur || 0)), size, parts, code: codeOf(m.device), device: m.device, thumb }); await S('makes').setJSON(b.make, { ...m, script: undefined, done: true }); await change(S('devices'), m.device, r => r ? { ...r, done: true } : null); await latest(l => [{ id: b.make, at: Date.now(), title: m.script.title }, ...l]); return json({ ok: true });
}
/* ---------- 개발자 앱 ---------- 앱에 들어 있는 열쇠 + 직접 정한 비밀번호가 모두 맞아야 한다 */
async function dev(req, ctx, p) {
  const Y = S('sys'); if (!same(sha(req.headers.get('x-dev-key') || ''), DEV_KEY_HASH)) return no('개발자 앱에서만 열 수 있습니다.', 403);
  if (p[0] === 'login' && req.method === 'POST') { const { password: pw } = JSON.parse(await req.text() || '{}'); const tries = 'tries-' + sha(ctx?.ip || '').slice(0, 16); const T = await Y.get(tries, { type: 'json' }); if (T && T.n >= 8 && Date.now() - T.at < 15 * 60e3) return no('비밀번호를 여러 번 틀렸습니다. 15분 뒤에 다시 시도해 주세요.', 429); if (typeof pw !== 'string' || pw.length < 6 || pw.length > 100) return no('비밀번호는 6자 이상이어야 합니다.'); let fresh = false, ok = false; await change(Y, 'password', o => { if (o) { ok = same(o.hash, hashPw(pw, o.salt)); return null; } const salt = rand(12); fresh = ok = true; return { salt, hash: hashPw(pw, salt), at: Date.now() }; }); if (!ok) { await Y.setJSON(tries, { n: (T && Date.now() - T.at < 15 * 60e3 ? T.n : 0) + 1, at: Date.now() }); return no('비밀번호가 맞지 않습니다.', 401); } await Y.delete(tries); const t = rand(32); await S('sessions').setJSON(sha(t), { until: Date.now() + 90 * DAY }); return json({ session: t, fresh }); }
  if (p[0] === 'state') return json({ hasPassword: !!(await Y.get('password', { type: 'json' })) });
  const k = sha((req.headers.get('authorization') || '').replace(/^Bearer /, '')), ses = await S('sessions').get(k, { type: 'json' }); if (!ses || ses.until < Date.now()) return no('다시 로그인해 주세요.', 401); const V = S('videos');
  if (p[0] === 'logout') { await S('sessions').delete(k); return json({ ok: true }); }
  if (p[0] === 'latest') return json({ items: (await Y.get('latest', { type: 'json' }))?.items || [] });
  if (p[0] === 'videos' && !p[1]) { const { blobs } = await V.list(), all = (await Promise.all(blobs.map(b => V.get(b.key, { type: 'json' })))).filter(Boolean).sort((a, b) => b.at - a.at); const total = all.reduce((n, v) => n + v.size, 0), count = all.length; all.length = Math.min(count, 120); const us = await Y.get('usage-' + month(), { type: 'json' }); return json({ videos: all.map(({ script, device: d, ...v }) => ({ ...v, shots: script?.shots?.length || 0 })), count, total, usage: { usd: us?.usd || 0, scripts: us?.scripts || 0, cap: MONTHLY } }); }
  if (p[0] === 'videos') { const v = okId(p[1]) ? await V.get(p[1], { type: 'json' }) : null; if (!v) return no('영상을 찾을 수 없습니다.', 404); if (p[2] === 'part') { const a = await S('parts').get(`${v.id}/${+p[3]}`, { type: 'stream' }); return a ? new Response(a, { headers: { ...CORS, 'content-type': 'application/octet-stream' } }) : no('영상 조각을 찾을 수 없습니다.', 404); } if (req.method === 'DELETE') { for (let i = 0; i < v.parts; i++) await S('parts').delete(`${v.id}/${i}`); await S('makes').delete(v.id); await V.delete(v.id); await latest(l => l.filter(x => x.id !== v.id)); return json({ ok: true }); } return json({ script: v.script }); }
  if (p[0] === 'unlock' && req.method === 'POST') { const { code } = JSON.parse(await req.text() || '{}'), c = String(code || '').toLowerCase().replace(/[^0-9a-f]/g, ''); if (c.length !== 8) return no('기기 번호는 영문과 숫자 8자리입니다.'); const D = S('devices'), { blobs } = await D.list({ prefix: 'd-' + c }); if (!blobs.length) return no('그 번호의 기기를 찾을 수 없습니다.', 404); for (const x of blobs) await change(D, x.key, r => r ? { ...r, madeAt: 0, drafts: 0, draftAt: 0 } : null); return json({ ok: true }); }
  return no('없는 주소입니다.', 404);
}
export const config = { path: '/api/*' };
