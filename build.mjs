// 사이트 묶기: node build.mjs → docs/
import { build } from 'esbuild'; import fs from 'node:fs'; import path from 'node:path';
const N = 'node_modules/', D = 'docs/', cp = (a, b) => { fs.mkdirSync(path.dirname(D + b), { recursive: true }); fs.copyFileSync(a, D + b); };
const V = process.env.VOICE || '../tts/sherpa-onnx-supertonic-tts-int8-2026-03-06/';
fs.mkdirSync(D, { recursive: true }); for (const f of ['korean', 'latin']) cp(N + `@fontsource/black-han-sans/files/black-han-sans-${f}-400-normal.woff2`, `fonts/black-han-sans-${f}.woff2`);
for (const f of ['ort-wasm-simd-threaded.wasm', 'ort-wasm-simd-threaded.mjs']) cp(N + 'onnxruntime-web/dist/' + f, 'ort/' + f);
if (fs.existsSync(V)) { for (const f of ['duration_predictor', 'text_encoder', 'vector_estimator', 'vocoder']) cp(V + f + '.int8.onnx', `voice/${f}.onnx`); cp(V + 'unicode_indexer.bin', 'voice/unicode_indexer.bin'); cp(V + 'voice.bin', 'voice/voice.bin'); }
const P = N + 'pretendard/dist/web/variable/'; fs.cpSync(P + 'woff2-dynamic-subset', D + 'fonts/p', { recursive: true }); fs.writeFileSync(D + 'fonts/pretendard.css', fs.readFileSync(P + 'pretendardvariable-dynamic-subset.css', 'utf8').replaceAll('./woff2-dynamic-subset/', './p/'));
for (const f of fs.readdirSync('src/ui')) if (!f.endsWith('.js')) cp('src/ui/' + f, f);
const o = { bundle: true, minify: true, format: 'esm', target: 'es2022', legalComments: 'none', logLevel: 'warning' };
await build({ ...o, entryPoints: { app: 'src/ui/app.js' }, outdir: D + 'js', splitting: true, chunkNames: '[name]-[hash]' });
await build({ ...o, entryPoints: ['src/audio/tts-worker.js'], outfile: D + 'voice.js', format: 'iife' });
fs.writeFileSync('server/lib/script.mjs', '// src/script.js 의 사본 (build.mjs 가 만든다)\n' + fs.readFileSync('src/script.js', 'utf8'));
// 고친 파일이 바로 보이도록 주소 뒤에 내용 표시를 붙인다
const { createHash } = await import('node:crypto'), tag = f => createHash('sha1').update(fs.readFileSync(D + f)).digest('hex').slice(0, 8); fs.writeFileSync(D + 'index.html', fs.readFileSync(D + 'index.html', 'utf8').replace('js/app.js', 'js/app.js?v=' + tag('js/app.js')).replace('"style.css"', `"style.css?v=${tag('style.css')}"`));
