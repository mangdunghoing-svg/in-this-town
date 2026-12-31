// 읽기용 글로 바꾸기: 숫자·기호를 한국어 발음으로
const D = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'], N1 = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉'], N10 = ['', '열', '스물', '서른', '마흔', '쉰', '예순', '일흔', '여든', '아흔'];
function sino(n) { n = Math.floor(n); if (!n) return '영'; let out = '', u = 0; for (; n; n = Math.floor(n / 1e4), u++) { let q = n % 1e4, s = ''; if (!q) continue; ['천', '백', '십', ''].forEach((k, i) => { const d = Math.floor(q / 10 ** (3 - i)) % 10; if (d) s += (d === 1 && k ? '' : D[d]) + k; }); out = (u === 1 && s === '일' ? '' : s) + ['', '만', '억', '조'][u] + (out ? ' ' + out : ''); } return out; }
function native(n) { if (n < 1 || n > 99) return sino(n); if (n === 20) return '스무'; return N10[Math.floor(n / 10)] + N1[n % 10]; }
const COUNT = '시간|시|명|살|개월|개|번째|번|마리|잔|장|대|그릇|송이|켤레|벌|채|가지|바퀴|군데|달|사람|알|줄|곡|모금|입';
export function readable(t) {
  return String(t).replace(/\*/g, '').replace(/(\d),(?=\d{3})/g, '$1').replace(/(\d+)\s*%/g, (_, a) => sino(+a) + ' 퍼센트').replace(/(\d+)\.(\d+)/g, (_, a, b) => sino(+a) + ' 점 ' + [...b].map(c => c === '0' ? '영' : D[+c]).join(' '))
    .replace(/([1-9])0대(?=[가-힣\s.,!?]|$)/g, (_, a) => sino(+a * 10) + '대').replace(/\b10월/g, '시월').replace(/\b6월/g, '유월')
    .replace(new RegExp(`(\\d{1,2})\\s*(${COUNT})(?![가-힣]*월)`, 'g'), (_, a, u) => (u === '개월' ? sino(+a) : native(+a)) + ' ' + u).replace(/\d+/g, a => a.length > 13 ? [...a].map(c => D[+c] || '영').join(' ') : sino(+a))
    .replace(/~+/g, ' ').replace(/ㅋ+/g, '크크').replace(/ㅎ+/g, '흐흐').replace(/[ㄱ-ㅎㅏ-ㅣ]/g, '').replace(/…|\.{2,}/g, ', ').replace(/[^\p{L}\p{M}\p{N}\s.,!?'"-]/gu, ' ').replace(/([!?])[!?]+/g, '$1').replace(/\s+/g, ' ').replace(/ ([,.!?])/g, '$1').replace(/^[\s,.!?]+/, '').trim();
}
/** 등장인물 → 목소리. sid 0~4 여성, 5~9 남성 */
const V = { boy: [5, 1.3, 1.06], girl: [1, 1.14, 1.06], man: [8, 1, 1.08], woman: [3, 1, 1.08], grandpa: [9, .94, .98], grandma: [4, .97, .98] };
const SP = { duck: 1.16, fish: .94, cat: 1.18, dog: 1.05, bear: .84, frog: .9, robot: .96, ghost: 1.08, alien: 1.34 };
export function voiceOf(c, look, dup = 0) { if (!c) return { sid: 7, pitch: 1, speed: 1.14 }; const [sid, p, s] = V[c.kind] || V.boy, alt = { 5: 8, 1: 0, 8: 5, 3: 2, 9: 6, 4: 2 }; return { sid: dup % 2 ? alt[sid] : sid, pitch: p * (SP[look] || 1) * (1 + [0, .04, -.05, .08][dup % 4]), speed: s }; }
