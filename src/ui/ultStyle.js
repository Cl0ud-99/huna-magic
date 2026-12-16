export const ULT_CSS = `
.hm-combo { display: none; flex: none; }
.hm-dock .hm-combo { display: flex; align-items: center; justify-content: center; }
.hm-ult { position: relative; width: 46px; height: 46px; border-radius: 50%; display: grid; place-items: center; }
.hm-ult i { position: absolute; inset: 4px; border-radius: 50%; }
.hm-ult b { position: relative; transform: translateY(-2px); white-space: nowrap; }
.hm-ult::after { content: '大招'; position: absolute; left: 50%; bottom: -5px; transform: translateX(-50%); padding: 1px 5px; border-radius: 99px; white-space: nowrap; }
.hm-ult.ready::after { content: '就绪'; }
.hm-ult[data-status]::after { content: attr(data-status); }
@media (max-width: 820px), (max-height: 460px) { .hm-ult { width: 38px; height: 38px; } .hm-ult i { inset: 3px; } }
`;
