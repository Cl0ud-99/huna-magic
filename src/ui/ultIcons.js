const ink = '#30213f';
const cream = '#fff9de';
const paint = (color, d) => `<path fill="${color}" stroke="none" d="${d}"/>`;
const outline = (color, d) => `<path fill="${color}" d="${d}"/>`;
const line = (d, color = ink, width = 2.2) => `<path fill="none" stroke="${color}" stroke-width="${width}" d="${d}"/>`;
const dot = (east, south, radius, color, edge = ink) => `<circle cx="${east}" cy="${south}" r="${radius}" fill="${color}" stroke="${edge}"/>`;
const shine = (east, south) => dot(east, south, 1.6, 'white', 'none');

// 采用与「全班点名」徽章一致的粗描边 + 粉彩圆底扁平贴纸语言，每个图形贴合 [2..30, 2..30] 饱满构图
const designs = {
  // 永雏塔菲·护目镜：发条超频 — 硕大金色发条钥匙 + 粉电火花
  taffy: ['#ffc6df',
    outline('#ffcf4a', 'M3 10A6.5 6.5 0 1 1 14 5L16.5 7.5A6.5 6.5 0 1 1 11 19L8.5 16.5L13 12L9 8Z') +
    dot(8.5, 8.5, 2.3, cream) + dot(15.2, 13.8, 2.3, cream) +
    outline('#ffb22e', 'M12.5 14.5L28 28L24.5 30.5L21 27.5L24 24.5L19 20Z') +
    line('M25 5L28 9L24 11.5L27 15.5', '#ff579f', 2.6) +
    shine(20, 12)],

  // 灭建国·弹簧：响指 — 硕大金手套打响指 + 紫宝石 + 星爆
  spring: ['#e4cbff',
    outline('#ffb638', 'M7 29V18Q7 13 12 13L11.5 6Q12 3 15 3Q18 3 18 7V12H20.5V8.5Q20.5 5 23.5 5Q26.5 5 26.5 9V17Q29 17.5 29 21V29Z') +
    outline('#c95fff', 'M13.5 19.5L17.5 15L21.5 19.5L17.5 24Z') +
    outline('#ffe652', 'M24.5 1.5L25.8 4.8L29 6L25.8 7.2L24.5 10.5L23.2 7.2L20 6L23.2 4.8Z') +
    shine(17, 18)],

  // 咕咕嘎嘎：咕咕嘎嘎 — 硕大青金小鱼喇叭 + 双音波弧
  gugugaga: ['#bbf6f7',
    outline('#ffb532', 'M17 12L25 6V26L17 20Z') +
    outline('#3cc2e8', 'M2 16C4.5 6.5 16.5 6.5 20.5 16C16.5 25.5 4.5 25.5 2 16Z') +
    paint(cream, 'M5 17.5Q12 21 18.5 16Q13.5 26 5 17.5') +
    dot(8.2, 14.8, 1.9, ink, 'none') +
    line('M13 12Q16.5 16 13 20') +
    line('M27 10Q31 16 27 22M29.5 7.5Q34.5 16 29.5 24.5', '#ff9f2e', 2.4)],

  // 耄耋·原版：别过来，哈！ — 三道凶猛绯红斜抓痕 + 高光核心
  maodie: ['#ffdc8d',
    outline('#ff5142', 'M3 20Q11 10 21 4Q14 14 7 24Z') +
    outline('#ff6c38', 'M5 27Q14 15 27 7Q19 18 10 29Z') +
    outline('#ff5142', 'M13 29Q20 20 29 14Q23 23 17 30Z') +
    paint(cream, 'M8 19Q14 12 18 8Q14 14 9 20ZM10 25Q17 17 23 11Q18 18 12 26Z')],

  // 爱音·校服：五个感叹号 — 三枚扇形粗体「! ! !」漫画冲击标
  anon_school: ['#fcd8ff',
    outline('#ff55a3', 'M3.5 7L8 5.5L10.5 18L7 19Z') +
    dot(9.4, 23.8, 2.5, '#ff55a3') +
    outline('#ffe047', 'M13 3H19L17.8 18.5H14.2Z') +
    dot(16, 24.5, 2.7, '#ffe047') +
    outline('#8852de', 'M24 5.5L28.5 7L25 19L21.5 18Z') +
    dot(22.6, 23.8, 2.5, '#8852de')],

  // 豆包：重新生成 — 粗双蓝循环刷新箭 + 珊瑚粉 AI 星芒
  doubao: ['#bbdfff',
    outline('#3ab3ff', 'M4.5 14A11.5 11.5 0 0 1 25.5 9.5L27.5 5.5L29 14.5L20 12.5L22.5 10.5A7.8 7.8 0 0 0 8.5 15Z') +
    outline('#26cfc2', 'M27.5 18A11.5 11.5 0 0 1 6.5 22.5L4.5 26.5L3 17.5L12 19.5L9.5 21.5A7.8 7.8 0 0 0 23.5 17Z') +
    outline('#ff5c8a', 'M16 9.5L18.2 13.8L22.5 16L18.2 18.2L16 22.5L13.8 18.2L9.5 16L13.8 13.8Z') +
    shine(15.2, 15.2)],

  // 奶龙·经典：天降巨便 — 饱满三层微笑金便便 + 下坠速度线
  nailong: ['#ffea88',
    line('M8 3.5V7.5M16 2V6M24 3.5V7.5', '#ff922e', 2.4) +
    outline('#ffc83b', 'M5.5 28Q2 28 3 23Q3.5 19 8.5 19Q5.5 15 10 12.5Q9 8.5 15.5 6.5Q17 4 19 3Q21 6.5 20.5 9Q26.5 10.5 25.5 14.5Q30 16.5 29 21Q31.5 24 29.5 28Z') +
    dot(12.5, 20.5, 1.8, ink, 'none') +
    dot(20.5, 20.5, 1.8, ink, 'none') +
    line('M14 23.5Q16.5 26 19 23.5', ink, 2) +
    shine(13, 13)],

  // 雪王·团子：全场加冰 — 大号冰晶方块 + 鲜亮柠檬片
  xuewang_ball: ['#9df8f4',
    outline('#ffe247', 'M14 8A7.5 7.5 0 1 1 28 15L19 18Z') +
    line('M20 7.5L21 12.5M25.5 10L22 13.5', '#e8a21c', 1.6) +
    outline('#5ee8ff', 'M5 13L15.5 8.5L25 14L23.5 26.5L13.5 30L4.5 24.5Z') +
    paint('#cffbff', 'M5.5 13.5L15.5 9.2L24.3 14L14.5 18.5Z') +
    line('M5 13.5L14.5 18.5L24.5 14M14.5 18.5V29.5', ink, 2) +
    shine(10, 14)],

  // 露比：准点下班 — 饱满粉红铃铛 + 金色铃舌 + 响铃波
  lubi: ['#ffcde4',
    line('M3.5 12Q2 7 7 5M28.5 12Q30 7 25 5', '#ff5496', 2.4) +
    dot(16, 25.5, 3.8, '#ffc83d') +
    outline('#ff6c9e', 'M13 6A3 3 0 0 1 19 6C24.5 7 26.5 14 27 21L29.5 24.5H2.5L5 21C5.5 14 7.5 7 13 6Z') +
    paint('#ffc2dc', 'M9 12Q11 9 13 10L10.5 19H7.5Z') +
    shine(11.5, 11)],

  // 猪猪侠：友情来帮忙 — 饱满斜握红白旋风糖 + 友情金星
  zhuzhuxia: ['#ffdf97',
    line('M16 19L27 30', '#fff7e6', 4.4) +
    line('M16 19L27 30', ink, 2) +
    dot(13.5, 13.5, 10.5, '#ff454c') +
    line('M13.5 13.5Q9.5 10.5 8.5 14.5C7.5 20.5 19.5 19.5 19.5 12C19.5 6 12.5 4.5 7.5 8', cream, 2.8) +
    outline('#ffde4a', 'M26 3L27.2 5.8L30 6.5L27.5 8.2L28 11L25.5 9.5L23 11L23.5 8.2L21 6.5L23.8 5.8Z') +
    shine(10, 9)],

  // 牢大：紫金迫降 — 胖乎乎紫金小直升机 + 金色大螺旋桨
  laoda: ['#ceb6ff',
    line('M4.5 7H27.5', '#ffc938', 3.4) +
    line('M16 7V11.5', ink, 2.4) +
    outline('#ffc938', 'M12 20L3 15.5L4.5 11.5L13 16.5Z') +
    outline('#7136ad', 'M10 17.5C10 11 26 9.5 29 17.5C29.5 24.5 10.5 25 10 17.5Z') +
    outline('#7be2f5', 'M20.5 12.5C25.5 12 28.5 15 28 18.5H20.5Z') +
    line('M12 26.5H26M14 23.5V26.5M24 23.5V26.5', '#ffc938', 2.2) +
    shine(23, 14)],

  // 浣彩霞：灭建国，签收！ — 蝴蝶结快递盒 + 大红签收对勾圆章
  postcoon: ['#b0f4db',
    outline('#f2b254', 'M3.5 12.5H23V29H3.5Z') +
    outline('#ffd98c', 'M3.5 12.5L8 7.5H27.5L23 12.5Z') +
    outline('#3fd1b0', 'M10.5 12.5H15.5V29H10.5Z') +
    dot(23.5, 11, 7.2, '#ff475e') +
    line('M20 11L22.5 13.8L27.2 8.5', 'white', 2.5)],

  // 嘉然：全场开饭 — 饱满大红草莓 + 交叉金叉子
  berry: ['#ffdeea',
    line('M7 28L25 7M21.5 5.5L25 9.5M23.5 4L27 8M25.5 6.5L29 10.5', '#ffc238', 2.6) +
    outline('#ff3c58', 'M6 16C6 9 22 9 22 16C22 24 17 29.5 14 29.5C11 29.5 6 24 6 16Z') +
    outline('#55bd4a', 'M9 10Q11 5.5 14 8Q17 5.5 19 10L14 12Z') +
    dot(11, 17, 1, cream, 'none') + dot(17, 18, 1, cream, 'none') + dot(14, 23, 1, cream, 'none') +
    shine(10.5, 14)],

  // 神乐七奈：加辣，别停！ — 粗陶黑铁炒锅 + 鲜红大辣椒 + 底部焰浪
  chili: ['#ffe09a',
    outline('#ff5e28', 'M6 25.5Q10.5 20 14.5 24.5Q18.5 19.5 22 25L24.5 29.5H8Z') +
    outline('#4c425f', 'M4 15.5H23.5C23.5 22.5 19 25.5 14 25.5C8.5 25.5 4 22.5 4 15.5Z') +
    line('M23.5 16.5L30.5 13', '#a66d43', 3.4) +
    outline('#ff3b2f', 'M7 13Q14.5 14 17.5 6.5Q22 6 21 10.5Q18 16.5 7 13Z') +
    outline('#6dd14b', 'M17.5 7L19.5 3.5L22 4.5L20 8Z') +
    shine(16, 10)],

  // 理塘丁真：雪豹，闭嘴！ — 晶蓝冰柱爆裂三簇 + 冰刺冲击
  leopard: ['#a1e0ff',
    outline('#3dbfff', 'M4 27L9 11L15 24Z') +
    outline('#8cf3ff', 'M11 27L16.5 4L23 27Z') +
    outline('#4bd1ff', 'M19 27L24.5 10L29.5 27Z') +
    paint('white', 'M16.5 6.5L13.5 22H17Z') +
    line('M3 27.5H30', ink, 2.4) +
    shine(16, 11)],

  // 范小勤：开挖掘机！ — 饱满黄黑铁齿挖掘机大铲斗 + 冲击线
  digger: ['#ffe59c',
    outline('#ffb729', 'M4 13L13.5 4.5L22.5 10.5L19 14.5L13.5 10.5L7.5 16.5Z') +
    outline('#ff961c', 'M15 14.5H26.5Q28.5 24 21 27.5L12 22.5L16.5 19Z') +
    outline('#d9e3f5', 'M12 22.5L10 26L14 25ZM15.5 25L14.5 28.5L18 26.8ZM19.5 27L20 30L22 27.5Z') +
    line('M4 29H10M24 29H29.5', '#eb622d', 2.4) +
    shine(22, 18)],

  // --- 其余 10 个角色/皮肤专属徽章 ---
  // 永雏塔菲·猫耳：年糕三连捣 — 硕大木槌 + 软糯年糕团
  taffy_cat: ['#d9f4d5',
    line('M6 7L17.5 16.5', '#a86939', 3.4) +
    outline('#e09e58', 'M13.5 9.5L21.5 4.5L26 11L18 16Z') +
    outline(cream, 'M4.5 24.5C4.5 19 27.5 19 27.5 24.5C27.5 28.5 22.5 30 16 30C9.5 30 4.5 28.5 4.5 24.5Z') +
    shine(12, 22.5)],

  // 耄耋·女仆：哈气大扫除 — 紫色鸡毛掸 + 粉蝴蝶结
  maodie_maid: ['#ecd8ff',
    line('M7 29L18 17', '#c27e43', 3.2) +
    outline('#ca8eff', 'M12.5 15Q11.5 5 21.5 5.5Q27.5 2.5 29.5 10Q31.5 18 22 20.5Q14.5 22.5 12.5 15Z') +
    outline('#ff6ba2', 'M11 19L16.5 15.5L17.5 21.5L12 23.5Z') +
    shine(20, 10)],

  // 爱音·连体服：ANON TOKYO — 亮粉线轴 + 银色缝衣针 + 绕线
  anon: ['#ffd4ec',
    dot(14, 19, 9.2, '#ff72bb') +
    dot(14, 19, 3.6, '#fff0f7') +
    line('M19.5 12.5L28.5 4', '#d5e0f0', 3) +
    line('M14 9.5Q23.5 5 26.5 12.5Q29.5 20.5 21 26', '#ff3b93', 2.2) +
    shine(10, 14)],

  // 雪王·经典：你爱我，我爱你 — 甜筒麦 + 草莓尖 + 粉红爱心
  xuewang: ['#c9f2ff',
    outline('#f2b552', 'M9 17H21L15 30Z') +
    dot(15, 13.5, 6.5, '#f2ffff') +
    dot(15, 7, 2.7, '#ff3f52') +
    outline('#ff577f', 'M22 10A2.2 2.2 0 0 1 26.5 10Q26.5 13 22 16Q17.5 13 17.5 10A2.2 2.2 0 0 1 22 10Z') +
    shine(12.5, 11.5)],

  // 达里奥·阿莫迪：一键封号 — 亮红大锁 + 白禁行杠
  dario: ['#ffd2da',
    line('M10 14V9.5A6 6 0 0 1 22 9.5V14', '#cfd9eb', 3.4) +
    outline('#e0324d', 'M5.5 14H26.5V29H5.5Z') +
    dot(16, 21.5, 4.6, cream) +
    line('M12.8 24.7L19.2 18.3', '#e0324d', 2.4)],

  // 达里奥·圣诞限定：一键封号·圣诞 — 翠绿大礼盒锁 + 红蝴蝶结
  dario_xmas: ['#c8f2df',
    line('M10 14.5V10A6 6 0 0 1 22 10V14.5', '#ffe178', 3.2) +
    outline('#1fa672', 'M5.5 14.5H26.5V29H5.5Z') +
    outline('#ff4252', 'M13.5 14.5H18.5V29H13.5Z') +
    outline('#ff4252', 'M10 12.5Q7 9 11 7.5Q14.5 9 16 12.5Q17.5 9 21 7.5Q25 9 22 12.5Z')],

  // 灭建国·金甲：响指 — 皇冠重甲金拳套 + 金爆星
  armor: ['#ffea9e',
    outline('#ffba26', 'M6.5 29L7.5 16.5L13 14.5L13.5 8L18.5 8V13.5L24.5 11L27.5 16V29Z') +
    outline('#ffe566', 'M9.5 19H23.5V24H9.5Z') +
    outline('#d966ff', 'M16.5 19.2L19 21.5L16.5 23.8L14 21.5Z') +
    outline('#fff066', 'M24.5 2.5L26 5.5L29 6.8L26 8L24.5 11L23 8L20 6.8L23 5.5Z')],

  // 奶龙·团子：我还会变色 — 红蓝黄三颗大扭蛋
  nailong_baby: ['#fff0a8',
    dot(10, 14, 6.8, '#ff5342') +
    dot(22, 14, 6.8, '#38bcff') +
    dot(16, 23.5, 7, '#ffe03d') +
    line('M4 14H16M16 14H28M9.5 23.5H22.5') +
    shine(8.2, 11.5) + shine(20.2, 11.5) + shine(14.2, 21)],

  // 药水哥：您配吗？ — 饱满紫拳套 + 回声冲击弧
  fizz: ['#e0d0ff',
    outline('#9c5ae8', 'M3.5 16C3.5 9.5 12 8.5 15 12.5L20 12.5A4.5 4.5 0 0 1 20 21.5L14.5 21.5C11.5 25.5 3.5 24 3.5 16Z') +
    outline('#dab8ff', 'M3.5 12.5H8.5V21H3.5Z') +
    line('M25.5 11Q29 16.5 25.5 22M28.5 8Q33 16.5 28.5 25', '#ff579f', 2.4) +
    shine(10.5, 13.5)],

  // 刘华强：这瓜保熟吗？ — 饱满脆绿红瓤大西瓜角 + 黑瓜籽
  melon: ['#cef5d6',
    outline('#2da85c', 'M3 16A13 12.5 0 0 0 29 16Z') +
    outline('#ff4a5c', 'M6 16A10 9.5 0 0 0 26 16Z') +
    dot(11.5, 19.5, 1.3, ink, 'none') +
    dot(16, 21.5, 1.3, ink, 'none') +
    dot(20.5, 19.5, 1.3, ink, 'none') +
    outline('#44c977', 'M7 11L12 7L16.5 10.5L22 6.5L26 11.5') +
    shine(11, 16.5)],
};

const fallbackUlt = ['#ffefa0',
  outline('#ffab36', 'M16 2.5L20 10.5L29 12.5L22 19.5L24 28.5L16 24L8 28.5L10 19.5L3 12.5L12 10.5Z') +
  shine(12.5, 11.5)];

export function ultIcon(look) {
  const known = Object.hasOwn(designs, look);
  const key = known ? look : 'fallback';
  const [tint, icon] = known ? designs[look] : fallbackUlt;
  return `<svg class="hm-ult-svg" data-ult="${key}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36" fill="none" stroke="${ink}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="18" r="17.5" fill="${tint}" stroke="none"/><g transform="translate(2 2)">${icon}</g></svg>`;
}
