# 交接说明（全糖学院）

新的 AI 接手时先读这份文件，再看 `git log -n 5`。

## 怎么跑
- 安装依赖：`npm install`
- 开发服务器：`npm run dev`，地址 http://127.0.0.1:5188/#A
- 在 PowerShell 里运行 `node --test --test-concurrency=1 (Get-ChildItem tests -Filter *.test.js).FullName`。2026-12-15 默认 B 版字体通过 367 项测试和生产构建。
- 别跑 `work/` 下的测试副本，那些是旧拷贝。

## 已经做完的
1. 晨光主菜单沿用原海报构图。`src/classroom/menu/academy.webp` 和 `academy-tall.webp` 是去掉刘华强、药水哥、普通达里奥后的底图。只在这套菜单保留团子奶龙，教室仍为 16 人，第五站保留圣诞达里奥。
2. `src/classroom/menu/morning.js` 和 `morning.css` 叠加独立的团子、云层、纸飞机和光效。宽高比不超过 1 时换成竖图，减少动态效果时静止。重做底图可用 `C:/Users/83871/Documents/ChatGPT/胡闹魔法/work/academy-planes.py` 和同目录 `original-academy*.webp`，旧海报生成器会带回隐藏人物。
3. 菜单配乐《全糖集结，谁又迟到了？》由 `src/classroom/audio.js` 在首次点击或按键后播放。离线浏览器自动检查已确认首次按键启动菜单曲，进教室后切换配乐。测试时浏览器静音，仍待实际试听。
4. 教室共 25 张课桌、16 位同学。`src/cast.js` 将六款 Boss 造型移出教室，暂时隐藏团子奶龙、刘华强、药水哥和普通达里奥，保留头顶搋子的奶龙和第五站的圣诞达里奥。`src/classroom/seats.js` 用 `studentSizes` 和 `restingPoses` 调整个人比例和坐姿，`stage.js` 按眼高摆放。横竖屏均可选到全部同学。
   `src/classroom/interactions.js` 和 `recess.js` 共 108 段、391 句。每两段各抽一段熟人互动和全班互动。三对搭档和五人组轮换，120 种同学组合都有接话机会，座位互不绑定。
   `src/battleLines.js` 有 74 段双人对话和 6 句独白。`src/battleBanter.js` 每波入场 2.4 秒后可开口，首领优先，普通对话间隔 12～18 秒。搭档在场时普通队友对话有 60% 概率抽熟人组。误伤、救人、反噬、过载和残血共用 7 秒冷却。新台词带表情、口型和短语气音，原声触发时中止当前对话。
5. 六站主线按 `src/campaign/route.js` 的 `CAMPAIGN_ORDER` 自动推进，地图 ID 为 1、4、6、2、5、3，地形、出生点与怪物仍按原 ID 查找。`src/cast.js` 的 `STATION_BOSSES` 按站次安排耄耋、年糕魔王、千早爱音、雪王、达里奥、灭建国。已过站可演练，毕业后开放自由挑战。`MAP_BOSSES` 仅保留原场地搭配。旧阵容中的 Boss 造型会换成对应同学。若对应同学已在队内，仅用未入队的默认角色补该位置。
   学院主线与自由挑战各自使用 `huna-magic.campaign.story`、`huna-magic.campaign.free`，经典菜单继续使用 `huna-magic.campaign`。主线首领领奖后更新 `huna-magic.stations.v1`，进入下站时先存档再飞行。演练不写入战役或解锁进度。
6. 人物工作室 v4.4 的 93 条语音已同步，含爱音哭声与蚁人问答。灭建国两款造型共用 `snapNow` 和 `snapAntWhere`。问句播完时，同场的浣红霞自动接 `snapAntPlace`，教室按在座名单判断，无需入队。浣红霞平时随机抽取 `rollCall`、`snapLaugh` 和 `zhapiSnow`。更新时从游戏根目录执行 `node src/classroom/export-cast.mjs "人物工作室项目目录"`，传入含 `src/roster.js` 的目录。命令会重新生成教室模型并同步语音、音量数据和表情配置。

