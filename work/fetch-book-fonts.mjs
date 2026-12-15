// 下载界面用的两套 Q 版字体并子集化，存到 src/assets/：
//   hm-hand.woff2 = 站酷庆科黄油体 ZCOOL QingKe HuangYou（标题、分组、法术名、HUD 大字；经 Google Fonts text= 子集）
//   hm-book.woff2 = 寒蝉全圆体 ChillRoundF（正文；完整 TTF 固定到仓库提交并校验 SHA256，缓存在系统临时目录，再用 fontTools 本地子集化）
// 两套都是 SIL OFL 1.1，许可文本一并保存到 src/assets/。改了法术名或图鉴文案以后重跑：node work/fetch-book-fonts.mjs
// 寒蝉全圆体的保留字体名是 ChillRoundF / ChillRoundM：子集属于修改版，所以把 name 表里的字体名改成 HM Book，不沿用原名。
// 需要 python + fonttools + brotli（pip install fonttools brotli）；可用 PYTHON 环境变量指定解释器。
import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync, statSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { GAME_TITLE } from '../src/config.js';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36';
const CURL = process.platform === 'win32' ? 'curl.exe' : 'curl';
const HAND_FAMILY = 'ZCOOL QingKe HuangYou';
const CHILL_COMMIT = '4e12ec5671f8b7cb899a50d560d935a33ab8d84b';
const CHILL_SHA256 = 'ebeb471ae9778a26012a18136f8a9ae99450832cd8bb259265684720d60839f0';
const CHILL_FILE = 'ChillRound/ChillRoundF.ttf';
// 依次尝试；下载结果一律按 SHA256 校验，镜像改过内容会被拒收
const CHILL_URLS = [
  `https://cdn.jsdelivr.net/gh/Warren2060/ChillRound@${CHILL_COMMIT}/${CHILL_FILE}`,
  `https://raw.githubusercontent.com/Warren2060/ChillRound/${CHILL_COMMIT}/${CHILL_FILE}`,
  `https://ghfast.top/https://raw.githubusercontent.com/Warren2060/ChillRound/${CHILL_COMMIT}/${CHILL_FILE}`,
];
const ASCII = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('');
const PUNCT = '，。、；：！？（）《》「」“”‘’·…—～｜＋＝％／°';
const uniq = (s) => [...new Set(s)].filter((c) => c !== '\n' && c !== '\r' && c !== '\t').join('');
const cjk = (s) => [...s].filter((c) => c.codePointAt(0) >= 0x2000).join('');
const sha256 = (p) => createHash('sha256').update(readFileSync(p)).digest('hex');

