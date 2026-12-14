export const ULT_CSS = `
.hm-combo { display: none; flex: none; }
.hm-hearts .me .hm-combo { display: block; }
.hm-ult { position: relative; width: 32px; height: 32px; margin-top: -4px; border-radius: 50%; display: grid; place-items: center; }
.hm-ult i { position: absolute; inset: 4px; border-radius: 50%; }
.hm-ult b { position: relative; transform: translateY(-2px); white-space: nowrap; }
.hm-ult::after { content: '大招'; position: absolute; left: 50%; bottom: -5px; transform: translateX(-50%); padding: 0 3px; border-radius: 5px; white-space: nowrap; }
.hm-ult.ready::after { content: '就绪'; }
@media (max-width: 820px), (max-height: 460px) { .hm-ult { width: 26px; height: 26px; } .hm-ult i { inset: 3px; } }
`;
