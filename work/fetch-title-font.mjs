// 下载标题字体（站酷快乐体 ZCOOL KuaiLe，SIL OFL 1.1），只子集化标题会用到的字，存到 src/assets/。
// 标题文字改了以后重跑：node work/fetch-title-font.mjs
import { readFileSync, readdirSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36';
const FIXED = '胡闹魔法全员变成纸片勉强及格胡闹法术图鉴开始考核再来一局第波开始！：0123456789';
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : p.endsWith('.js') ? [p] : []; });
// 波次横幅标题：config 里的 WAVES[].title + 代码里所有 banner('...') 字面量
let found = '';
for (const f of walk('src')) {
  const src = readFileSync(f, 'utf8');
  for (const m of src.matchAll(/banner\(\s*['`]([^'`]+)['`]/g)) found += m[1];
  if (f.endsWith('config.js')) for (const m of src.matchAll(/title:\s*'([^']+)'/g)) found += m[1];
}
const text = [...new Set([...FIXED, ...found])].filter((c) => /[^\s$\{\}]/.test(c)).join('');
const css = await (await fetch(`https://fonts.googleapis.com/css2?family=ZCOOL+KuaiLe&display=swap&text=${encodeURIComponent(text)}`, { headers: { 'User-Agent': UA } })).text();
const urls = [...css.matchAll(/url\((https:[^)]+)\)/g)].map((m) => m[1]);
if (urls.length !== 1) throw new Error(`expected 1 font url, got ${urls.length}:\n${css}`);
const buf = Buffer.from(await (await fetch(urls[0])).arrayBuffer());
mkdirSync('src/assets', { recursive: true });
writeFileSync('src/assets/hm-title.woff2', buf);
let license = 'skipped';
try {
  const ofl = await (await fetch('https://raw.githubusercontent.com/google/fonts/main/ofl/zcoolkuaile/OFL.txt')).text();
  if (ofl.includes('SIL')) { writeFileSync('src/assets/hm-title-OFL.txt', ofl); license = 'saved'; }
} catch (e) { license = 'fail ' + e.message; }
console.log(`font ${buf.length} bytes, ${text.length} chars: ${text}`);
console.log(`license ${license}`);
