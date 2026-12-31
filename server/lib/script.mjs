// src/script.js 의 사본 (build.mjs 가 만든다)
// 대본 규칙: 화면·서버·Claude가 함께 쓰는 목록과 정리 함수 (이 파일은 다른 파일을 불러오지 않는다)
export const E = {
  kind: ['boy', 'girl', 'man', 'woman', 'grandpa', 'grandma'],
  look: ['human', 'duck', 'fish', 'cat', 'dog', 'bear', 'frog', 'robot', 'ghost', 'alien'],
  hair: ['neat', 'curly', 'bowl', 'shaggy', 'short', 'spiky', 'long', 'pony', 'bun', 'perm', 'bald'],
  hat: ['none', 'cap', 'straw', 'crown', 'police', 'chef', 'party', 'helmet'],
  place: ['gate', 'square', 'alley', 'park', 'forest', 'sea', 'farm', 'classroom', 'home', 'shop', 'hall', 'lab'],
  time: ['morning', 'day', 'sunset', 'night'],
  weather: ['clear', 'rain', 'snow', 'fog', 'storm'],
  act: ['stand', 'talk', 'walk', 'run', 'leave', 'jump', 'dance', 'wave', 'sit', 'cry', 'laugh', 'shock', 'sleep', 'point', 'fall', 'bow', 'spin', 'sing', 'cheer', 'sneak', 'fly', 'eat', 'fight', 'clap', 'shiver', 'transform', 'vanish', 'appear', 'think', 'salute', 'push', 'cower', 'flex', 'pose'],
  face: ['normal', 'happy', 'joy', 'sad', 'angry', 'shock', 'curious', 'smug', 'love', 'sleepy', 'dizzy'],
  prop: ['none', 'mic', 'leek', 'broom', 'fish', 'book', 'phone', 'money', 'flag', 'umbrella', 'guitar', 'food', 'megaphone', 'trophy', 'sign', 'camera', 'box', 'ball', 'flower', 'sword'],
  cam: ['wide', 'medium', 'close', 'low', 'high', 'orbit', 'push', 'pull', 'follow', 'shake'],
  fx: ['none', 'confetti', 'hearts', 'sparkle', 'money', 'question', 'exclaim', 'lightning', 'fire', 'spotlight', 'speedlines', 'alarm', 'freeze', 'gloom'],
  sfx: ['none', 'boom', 'ding', 'whoosh', 'womp', 'drumroll', 'clap', 'quack', 'pop', 'scratch', 'thunder', 'bell', 'siren', 'boing', 'cash', 'crow', 'heart', 'cheer'],
  music: ['keep', 'cheerful', 'mystery', 'tense', 'sad', 'festive', 'stop'],
};
/** 화면에 보여 줄 한국어 이름 */
export const KO = {
  place: { gate: '마을 입구', square: '마을 광장', alley: '골목길', park: '공원', forest: '숲', sea: '바닷가', farm: '논밭', classroom: '교실', home: '집', shop: '마을 슈퍼', hall: '마을회관 무대', lab: '비밀 기지' },
  time: { morning: '아침', day: '낮', sunset: '해 질 녘', night: '밤' }, weather: { clear: '맑음', rain: '비', snow: '눈', fog: '안개', storm: '폭풍' },
  look: { human: '사람', duck: '장야즈', fish: '고등어', cat: '고양이', dog: '강아지', bear: '곰', frog: '개구리', robot: '로봇', ghost: '유령', alien: '외계인' },
  kind: { boy: '남자아이', girl: '여자아이', man: '아저씨', woman: '아주머니', grandpa: '할아버지', grandma: '할머니' },
};
export const NARR = '나레이션';
const str = (v, n) => String(v ?? '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n), pick = (k, v, d) => E[k].includes(v) ? v : d, arr = v => Array.isArray(v) ? v : [], hex = v => /^#[0-9a-f]{6}$/i.test(v || '') ? v.toLowerCase() : '';
/** 어디서 온 대본이든 엔진이 안전하게 그릴 수 있는 모양으로 고친다 */
export function tidy(s) {
  s = s && typeof s === 'object' ? s : {}; const seen = new Set();
  const cast = arr(s.cast).slice(0, 8).map((c, i) => { let name = str(c?.name, 12) || `주민 ${i + 1}`; if (name === NARR) name = '주민'; while (seen.has(name)) name += '2'; seen.add(name); return { name, kind: pick('kind', c.kind, 'boy'), look: pick('look', c.look, 'human'), hair: pick('hair', c.hair, 'neat'), hairColor: hex(c.hairColor), top: hex(c.top), bottom: hex(c.bottom), hat: pick('hat', c.hat, 'none'), glasses: !!c.glasses, sash: str(c.sash, 8), role: str(c.role, 60) }; });
  const has = n => cast.some(c => c.name === n);
  let chars = 0; const shots = [];
  for (const q of arr(s.shots).slice(0, 26)) {
    if (!q || typeof q !== 'object') continue;
    const say = arr(q.say).slice(0, 4).map(l => ({ who: str(l?.who, 12), text: str(l?.text, 120) })).filter(l => l.text.replace(/[*\s]/g, '')).map(l => ({ ...l, who: has(l.who) ? l.who : NARR }));
    const on = []; for (const a of arr(q.on).slice(0, 5)) if (has(a?.who) && !on.some(b => b.who === a.who)) on.push({ who: a.who, act: pick('act', a.act, 'stand'), face: pick('face', a.face, 'normal'), prop: pick('prop', a.prop, 'none'), text: str(a.text, 16), as: pick('look', a.as, '') });
    const n = say.reduce((k, l) => k + l.text.length, 0); if (chars + n > 760) break; chars += n;
    shots.push({ place: pick('place', q.place, 'square'), time: pick('time', q.time, 'day'), weather: pick('weather', q.weather, 'clear'), cam: pick('cam', q.cam, 'medium'), say, on, crowd: Math.max(0, Math.min(8, Math.round(+q.crowd || 0))), crowdAct: pick('act', q.crowdAct, 'stand'), crowdAs: pick('look', q.crowdAs, 'human'), board: str(q.board, 40), fx: pick('fx', q.fx, 'none'), sfx: pick('sfx', q.sfx, 'none'), music: pick('music', q.music, 'keep') });
  }
  return { title: str(s.title, 40) || '이 마을은', situation: str(s.situation, 500), cast, shots };
}
export const problems = s => !s.shots.length ? '장면이 하나도 없습니다.' : !s.shots.some(q => q.say.length) ? '대사가 하나도 없습니다.' : '';
/** 읽는 데 걸리는 대략의 초 */
export const seconds = s => Math.round(s.shots.reduce((t, q) => t + (q.say.length ? q.say.reduce((a, l) => a + l.text.replace(/[*\s]/g, '').length / 6.4 + .3, .25) : 1.7), 1));