const config = readFileSync('src/config.js', 'utf8');
const book = readFileSync('src/ui/spellbook.js', 'utf8');
const roles = readFileSync('src/roles.js', 'utf8'); // 角色名、特长、大招名 / 说明（图鉴「角色与大招」）
const names = [...(config + roles).matchAll(/name:\s*['"`]([^'"`]+)['"`]/g)].map((m) => m[1]).join('');
// 角色特长标签（trait）在图鉴卡片 / 选角名牌上也用标题字，含 + % 和数字，原样进子集
const traits = [...roles.matchAll(/trait:\s*['"`]([^'"`]+)['"`]/g)].map((m) => m[1]).join('');
// 战斗 HUD（羊皮纸皮肤）也用这两套字：队伍栏 / 技能栏 / 救援提示的文字，加上所有 banner(...) 调用里的横幅文案
const srcFiles = readdirSync('src', { recursive: true }).filter((f) => /\.js$/.test(f)).map((f) => 'src/' + String(f).replaceAll('\\', '/'));
const bannerText = srcFiles.flatMap((f) => readFileSync(f, 'utf8').split('\n').filter((l) => l.includes('banner('))).join('');
// 主菜单 / 选角名牌 / 改键 / 暂停 / 结算页也换成了纸面皮肤，它们的文案一起进正文子集
const hud = ['src/ui/combatHud.js', 'src/ui/hudStyle.js', 'src/ui.js', 'src/ui/rescueStatus.js',
  'src/ui/screens.js', 'src/ui/awards.js', 'src/ui/keybindPanel.js', 'src/ui/pausePanel.js', 'src/keybinds.js'].map((f) => readFileSync(f, 'utf8')).join('');
const handText = uniq(GAME_TITLE + '法术图鉴单元素双组合角色与大招师呆焰圆' + '第波剩余名敌人秒后下一空手就绪老院长倒你' + '暂停一下改键继续考核回主菜单'
  + cjk(bannerText) + names + traits + '0123456789').replace(/\s/g, '');
const bodyText = uniq(ASCII + PUNCT + cjk(config) + cjk(book) + cjk(roles) + cjk(hud) + cjk(bannerText));
mkdirSync('src/assets', { recursive: true });

// 优先 curl：它会走系统代理，Node 自带的 fetch 不会
function curlText(u) {
  const c = spawnSync(CURL, ['-sSL', '--fail', '--max-time', '30', u], { encoding: 'utf8' });
  return c.status === 0 ? c.stdout : '';
}
async function saveLicense(urls, out) {
  for (const u of urls) {
    let t = curlText(u);
    if (!/SIL OPEN FONT LICENSE/i.test(t)) { try { t = await (await fetch(u, { signal: AbortSignal.timeout(10000) })).text(); } catch { t = ''; } }
    if (/SIL OPEN FONT LICENSE/i.test(t)) { writeFileSync(out, t); return 'saved ' + out; }
  }
  return 'skipped ' + out;
}

// 1) 站酷庆科黄油体：Google Fonts 直接按 text= 返回子集
const cssUrl = `https://fonts.googleapis.com/css2?family=${HAND_FAMILY.replaceAll(' ', '+')}&display=swap&text=${encodeURIComponent(handText)}`;
const css = await (await fetch(cssUrl, { headers: { 'User-Agent': UA } })).text();
const urls = [...css.matchAll(/url\((https:[^)]+)\)/g)].map((m) => m[1]);
if (urls.length !== 1) throw new Error(`expected 1 ${HAND_FAMILY} url, got ${urls.length}:\n${css}`);
const hand = Buffer.from(await (await fetch(urls[0])).arrayBuffer());
writeFileSync('src/assets/hm-hand.woff2', hand);
console.log(`hm-hand.woff2 ${hand.length} bytes, ${handText.length} chars`);

// 2) 寒蝉全圆体：完整 TTF（约 9.6MB，不进仓库）缓存在临时目录，校验 SHA256 后用 fontTools 子集化成 woff2
const cacheDir = join(tmpdir(), 'huna-fonts');
mkdirSync(cacheDir, { recursive: true });
const ttf = join(cacheDir, 'ChillRoundF.ttf');
if (!(existsSync(ttf) && sha256(ttf) === CHILL_SHA256)) {
  let ok = false;
  for (const u of CHILL_URLS) {
    console.log('downloading', u);
    rmSync(ttf, { force: true });
    const r = spawnSync(CURL, ['-sSL', '--fail', '--retry', '2', '--max-time', '400', '-o', ttf, u], { stdio: 'inherit' });
    if (r.status === 0 && existsSync(ttf) && sha256(ttf) === CHILL_SHA256) { ok = true; break; }
    console.log(r.status === 0 ? 'SHA256 mismatch, trying next source' : `download failed (${r.status ?? r.error?.message}), trying next source`);
  }
  if (!ok) { rmSync(ttf, { force: true }); throw new Error('ChillRoundF download failed from every source'); }
}
console.log('ChillRoundF ttf', statSync(ttf).size, 'bytes, sha256 ok, at', ttf);
const textFile = join(cacheDir, 'book-text.txt');
writeFileSync(textFile, bodyText, 'utf8');
const py = process.env.PYTHON || 'python';
const out = 'src/assets/hm-book.woff2';
const res = spawnSync(py, ['-m', 'fontTools.subset', ttf, `--text-file=${textFile}`, '--flavor=woff2',
  `--output-file=${out}`, '--layout-features=*', '--no-hinting'], { encoding: 'utf8' });
if (res.status !== 0) throw new Error(`fontTools subset failed (${res.status}):\n${res.stderr || res.error}`);
// 保留字体名不能用在修改版上：把字体名相关的 name 记录换成 HM Book（版权和许可记录保留）
const RENAME = [
  'import sys',
  'from fontTools.ttLib import TTFont',
  'f = TTFont(sys.argv[1]); n = f["name"]',
  'for i in (1, 2, 3, 4, 6, 16, 17, 18, 21, 22): n.removeNames(nameID=i)',
  'for i, v in ((1, "HM Book"), (2, "Regular"), (3, "HM Book Regular; huna-magic subset"), (4, "HM Book Regular"), (6, "HMBook-Regular")): n.setName(v, i, 3, 1, 0x409)',
  'f.save(sys.argv[1])',
].join('\n');
const ren = spawnSync(py, ['-c', RENAME, out], { encoding: 'utf8' });
if (ren.status !== 0) throw new Error(`rename failed (${ren.status}):\n${ren.stderr || ren.error}`);
console.log(`hm-book.woff2 ${statSync(out).size} bytes, ${bodyText.length} chars`);

console.log('license', await saveLicense([
  'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/zcoolqingkehuangyou/OFL.txt',
  'https://raw.githubusercontent.com/google/fonts/main/ofl/zcoolqingkehuangyou/OFL.txt',
], 'src/assets/hm-hand-OFL.txt'));
// LICENSE 是字体提交之后才加进仓库的（2023-11-15），单独固定到那次提交
const CHILL_LICENSE_COMMIT = 'aec19cfcafaf483d5ab7c87f68bb8b2a5f68ac9d';
console.log('license', await saveLicense([
  `https://cdn.jsdelivr.net/gh/Warren2060/ChillRound@${CHILL_LICENSE_COMMIT}/LICENSE`,
  `https://raw.githubusercontent.com/Warren2060/ChillRound/${CHILL_LICENSE_COMMIT}/LICENSE`,
  `https://ghfast.top/https://raw.githubusercontent.com/Warren2060/ChillRound/${CHILL_LICENSE_COMMIT}/LICENSE`,
], 'src/assets/hm-book-OFL.txt'));
if (/LXGW|kose/i.test(readFileSync('src/assets/hm-book-OFL.txt', 'utf8'))) throw new Error('hm-book-OFL.txt still holds the old Xiaolai license');
