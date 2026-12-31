// 대본 쓰기 (백그라운드): Claude Opus 5.6 이 상황 설명과 대본을 쓴다. 브라우저는 /api/job 으로 결과를 기다린다
import { MODEL, SYSTEM, SCHEMA, ask, again } from '../../lib/prompt.mjs';
import { tidy, problems } from '../../lib/script.mjs';
import { S, change, who, device, remember, nextAt, okId, month, REWRITES, WAIT, ORIGIN, MONTHLY } from '../../lib/store.mjs';
const PRICE = { input: 4 / 1e6, output: 20 / 1e6 }, cut = (v, n) => String(v ?? '').replace(/\u0000/g, '').trim().slice(0, n);
class Say extends Error { }
async function claude(user, plain) {
  const r = await fetch(`${process.env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com'}/v1/messages`, { method: 'POST', signal: AbortSignal.timeout(240000), headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY || '', 'anthropic-version': '2023-06-01' }, body: JSON.stringify({ model: MODEL, max_tokens: 14000, system: SYSTEM + (plain ? '\n\n설명 없이 JSON 하나만 출력한다. 모양: ' + JSON.stringify(SCHEMA) : ''), messages: [{ role: 'user', content: user }], output_config: { effort: process.env.EFFORT || 'medium', ...(plain ? {} : { format: { type: 'json_schema', schema: SCHEMA } }) } }) });
  const j = await r.json().catch(() => null); if (!r.ok) { console.error('claude', r.status, JSON.stringify(j)?.slice(0, 600)); throw Object.assign(new Error('api ' + r.status), { status: r.status }); } return j;
}
export default async (req, ctx) => {
  let b; try { b = JSON.parse(await req.text()); } catch { return; } const J = S('jobs'); if (!okId(b?.job)) return; const w = who(req, ctx, b); if (!w.id) return;
  let first = false; await change(J, b.job, o => o ? null : (first = true, { state: 'writing', at: Date.now() })); if (!first) return; const fail = m => J.setJSON(b.job, { state: 'error', at: Date.now(), message: m });
  let key, took = false;
  try {
    if (req.headers.get('origin') !== ORIGIN) throw new Say('허용되지 않은 주소에서 온 요청입니다.');
    if (!process.env.ANTHROPIC_API_KEY) throw new Say('서버에 Claude가 연결되어 있지 않습니다. 개발자에게 알려 주세요.');
    const d = await device(w); key = d.key; const wait = nextAt(d.rec); if (wait) throw new Say('이 기기는 이미 영상을 만들었습니다. 3일이 지나면 다시 만들 수 있습니다.');
    const re = b.mode === 'again', idea = cut(b.idea, 700), request = cut(b.request, 400); if (!re && idea.length < 4) throw new Say('어떤 마을인지 조금만 더 적어 주세요.'); if (re && request.length < 2) throw new Say('어떻게 고칠지 적어 주세요.');
    const month1 = month(), u = await S('sys').get('usage-' + month1, { type: 'json' }); if ((u?.usd || 0) >= MONTHLY) throw new Say('이번 달에 쓸 수 있는 대본 횟수를 모두 썼습니다. 다음 달 1일에 다시 열립니다.');
    await change(S('devices'), key, r => { r = r || {}; const n = r.draftAt && Date.now() - r.draftAt < WAIT ? r.drafts || 0 : 0; if (n > REWRITES) throw new Say(`Claude는 영상 하나에 ${REWRITES + 1}번까지 써 줄 수 있습니다. 이제 직접 수정하거나 제작을 눌러 주세요.`); took = true; return { ...r, drafts: n + 1, draftAt: n ? r.draftAt : Date.now() }; }); await remember(w, key);
    const length = [30, 45, 60].includes(+b.length) ? +b.length : 45, user = re ? again({ script: tidy(b.script), request, length }) : ask({ idea, people: cut(b.people, 300), mood: cut(b.mood, 40), length }); let out, usd = 0, last = '';
    for (let i = 0; i < 2 && !out; i++) { let j; try { j = await claude(user, i > 0); } catch (e) { last = e.status || e.name; if ([401, 403, 404].includes(e.status)) break; await new Promise(r => setTimeout(r, 1500)); continue; } const q = j.usage || {}; usd += (q.input_tokens || 0) * PRICE.input + (q.output_tokens || 0) * PRICE.output; if (j.stop_reason === 'refusal') { last = 'refusal'; break; } if (j.stop_reason !== 'end_turn') { last = j.stop_reason; continue; } const t = (j.content || []).filter(c => c.type === 'text').at(-1)?.text || ''; try { const s = tidy(JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1))); if (!problems(s)) out = s; else last = 'empty'; } catch { last = 'json'; } }
    if (usd) await change(S('sys'), 'usage-' + month1, r => ({ usd: (r?.usd || 0) + usd, scripts: (r?.scripts || 0) + 1 })); if (!out) { if (last === 'refusal') throw new Say('이 내용으로는 대본을 쓸 수 없습니다. 상황을 조금 바꿔서 다시 시도해 주세요.'); console.error('no script', last); throw new Error(String(last)); }
    const rec = await S('devices').get(key, { type: 'json' }); await J.setJSON(b.job, { state: 'done', at: Date.now(), script: out, left: Math.max(0, REWRITES + 1 - (rec?.drafts || 0)) });
  } catch (e) {
    if (took && key) await change(S('devices'), key, r => r ? { ...r, drafts: Math.max(0, (r.drafts || 1) - 1) } : null).catch(() => { }); if (!(e instanceof Say)) console.error(e); await fail(e instanceof Say ? e.message : 'Claude가 잠시 응답하지 않습니다. 횟수는 줄지 않았으니 조금 뒤에 다시 눌러 주세요.').catch(() => { });
  }
};
export const config = { path: '/write', background: true };
