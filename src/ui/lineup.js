import { ROLE_ORDER, ROLES, RELEASED } from '../roles.js';
import { signatures } from '../studio/signatures.js';

export function editLineup(player, apply) {
  const draft = ROLE_ORDER.map(id => ROLES[id].look);
  let slot = ROLE_ORDER.indexOf(player);
  const dialog = document.createElement('dialog');
  dialog.className = 'hm-lineup';
  dialog.setAttribute('aria-label','小队换人');
  dialog.innerHTML = `<style>
    .hm-lineup{width:min(890px,92vw);max-height:88dvh;box-sizing:border-box;overflow:auto;border:3px solid #55352c;border-radius:20px;background:#fff4d9;color:#49312d;padding:18px;font:15px/1.5 'HM Maiyuan','Microsoft YaHei',sans-serif;pointer-events:auto}
    .hm-lineup::backdrop{background:#1d1733bb}
    .hm-lineup header,.hm-lineup nav{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
    .hm-lineup header b{font-size:21px;margin-right:auto}
    .hm-lineup button{font:inherit;color:inherit;background:#fffcf3;cursor:pointer;border:2px solid #ddc9af;border-radius:10px;padding:7px 11px}
    .hm-lineup nav button{flex:1;white-space:nowrap}
    .hm-lineup section{margin-top:12px;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(240px,100%),1fr));gap:7px}
    .hm-lineup section button{text-align:left;border-left:6px solid var(--ink);font-size:13px}
    .hm-lineup section b{font-size:15px;display:block}
    .hm-lineup button:hover,.hm-lineup button:focus-visible{outline:2px solid #8452af}
    .hm-lineup [aria-pressed=true]{border-color:#713f84;background:#ffdf91}
    .hm-lineup [data-apply]{background:#295e51;color:#fff8dc;border-color:#295e51}
  </style><header><b>小队换人</b><button data-cancel>取消</button><button data-apply>确认阵容</button></header>
  <p>先选位置，再挑人物。位置决定生命和特长，人物自带法杖和大招。点已入队的造型可交换位置。</p>
  <nav>${ROLE_ORDER.map((id,index)=>`<button data-slot="${index}"></button>`).join('')}</nav>
  <section>${RELEASED.map(look=>{
    const [name,staff,ult,desc,color] = signatures[look];
    return `<button data-look="${look}" style="--ink:${color}"><b>${name}</b>${staff} · ${ult}<br>${desc}</button>`;
  }).join('')}</section>`;
  function paint() {
    for (const button of dialog.querySelectorAll('[data-slot]')) {
      const index = Number(button.dataset.slot);
      const id = ROLE_ORDER[index];
      button.textContent = `${id === player ? '我' : ROLES[id].card.role} · ${signatures[draft[index]][0]}`;
      button.setAttribute('aria-pressed',index === slot);
    }
    for (const button of dialog.querySelectorAll('[data-look]')) {
      button.setAttribute('aria-pressed',button.dataset.look === draft[slot]);
    }
  }
  dialog.onclick = event => {
    const button = event.target.closest('button');
    if (!button) return;
    const {look,slot:next} = button.dataset;
    if (next !== undefined) slot = Number(next);
    else if (look) {
      const previous = draft.indexOf(look);
      if (previous >= 0) draft[previous] = draft[slot];
      draft[slot] = look;
      dialog.scrollTop = 0;
    } else {
      if (button.hasAttribute('data-apply')) apply(draft);
      dialog.close();
      return;
    }
    paint();
  };
  dialog.onkeydown = dialog.onwheel = event => event.stopPropagation();
  dialog.onclose = () => dialog.remove();
  paint();
  document.body.appendChild(dialog);
  dialog.showModal();
}
