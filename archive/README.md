# 备用资产（已移出游戏）

2026-12-10 从游戏里拿掉的建筑和装饰，代码原样保存，方便以后再用。这个目录不会被打包进游戏。

- `world/buildings.js`、`world/buildingModels.js`：9 种可破坏建筑（木棚、石塔、药剂摊、温室、观星台、水井、书亭、鸡舍、风车）的玩法和模型
- `world/decor.js`、`world/decorSites.js`：长椅、花坛、晾衣绳、告示板等装饰小物件和摆放表
- `world/cauldron.js`：炼金大锅和两面小旗
- `world/roads.js`：从喷泉通到各建筑门口的路网
- `tests/buildings-regression.js`、`tests/decor.test.js`：对应的测试

建筑参数（`BUILDINGS`）还留在 `src/config.js` 里。

## 恢复

1. 把文件移回 `src/world/` 和 `tests/`。
2. 在 `src/world.js` 里重新调用 `createBuildings` / `createCauldron` / `createDecor`，接触阴影里加回 `buildings.contactSpots()`、炼金锅和 `decor.spots`。
3. `src/main.js`：`createMenuCast` 传回 `getBuildings`，`updateHUD` 传回 `buildings`。
4. `src/world/groundDetail.js`：恢复建筑墙根草丛和路面避让。
5. `work/run-regressions.mjs`：加回 `buildings` 那组。
