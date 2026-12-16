import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const source = fileURLToPath(new URL('../src/',import.meta.url));
const assets = join(source,'assets');
const cache = process.env.HM_FONT_CACHE || join(tmpdir(),'huna-fonts');
mkdirSync(cache,{recursive:true});
const google = 'https://raw.githubusercontent.com/google/fonts/main/ofl/';
const chill = 'Warren2060/ChillRound';
const revision = '4e12ec5671f8b7cb899a50d560d935a33ab8d84b';
const smile = 'https://github.com/atelier-anchor/smiley-sans/releases/download/v2.0.1/';
const maiyuan = 'https://raw.githubusercontent.com/maoken-fonts/KNMaiyuan/580b2bb873828122f7816f1c5c4caf2667cba62f/';

function asset(name, hash, ...urls) {
  const path = join(cache,name);
  const valid = ()=>existsSync(path) && createHash('sha256').update(readFileSync(path)).digest('hex')===hash;
  if (valid()) return path;
  for (const url of urls) {
    const result = spawnSync(process.platform==='win32' ? 'curl.exe' : 'curl',
      ['-fsSL','--retry','1','--max-time','120',url,'-o',path],{stdio:'inherit'});
    if (!result.status && valid()) return path;
  }
  throw Error(`Missing or unexpected SHA256 for ${name}`);
}

const fonts = [
  ['maiyuan','HM Maiyuan',asset('KNMaiyuan-Regular.ttf','94ea78c51086b1ea58c1744784b2335dea2c5ef1c5193b80e02c7d46b8e0283f',
    maiyuan+'fonts/TTF/KNMaiyuan-Regular.ttf')],
  ['book','HM Book',asset('round.ttf','ebeb471ae9778a26012a18136f8a9ae99450832cd8bb259265684720d60839f0',
    `https://raw.githubusercontent.com/${chill}/${revision}/ChillRound/ChillRoundF.ttf`,
    `https://cdn.jsdelivr.net/gh/${chill}@${revision}/ChillRound/ChillRoundF.ttf`)],
  ['hand','HM Hand',asset('hand.ttf','54f0c0df4308cd74cd0f2fd3494ae054dbc4a1fd6fa7d71f4807eb4cdd8b4136',
    google+'zcoolqingkehuangyou/ZCOOLQingKeHuangYou-Regular.ttf')],
  ['doodle','HM Doodle',asset('ZCOOLKuaiLe-Regular.ttf','812a6fc1fe54b6d73a419245c32dfeba8aa33104d5be90d1cf6af082007cb71d',
    google+'zcoolkuaile/ZCOOLKuaiLe-Regular.ttf')],
  ['sprint','HM Sprint',asset('smiley-sans-v2.0.1.zip','299c0be6c960ae37361762eca76f7d0cd516615435bb96c0d4b98a1e70178a07',
    smile+'smiley-sans-v2.0.1.zip')],
];
const licenses = {
  maiyuan:asset('maiyuan-OFL.txt','0d3aa94d1bf406e867659d976fcb67a46e6ec224f6d9490dade350d537def214',maiyuan+'OFL.txt'),
  doodle:asset('OFL.txt','538078469839b4a2e7ad22bef4ebe41681a4e53749bb2a072144024f1d6d703d',google+'zcoolkuaile/OFL.txt'),
  sprint:asset('smiley-OFL.txt','9401f4050f1b66c26b6ccdc8b0e14a3c1cc37aac122eda84386f25854a9bec72',
    'https://raw.githubusercontent.com/atelier-anchor/smiley-sans/v2.0.1/LICENSE'),
};
for (const [name,path] of Object.entries(licenses)) {
  const license = readFileSync(path,'utf8').replace(/\r/g,'').replace(/[ \t]+$/gm,'');
  writeFileSync(join(assets,`hm-${name}-OFL.txt`),license);
}
const files = readdirSync(source,{recursive:true}).filter(name=>/\.(js|html|css)$/.test(name));
const text = files.map(name=>readFileSync(join(source,name),'utf8')).join('');
const letters = new Set(text.match(/\p{Script=Han}/gu));
const glyphs = [...letters].sort().join('')+'，。、；：！？（）《》「」“”‘’·…—～｜＋＝％／°−×÷★☆♥♡→←';
const subset = `
import io, sys, zipfile
from fontTools import subset
from fontTools.ttLib import TTFont

filename, target, family = sys.argv[1:]
if filename.endswith('.zip'):
    with zipfile.ZipFile(filename) as archive:
        filename = io.BytesIO(archive.read('SmileySans-Oblique.ttf'))
font = TTFont(filename, recalcTimestamp=False)
text = sys.stdin.buffer.read().decode('utf8')
missing = sorted({char for char in text if '\\u3400' <= char <= '\\u9fff' and ord(char) not in font.getBestCmap()})
if missing:
    print(family, 'missing:', ''.join(missing))
options = subset.Options()
options.hinting = False
options.name_IDs += [13,14]
options.layout_features = ['*']
builder = subset.Subsetter(options=options)
builder.populate(unicodes=set(range(32,127)) | set(map(ord,text)))
builder.subset(font)
names = font['name']
for field in (1,2,3,4,6,16,17,18,21,22):
    names.removeNames(nameID=field)
for field, value in [(1,family),(2,'Regular'),(3,family+' Regular; huna-magic subset'),(4,family+' Regular'),(6,family.replace(' ','')+'-Regular')]:
    names.setName(value,field,3,1,0x409)
font.flavor = 'woff2'
font.save(target)
`;
for (const [name,family,path] of fonts) {
  const output = join(assets,`hm-${name}.woff2`);
  if (!readFileSync(join(assets,`hm-${name}-OFL.txt`),'utf8').includes('SIL OPEN FONT LICENSE')) throw Error(name+' license');
  const result = spawnSync(process.env.PYTHON || 'python',['-X','utf8','-c',subset,path,output,family],
    {input:glyphs,stdio:['pipe','inherit','inherit']});
  if (result.status!==0) throw result.error || Error(`fontTools failed for ${family}`);
  console.log(family,letters.size,'Han characters requested,',readFileSync(output).length,'bytes');
}
