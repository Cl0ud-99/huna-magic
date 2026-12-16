const wave = (title, sub, list, reserve = []) => ({
  title, sub, list,
  ...(reserve.length ? { reinforcements: [{ at: 0, remaining: 2, list: reserve }] } : {}),
});

export const EXTRA_MAPS = [
  {
    id: 4, name: '疯狂弹球乐园', area: 1450, color: '#bc492f', theme: '弹射菇与幸运星',
    briefing: '把敌人打向红菇，累计六次碰撞获得护盾与八秒强击退。',
    terrain: '金边可反弹。第四关起拨片交替拍击，中间缺口会坠落。',
    waves: [
      wave('第一杆', '把哥布林推向宽端亮起的两颗红菇。', [['goblin',6]]),
      wave('反弹角度', '避开滚动路线，借反弹撞散投罐手。', [['boar',3],['thrower',3]], [['goblin',2]]),
      wave('弹簧落点', '把巨型弹簧怪的落点引到红菇上。', [['elite',1],['goblin',4]]),
      wave('双拨片', '引盾兵走上发光拨片，小心底部缺口。', [['shield',4],['thrower',2]], [['boar',3]]),
      wave('磁力开团', '磁环收拢后把敌人一起推开。', [['priest',1],['goblin',3],['thrower',2]], [['priest',1],['goblin',2],['thrower',1]]),
      wave('年糕冲锋', '引年糕魔王冲向两颗亮菇，趁她晕眩的四秒反击。', []),
    ],
  },
  {
    id: 5, name: '云顶风车谷', area: 1520, color: '#21776b', theme: '顺风突进与绕背',
    briefing: '顺着箭头穿过风道，三次响铃为全队刷新冲刺并回能。',
    terrain: '内弯下方是云洞。外弧无风，旗帜闪动两秒后变向。',
    waves: [
      wave('第一声铃', '从左边草坡穿过金铃，顺势撞开羽毛团。', [['goblin',6]]),
      wave('伞下绕行', '顺风绕过伞盾兵，攻击背面。', [['shield',3],['goblin',3]], [['goblin',2]]),
      wave('断线风筝', '趁风筝兽俯冲时借风撞断尾线。', [['elite',1],['shield',2],['goblin',2]]),
      wave('逆风而行', '弧顶风道会调头，留意闪动的风旗。', [['shield',4],['thrower',2]], [['goblin',3]]),
      wave('追羽接力', '两侧风道交替换向，沿外圈绕开追兵。', [['goblin',4],['shield',2]], [['thrower',2],['goblin',3]]),
      wave('大扫除', '趁耄耋吸气时顺风撞向侧面，让它摔倒四秒。', []),
    ],
  },
  {
    id: 6, name: '魔法大书库', area: 1600, color: '#714b91', theme: '变换书页与复写',
    briefing: '靠近亮笔施放普通攻击法术，自动追击一名敌人。每支笔单独冷却七秒。',
    terrain: '书脊全程可走。书页提前两秒预告元素，另一页保持平整。',
    waves: [
      wave('第一笔', '在左下亮笔三米内施法，唤醒其他复写笔。', [['goblin',6]], [['goblin',2]]),
      wave('追着飞书', '借复写打断飞书的吟唱。', [['thrower',4],['goblin',2]], [['goblin',3]]),
      wave('墨迹模仿', '紫色墨线锁定后横移，避开抄写员的模仿。', [['elite',1],['thrower',2],['goblin',3]]),
      wave('冰火换页', '火字依次亮起，沿书脊换边躲开冰面。', [['thrower',4],['goblin',2]], [['goblin',4]]),
      wave('纸墙掩护', '绕过纸墙，先解决后面的飞书。', [['shield',3],['thrower',2],['goblin',1]], [['thrower',2],['goblin',3]]),
      wave('缝线复写', '把爱音的掌印引到纸墙上，抓住五秒破绽反击。', []),
    ],
  },
].map(map => ({
  ...map, arena: map.name,
  waves: map.waves.map((entry, index) => ({
    ...entry, floor: map.id, floorName: map.name, arena: map.name, stage: index + 1,
    ...(index === 5 ? { boss: true } : {}),
  })),
}));
