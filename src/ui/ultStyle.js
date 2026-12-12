// 技能栏大招圆章的结构；能量和就绪皮肤由 HUD_CSS 定义。
export const ULT_CSS = `
.hm-ult { position: relative; flex: 0 0 48px; width: 48px; height: 48px; margin-left: 4px; border-radius: 50%; display: grid; place-items: center; }
.hm-ult i { position: absolute; inset: 5px; border-radius: 50%; }
.hm-ult b { position: relative; paint-order: stroke fill; white-space: nowrap; }
.hm-ult::after { content: '大招'; position: absolute; left: 50%; bottom: -7px; transform: translateX(-50%); padding: 0 4px; border-radius: 6px; white-space: nowrap; }
.hm-ult.ready::after { content: '就绪'; }
@media (max-width: 600px) { .hm-ult { flex-basis: 42px; width: 42px; height: 42px; } }
`;