7. `src/ui/playerMarker.js` 提供 16 款玩家专属小标。`moodFace.js` 同步角色表情和眨眼。玩家说话时，`liquidBubble.js` 从小标侧面展开气泡，换人时收回。`banterPanel.js` 选择展开方向，空间不足时将台词移到屏幕角落。`floaters.js` 让伤害数字避开角色旁的气泡。队友与首领的气泡保留姓名和表情，原声问答也会显示台词。
8. 第二站半隐预览在 `src/classroom/atlas.js`、`atlas.css` 和 `next-isle.svg`。解锁后恢复地图原色。离线版已在静音浏览器中自动快进验证六站 36 波、六位首领、12 次选卡和返回教室，并检查横竖屏地图及小标换边和收回。

9. 贴纸版沿用主海报和标题，菜单和教室共用 `src/ui/stickers.js` 的图标。`src/classroom/musicBox.js` 可试听两首曲子和设置菜单配乐。`src/ui/spellbook.js` 提供人物、敌人、技能三册，敌人按实战遭遇解锁。搓招默认跟随玩家，暂停、选卡和结算沿用贴纸样式。静音浏览器已验证六站 36 波、六位首领、12 次选卡及返回教室。
10. 默认 UI 字体采用用户选定的 B 版荆南麦圆体，覆盖菜单、教室、战斗、图鉴、设置和角色气泡，字体子集为 `src/assets/hm-maiyuan.woff2`，许可为同目录 `hm-maiyuan-OFL.txt`（SIL OFL 1.1）。`/?font=round` 和 `/?font=demo` 提供寒蝉全圆体（A）与荆南麦圆体（B）的同屏对照，默认选中 B，按 `1`、`2` 切换，按 `F2` 收起或展开切换条。`/?font=round-a` 和 `/?font=round-b` 可直接进入对应效果。新增游戏文案后可运行 `node work/fetch-book-fonts.mjs` 重建字体子集。

## 晨光版验证（2026-12-15）
- `src/audioMix.js` 统一音乐、音效和语音，右上角可调音量和试听。更换录音后用已安装 FFmpeg 的环境运行 `node src/classroom/measure-audio.mjs`，更新 `loudness.json`。本次校准 93 条语音和两首配乐，另测了 36 种合成声音。浏览器静音验证了信号和设置持久化，实际听感待确认。
- `src/spells/aim.js` 给投射物设定最低出手高度，避免低位法杖的火球刚生成就触地。`tests/academy-casts.test.js` 覆盖 14 种法术左右键、16 人 QQ 和大招。补齐签收回能、草莓拾取、麻婆减速、冰面碎冰和铲击弹开队友。碎冰按现有冰面状态 `onIce` 判定。
- 359 项测试和生产构建通过。离线浏览器加速回归覆盖 36 波流程、6 位首领、12 次选卡、解锁和返回教室。正式构建中爱音双 Q 左键飞行 0.35 秒达到 5.25 米且满血，右键扣一心并起跳。

## 下一步（按顺序）
1. **修闪电 bug**：战斗中有一道白黄色粗光束一直打人，每层都会出现，被打的人头顶显示「自伤 -1」，其实攻击者是别人。
   - 「自伤」的判定在 `src/ui.js` 的 `onDamage`：`from === victim` 时显示自伤，`from` 取自 `by.userData.actor`。
   - 写成 `by: b`（施法者自己）的地方：`src/spells.js:80` 的反噬 `backfire`、`src/spells/combosA.js:21`、`src/spells/combosC.js:23`、`src/spells/single.js:69`。
   - 光束候选：`src/spells/combosB.js` 的 `laser`（火+雷，持续 1.6 秒），`src/spells/arcs.js` 的 `beam`。AI 队友（`src/ai.js`）会频繁放火+雷和三颗元素过载。
   - 建议在 `src/spells/core.js` 的 `hit()` 里临时打印 `spell` 和 `by`，进战斗复现后再改。
   - 之前误删过「湿身搓雷反噬」，用户说那不是原因，已经恢复，别再删它。
2. 开启声音试听首次点击后的菜单音乐、教室配乐切换和战斗中语气音的音量。

## 工作约定
- 回复用户用中文，简洁直接。
- 用于读取、展示和交付的图片必须小于 1,000,000 字节；截图优先使用 JPEG，先检查实际文件大小，超限先压缩再读取。不要直接读取旧对话里超过 1 MB 的 PNG，以免对话报错。
- 改完要跑测试，再进浏览器截图确认。
- 人物工作室是独立项目，在分支 `codex/character-studio-v4.4`，不要整个合并进游戏。
