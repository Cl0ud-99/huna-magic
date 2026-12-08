// 技能栏右侧的大招能量环、四人血条行的大招就绪星标
const FONT = `'PingFang SC', 'Microsoft YaHei', system-ui, sans-serif`;

export const ULT_CSS = `
.hm-ult { position: relative; flex: 0 0 48px; width: 48px; height: 48px; margin-left: 4px; border-radius: 50%; display: grid; place-items: center;
  background: conic-gradient(var(--hm-gold, #f2c14e) calc(var(--p, 0) * 1%), rgba(255,255,255,.14) 0);
  box-shadow: 0 0 0 2.5px var(--hm-ink, #1c1230); }
.hm-ult i { position: absolute; inset: 5px; border-radius: 50%; background: var(--hm-panel, #2b1d4d); }
.hm-ult b { position: relative; font: 900 17px/1 ${FONT}; color: #fff; -webkit-text-stroke: 4px var(--hm-ink, #1c1230); paint-order: stroke fill; white-space: nowrap; }
.hm-ult::after { content: '大招'; position: absolute; left: 50%; bottom: -7px; transform: translateX(-50%); padding: 0 4px; border-radius: 6px;
  font: 900 10px/14px ${FONT}; color: var(--hm-ink, #1c1230); background: #cfc3e6; white-space: nowrap; }
.hm-ult.ready { animation: hmUltPulse .9s ease-in-out infinite alternate; }
.hm-ult.ready i { background: radial-gradient(circle, #7a48c4, var(--hm-panel, #2b1d4d)); }
.hm-ult.ready::after { content: '就绪'; background: var(--hm-gold-hi, #ffd66e); }
@keyframes hmUltPulse { from { box-shadow: 0 0 0 2.5px var(--hm-ink, #1c1230), 0 0 0 0 rgba(255,214,110,0); }
  to { box-shadow: 0 0 0 2.5px var(--hm-ink, #1c1230), 0 0 14px 4px rgba(255,214,110,.75); } }
.hm-hearts [data-hero].ult::after { content: ' ★'; color: var(--hm-gold-hi, #ffd66e); text-shadow: 0 0 6px rgba(255,214,110,.8); }
@media (max-width: 600px) { .hm-ult { flex-basis: 42px; width: 42px; height: 42px; } .hm-ult b { font-size: 15px; } }
@media (prefers-reduced-motion: reduce) { .hm-ult.ready { animation: none; } }
`;
