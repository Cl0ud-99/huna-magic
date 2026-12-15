# 交接说明（全糖学院）

新的 AI 接手时先读这份文件，再看 `git log -n 5`。

## 怎么跑
- 安装依赖：`npm install`
- 开发服务器：`npm run dev`，地址 http://127.0.0.1:5188/#A
- 测试：`node --test tests/*.test.js`（PowerShell 里用 `$t = Get-ChildItem tests -Filter *.test.js | % FullName; node --test $t`）。直接写 `node --test tests/` 会报错。目前 307 个全部通过。
- 别跑 `work/` 下的测试副本，那些是旧拷贝。

## 已经做完的
1. 主菜单横版海报：`src/classroom/menu/academy.webp`，样式在 `src/classroom/menu/style.css` 的 `#foyer[data-scene=A]`。**人物构图是用户认可的，不要改动人物位置**，只能优化 UI。海报由 `node work/academy-posters.cjs A+B --plate` 生成。
2. 竖版海报：`src/classroom/menu/academy-tall.webp`，竖屏（宽高比小于 1）时自动切换。由 `node work/academy-posters.cjs T --plate` 生成。
3. 菜单配乐《全糖集结，谁又迟到了？》：浏览器不允许无交互自动出声，`src/classroom/audio.js` 改成第一次点击或按键就开始播放。还需要进游戏实际确认一次。
4. 教室七位新同学（嘉然、神乐七奈、药水哥、理塘丁真、刘华强、浣红霞、范小勤）已经合进 main，教室共 19 人。浣红霞的 7 条扎啤语音已删除。浣红霞和灭建国原来共用 `snapNow`，现在只留给灭建国。

## 下一步（按顺序）
1. **修闪电 bug**：战斗中有一道白黄色粗光束一直打人，每层都会出现，被打的人头顶显示「自伤 -1」，其实攻击者是别人。
   - 「自伤」的判定在 `src/ui.js` 的 `onDamage`：`from === victim` 时显示自伤，`from` 取自 `by.userData.actor`。
   - 写成 `by: b`（施法者自己）的地方：`src/spells.js:80` 的反噬 `backfire`、`src/spells/combosA.js:21`、`src/spells/combosC.js:23`、`src/spells/single.js:69`。
   - 光束候选：`src/spells/combosB.js` 的 `laser`（火+雷，持续 1.6 秒），`src/spells/arcs.js` 的 `beam`。AI 队友（`src/ai.js`）会频繁放火+雷和三颗元素过载。
   - 建议在 `src/spells/core.js` 的 `hit()` 里临时打印 `spell` 和 `by`，进战斗复现后再改。
   - 之前误删过「湿身搓雷反噬」，用户说那不是原因，已经恢复，别再删它。
2. 进游戏确认菜单音乐第一次点击就响。
3. 教室文字气泡里还有一句「是扎啤，嗝。」（`src/classroom/seats.js`），用户还没决定要不要删。

## 工作约定
- 回复用户用中文，简洁直接。
- 改完要跑测试，再进浏览器截图确认。
- 人物工作室是独立项目，在分支 `codex/character-studio-v4.4`，不要整个合并进游戏。
