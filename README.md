# 胡闹魔法 · Huna Magic

浮空炼金露台上的 Three.js 动作游戏。有程序化黏土风模型和 14 种法术与元素组合；第一层共 6 波，第 3 波出精英哥布林头目，第 6 波老院长出场。四人小队：师父、学徒阿呆、师姐阿焰、小师妹阿圆。你挑一位来操控，另外三位自动并肩作战，各有特长和大招，会互相救援，也会误伤。

线上试玩：https://cl0ud-99.github.io/huna-magic/

## 运行

```bash
npm install
npm run dev
```

开发服务器默认使用 http://localhost:5188/。

```bash
npm run build
npm run preview
```

## 操作

| 输入 | 动作 |
| --- | --- |
| W / A / S / D（或方向键） | 移动（以镜头朝向为准），角色始终面向准星，可以边退边打 |
| 鼠标 | 瞄准 |
| 鼠标左键 / 右键 | 朝准星施法 / 以自身为中心施法 |
| Q / F / E / R | 装填 火 / 水 / 雷 / 石 元素 |
| Shift | 冲刺一小段：朝移动方向，站着不动时朝准星（冷却 0.9 秒） |
| 按住鼠标中键左右拖动 | 转动视角 |
| Tab | 打开法术图鉴（暂停） |
| Esc | 暂停（继续考核 / 回主菜单） |
| 靠近倒地队友 | 站在 2.6 米内自动救援阿呆 / 阿焰（约 1.4 秒，走开会中断） |
| T | 测试压扁效果 |
| Backspace | 重置沙盒 |

元素之间可以组合出更多法术，图鉴中有完整列表。

## 测试

纯 Node 的物理与弹道回归：

```bash
node --test tests/physics-projectile.test.js
```

浏览器回归脚本位于 `tests/`，在开发页面的 `window.__huna` 测试入口上运行（会临时冻结 requestAnimationFrame，跑完刷新页面即可恢复）：

- `controls-regression.js`：当前操作方案（WASD 相对镜头移动、左/右键施法、中键拖动转视角、冲刺方向、元素键）。
- `preview-regression.js`：图鉴模态、输入冻结、菜单与重置。
- `rescue-regression.js`：救援流程。
- `match-regression.js`：波次、倒计时与结算。
- `layout-regression.js`：各视口下的布局。

## 文档

- [交互与战斗 HUD 优化记录](docs/iteration-2026-12-03.md)
- [第一层关卡、四人小队与界面皮肤迭代记录 · 接下来的计划](docs/iteration-2026-12-08.md)
- [场景建模优化记录：建筑、地面细节与远景 · 接下来的计划](docs/iteration-2026-12-09.md)
