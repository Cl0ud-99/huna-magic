import { readdirSync } from 'node:fs';
// 下载界面用的两套 Q 版字体并子集化，存到 src/assets/：
//   hm-hand.woff2 = 站酷快乐体 ZCOOL KuaiLe（标题、分组、法术名、HUD 大字；经 Google Fonts text= 子集）
//   hm-book.woff2 = 小赖 Xiaolai（正文；下载完整 TTF 到系统临时目录，再用 fontTools 本地子集化）
// 两套都是 SIL OFL 1.1，许可文本一并保存到 src/assets/。改了法术名或图鉴文案以后重跑：node work/fetch-book-fonts.mjs
// 需要 python + fonttools + brotli（pip install fonttools brotli）；可用 PYTHON 环境变量指定解释器。
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36';
const XIAOLAI_VER = 'v3.126';
const XIAOLAI_URL = `https://github.com/lxgw/kose-font/releases/download/${XIAOLAI_VER}/Xiaolai-Regular.ttf`;
const ASCII = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('');
const PUNCT = '，。、；：！？（）《》「」“”‘’·…—～｜＋＝％／°';
const uniq = (s) => [...new Set(s)].filter((c) => c !== '\n' && c !== '\r' && c !== '\t').join('');
const cjk = (s) => [...s].filter((c) => c.codePointAt(0) >= 0x2000).join('');

const config = readFileSync('src/config.js', 'utf8');
const book = readFileSync('src/ui/spellbook.js', 'utf8');
const roles = readFileSync('src/roles.js', 'utf8'); // 角色名、特长、大招名 / 说明（图鉴「角色与大招」）
const names = [...(config + roles).matchAll(/name:\s*['"`]([^'"`]+)['"`]/g)].map((m) => m[1]).join('');
// 角色特长标签（trait）在图鉴卡片 / 选角名牌上也用手写字，含 + % 和数字，原样进子集
const traits = [...roles.matchAll(/trait:\s*['"`]([^'"`]+)['"`]/g)].map((m) => m[1]).join('');
// 战斗 HUD（羊皮纸皮肤）也用这两套字：队伍栏 / 技能栏 / 救援提示的文字，加上所有 banner(...) 调用里的横幅文案
const srcFiles = readdirSync('src', { recursive: true }).filter((f) => /\.js$/.test(f)).map((f) => 'src/' + String(f).replaceAll('\\', '/'));
const bannerText = srcFiles.flatMap((f) => readFileSync(f, 'utf8').split('\n').filter((l) => l.includes('banner('))).join('');
// 主菜单 / 选角名牌 / 改键 / 暂停 / 结算页也换成了纸面皮肤，它们的文案一起进正文子集
const hud = ['src/ui/combatHud.js', 'src/ui/hudStyle.js', 'src/ui.js', 'src/ui/rescueStatus.js',
  'src/ui/screens.js', 'src/ui/awards.js', 'src/ui/keybindPanel.js', 'src/ui/pausePanel.js', 'src/keybinds.js'].map((f) => readFileSync(f, 'utf8')).join('');
const handText = uniq('胡闹法术图鉴单元素双组合角色与大招师呆焰圆' + '第波剩余名敌人秒后下一空手就绪老院长倒你' + '暂停一下改键继续考核回主菜单'
  + cjk(bannerText) + names + traits + '0123456789').replace(/\s/g, '');
const bodyText = uniq(ASCII + PUNCT + cjk(config) + cjk(book) + cjk(roles) + cjk(hud) + cjk(bannerText));
mkdirSync('src/assets', { recursive: true });

async function saveLicense(urls, out) {
  for (const u of urls) {
    // 同样优先 curl（走系统代理）
    const c = spawnSync(process.platform === 'win32' ? 'curl.exe' : 'curl', ['-sSL', '--fail', '--max-time', '30', u], { encoding: 'utf8' });
    if (c.status === 0 && /SIL OPEN FONT LICENSE/i.test(c.stdout)) { writeFileSync(out, c.stdout); return 'saved ' + out; }
    try {
      const t = await (await fetch(u, { signal: AbortSignal.timeout(10000) })).text();
      if (/SIL OPEN FONT LICENSE/i.test(t)) { writeFileSync(out, t); return 'saved ' + out; }
    } catch {}
  }
  return 'skipped ' + out;
}

// 1) 站酷快乐体：Google Fonts 直接按 text= 返回子集
const css = await (await fetch(`https://fonts.googleapis.com/css2?family=ZCOOL+KuaiLe&display=swap&text=${encodeURIComponent(handText)}`, { headers: { 'User-Agent': UA } })).text();
const urls = [...css.matchAll(/url\((https:[^)]+)\)/g)].map((m) => m[1]);
if (urls.length !== 1) throw new Error(`expected 1 ZCOOL KuaiLe url, got ${urls.length}:\n${css}`);
const hand = Buffer.from(await (await fetch(urls[0])).arrayBuffer());
writeFileSync('src/assets/hm-hand.woff2', hand);
console.log(`hm-hand.woff2 ${hand.length} bytes, ${handText.length} chars`);

// 2) 小赖：完整 TTF 缓存在临时目录（约 22MB，不进仓库），fontTools 子集化成 woff2
const cacheDir = join(tmpdir(), 'huna-fonts');
mkdirSync(cacheDir, { recursive: true });
const ttf = join(cacheDir, 'Xiaolai-Regular.ttf');
if (!existsSync(ttf) || statSync(ttf).size < 1e7) {
  console.log('downloading', XIAOLAI_URL);
  // 优先用 curl：它会走系统代理，Node 自带的 fetch 不会，在 GitHub 跳转到 release-assets 时可能一直挂着
  const curl = spawnSync(process.platform === 'win32' ? 'curl.exe' : 'curl', ['-sSL', '--fail', '--retry', '2', '--max-time', '300', '-o', ttf, XIAOLAI_URL], { stdio: 'inherit' });
  if (curl.status !== 0) {
    console.log('curl unavailable or failed, falling back to fetch');
    const r = await fetch(XIAOLAI_URL, { signal: AbortSignal.timeout(300000) });
    if (!r.ok) throw new Error(`Xiaolai download failed: HTTP ${r.status}`);
    writeFileSync(ttf, Buffer.from(await r.arrayBuffer()));
  }
}
console.log('xiaolai ttf', statSync(ttf).size, 'bytes at', ttf);
const textFile = join(cacheDir, 'book-text.txt');
writeFileSync(textFile, bodyText, 'utf8');
const py = process.env.PYTHON || 'python';
const res = spawnSync(py, ['-m', 'fontTools.subset', ttf, `--text-file=${textFile}`, '--flavor=woff2',
  '--output-file=src/assets/hm-book.woff2', '--layout-features=*', '--no-hinting'], { encoding: 'utf8' });
if (res.status !== 0) throw new Error(`fontTools subset failed (${res.status}):\n${res.stderr || res.error}`);
console.log(`hm-book.woff2 ${statSync('src/assets/hm-book.woff2').size} bytes, ${bodyText.length} chars`);

console.log('license', await saveLicense(['https://raw.githubusercontent.com/google/fonts/main/ofl/zcoolkuaile/OFL.txt'], 'src/assets/hm-hand-OFL.txt'));
console.log('license', await saveLicense([
  'https://raw.githubusercontent.com/lxgw/kose-font/master/OFL.txt',
  'https://raw.githubusercontent.com/lxgw/kose-font/main/OFL.txt',
], 'src/assets/hm-book-OFL.txt'));
