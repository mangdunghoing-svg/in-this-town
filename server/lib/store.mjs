import { getStore } from '@netlify/blobs';
import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
export const DAY = 86400e3, WAIT = 3 * DAY, REWRITES = 3, HOLD = 6 * 3600e3, PART = 3 * 1024 * 1024, MAXPARTS = 30;
/** 이 주소에서 연 사이트의 요청만 받는다. 이번 달 Claude 비용이 이 금액(달러)에 닿으면 대본 쓰기를 멈춘다 */
export const ORIGIN = process.env.ALLOW_ORIGIN || 'https://mangdunghoing-svg.github.io', MONTHLY = +(process.env.MONTHLY_USD || 1.1);
export const S = n => getStore({ name: n, consistency: 'strong' });
export const sha = (...a) => createHash('sha256').update(a.join('\n')).digest('hex');
export const rand = n => randomBytes(n).toString('base64url');
export const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };
export const hashPw = (pw, salt) => scryptSync(pw, salt, 32).toString('hex');
/** 읽고-고치고-쓰기를 겹치지 않게. fn 이 null 을 돌려주면 쓰지 않는다 */
export async function change(store, key, fn) { for (let i = 0; i < 6; i++) { const r = await store.getWithMetadata(key, { type: 'json' }), v = await fn(r?.data ?? null); if (v == null) return r?.data ?? null; const w = await store.setJSON(key, v, r ? { onlyIfMatch: r.etag } : { onlyIfNew: true }); if (w?.modified !== false) return v; await new Promise(q => setTimeout(q, 40 + Math.random() * 120)); } throw new Error('busy'); }
export const okId = s => typeof s === 'string' && /^[\w-]{16,64}$/.test(s);
export const month = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 7);
/** 같은 기기인지: 저장해 둔 기기 번호 + (기기 특징 + 인터넷 주소) 둘 중 하나라도 같으면 같은 기기로 본다. 원래 값은 남기지 않고 해시만 저장한다 */
export function who(req, ctx, b) { const ip = ctx?.ip || req.headers.get('x-nf-client-connection-ip') || '', id = okId(b.device) ? 'd-' + sha('device', b.device).slice(0, 32) : null; return { id, alt: b.print ? 'p-' + sha('print', String(b.print).slice(0, 600), ip).slice(0, 32) : null }; }
export const codeOf = id => { const h = id.slice(2, 10).toUpperCase(); return h.slice(0, 4) + '-' + h.slice(4, 8); };
export async function device(w) { const D = S('devices'); let a = await D.get(w.id, { type: 'json' }); const link = w.alt ? await D.get(w.alt, { type: 'json' }) : null; if (!a && link?.to && link.to !== w.id && Date.now() - link.at < WAIT) { const o = await D.get(link.to, { type: 'json' }); if (o) return { key: link.to, rec: o }; } return { key: w.id, rec: a || {} }; }
export async function remember(w, key) { if (w.alt) await S('devices').setJSON(w.alt, { to: key, at: Date.now() }); }
export const nextAt = r => r?.madeAt && r.madeAt + WAIT > Date.now() ? r.madeAt + WAIT : 0;
