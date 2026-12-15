// 下载标题字体（站酷庆科黄油体 ZCOOL QingKe HuangYou，SIL OFL 1.1），只子集化标题会用到的字，存到 src/assets/。
// 标题文字改了以后重跑：node work/fetch-title-font.mjs
import { readFileSync, readdirSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { GAME_TITLE } from '../src/config.js';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36';
const FAMILY = 'ZCOOL QingKe HuangYou';
const FIXED = GAME_TITLE + '全员变成纸片勉强及格法术图鉴开始考核再来一局第波开始！：0123456789';
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : p.endsWith('.js') ? [p] : []; });
// 波次横幅标题：config 里的 WAVES[].title + 代码里所有 banner('...') 字面量
let found = '';
for (const f of walk('src')) {
  const src = readFileSync(f, 'utf8');
  for (const m of src.matchAll(/banner\(\s*['`]([^'`]+)['`]/g)) found += m[1];
  if (f.endsWith('config.js')) for (const m of src.matchAll(/title:\s*'([^']+)'/g)) found += m[1];
}
const text = [...new Set([...FIXED, ...found])].filter((c) => /[^\s$\{\}]/.test(c)).join('');
const css = await (await fetch(`https://fonts.googleapis.com/css2?family=${FAMILY.replaceAll(' ', '+')}&display=swap&text=${encodeURIComponent(text)}`, { headers: { 'User-Agent': UA } })).text();
const urls = [...css.matchAll(/url\((https:[^)]+)\)/g)].map((m) => m[1]);
if (urls.length !== 1) throw new Error(`expected 1 font url, got ${urls.length}:\n${css}`);
const buf = Buffer.from(await (await fetch(urls[0])).arrayBuffer());
mkdirSync('src/assets', { recursive: true });
writeFileSync('src/assets/hm-title.woff2', buf);
// 许可文本：先 jsDelivr，再 GitHub raw（优先 curl，它走系统代理）
let license = 'skipped';
for (const u of ['https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/zcoolqingkehuangyou/OFL.txt',
  'https://raw.githubusercontent.com/google/fonts/main/ofl/zcoolqingkehuangyou/OFL.txt']) {
  const c = spawnSync(process.platform === 'win32' ? 'curl.exe' : 'curl', ['-sSL', '--fail', '--max-time', '30', u], { encoding: 'utf8' });
  if (c.status === 0 && c.stdout.includes('SIL')) { writeFileSync('src/assets/hm-title-OFL.txt', c.stdout); license = 'saved'; break; }
}
console.log(`font ${buf.length} bytes, ${text.length} chars: ${text}`);
console.log(`license ${license}`);
