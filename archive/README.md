# 已退役资产的历史位置

2026年12月10日移出游戏的建筑、装饰、炼金锅和道路不参与当前运行或打包。精简时移除了工作目录中的备用副本；全部原始源码、测试、截图脚本和恢复步骤仍保存在提交 `9646e6d` 中。

查看原有说明：

```powershell
git show 9646e6d:archive/README.md
```

把备用源码恢复到 `archive/`（这不会自动将它们接回游戏）：

```powershell
git restore --source=9646e6d -- archive
```

恢复旧玩法还需要取回本次一起移除的依赖：

- `9646e6d:src/config.js` 中的 `BUILDINGS` 参数。
- `9646e6d:src/world/textures.js` 中的 `BRICK_TILE`、`SHINGLE_TILE`、`scaleUV`，以及 `bricks`、`shingles`、`cloth` 贴图生成器和对应的 `TARGET` 项。
- `9646e6d:src/world/contactShadows.js` 中的 `groundAO` 及其 `ISLAND` 导入。

仅按需取回这些片段，避免整文件覆盖当前实现；再按原有说明接回世界、菜单、HUD 和地面避让。历史 Node 测试的相对 import 是按移回 `tests/` 设计的，不能直接在 `archive/tests/` 执行。

## 经典菜单入口备用（`archive/classic.html`）

原经典入口页面 `classic.html` 已移出游戏主菜单与构建输出，保留在 `archive/classic.html` 作为备用。需要恢复时将其移回项目根目录，并在 `vite.config.js` 的 `build.rolldownOptions.input` 中加回 `classic` 入口。
