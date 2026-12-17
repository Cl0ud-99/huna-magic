// 菜单 / 战斗 HUD / 结算层。隐藏屏幕同时退出命中测试、键盘焦点和辅助技术树。
import { COMBAT_HUD, createCombatHUD } from './combatHud.js';
import { renderAwards } from './awards.js';
import { text, attr, flag, screenVisible } from './hudDom.js';
import { ROLES, ROLE_ORDER, MENU_ORDER, setLineup, studioRole } from '../roles.js';
import { editLineup } from './lineup.js';
import { ROLE_CSS } from './roleStyle.js';
import { GAME_TITLE, COMBAT, ENEMIES, ULT } from '../config.js';
import { CAMPAIGN_ORDER } from '../campaign/route.js';
import { label } from '../keybinds.js';
import { sticker } from './stickers.js';
import { ratingNames as RATES, studentProfiles } from '../studentProfiles.js';

const ROLE_KEY = 'huna-magic.role'; // 记住上次选的角色
function savedRole() {
  try { const id = localStorage.getItem(ROLE_KEY); return ROLES[id] ? id : 'master'; } catch { return 'master'; }
}
// 选角名牌：跟着露台上的角色走（位置由 menuCast 每帧算好），完整介绍放在 title 和读屏播报里
const roleButton = (id) => `<button type="button" role="radio" data-role="${id}" aria-checked="false" tabindex="-1" title="${ROLES[id].name}：${ROLES[id].blurb}" style="--c:${ROLES[id].color}"><b>${ROLES[id].shortName}</b><small>${ROLES[id].trait}</small></button>`;

// 主菜单放大后，鼠标指着角色时弹出的属性卡。特长 / 生命 / 大招 / 充能都读真实配置，评分和 AI 习惯读 roles.js 的 card
// 生命条：格数 = 所有角色里最高的生命上限，亮几格就是几颗心
const HP_MAX = Math.max(...Object.values(studentProfiles).map(profile=>profile.hp));
const markOf = (r) => (r.shortName.length === 2 && r.shortName.startsWith('阿') ? r.shortName[1] : r.shortName[0]);
function perkText(r) {
  const p = r.perks ?? {}, out = [];
  if (p.fireBonus) out.push(`火系伤害 +${p.fireBonus}`);
  if (p.cdMul) out.push(`所有法术冷却 −${Math.round((1 - p.cdMul) * 100)}%`);
  if (p.reviveMul) out.push(`救人速度 +${Math.round((p.reviveMul - 1) * 100)}%`);
  return [r.talent.summary,...out].join('，');
}
function roleCardHtml(id) {
  const r = ROLES[id], c = r.card ?? {};
  const hp = r.hp ?? COMBAT.heroHp;
  const hpBar = Array.from({ length: HP_MAX }, (_, i) => `<i${i < hp ? ' class="on"' : ''}></i>`).join('');
  const rates = RATES.map((name, i) => {
    const v = c.rates?.[i] ?? 0;
    return `<div class="hm-rc-rate"><span>${name}</span><span class="hm-rc-bar">${[1, 2, 3, 4, 5].map((n) => `<i${n <= v ? ' class="on"' : ''}></i>`).join('')}</span></div>`;
  }).join('');
  return `<div class="hm-rc-head"><span class="hm-rc-mark">${markOf(r)}</span><div><b>${r.name}</b><span class="hm-rc-tags"><em>${c.role ?? ''}</em><em>${r.trait}</em></span></div></div>
    <div class="hm-rc-blurb">${r.blurb}</div>
    <div class="hm-rc-rates">${rates}</div>
    <div class="hm-rc-facts">
      <div class="hm-rc-life"><em>生命</em><span class="hm-rc-bar hm-rc-hp" data-hp="${hp}">${hpBar}</span><b>${hp}</b></div>
      <div><em>特长</em>${perkText(r)}</div>
      <div><em>大招</em><kbd>${label('ult')}</kbd> ${r.ult?.name ?? ''}：${r.ult?.desc ?? ''}</div>
      <div class="hm-rc-more"><em>充能</em>打怪每点伤害 +${ULT.perDamage}，救起队友 +${ULT.perRevive}，攒满 ${ULT.max} 点就能开大</div>
      <div class="hm-rc-more"><em>习惯</em>${c.habit ?? ''}</div>
    </div>`;
}

export function createScreens(root, callbacks) {
  const layer = document.createElement('div');
  layer.className = 'hm-screens';
  layer.innerHTML = `
    <section class="hm-menu" aria-label="主菜单" aria-hidden="false">
      <div class="hm-menu-options" aria-label="设置"></div>
      <div class="hm-role-plates" role="radiogroup" aria-label="挑一位出战（方向键切换），另外三位会自动跟你并肩作战">${MENU_ORDER.map(roleButton).join('')}</div>
      <div class="hm-pick-tip" aria-hidden="true" hidden>点选出战角色<span> · 另三位自动跟随</span></div>
      <span class="hm-role-blurb hm-sr" aria-live="polite"></span>
      <aside class="hm-role-card" aria-hidden="true"></aside>
      <div class="hm-menu-card">
        <div class="hm-menu-title">
          <i class="hm-dust" aria-hidden="true" style="--x:2%;--y:18%;--d:0s;--s:18px">✦</i>
          <i class="hm-dust" aria-hidden="true" style="--x:12%;--y:78%;--d:.5s">✧</i>
          <i class="hm-dust" aria-hidden="true" style="--x:30%;--y:-6%;--d:1.1s;--s:12px">✦</i>
          <i class="hm-dust" aria-hidden="true" style="--x:62%;--y:-4%;--d:.3s">✧</i>
          <i class="hm-dust" aria-hidden="true" style="--x:84%;--y:12%;--d:.8s;--s:20px">✦</i>
          <i class="hm-dust" aria-hidden="true" style="--x:94%;--y:70%;--d:1.4s;--s:12px">✧</i>
          <i class="hm-dust" aria-hidden="true" style="--x:48%;--y:92%;--d:.6s;--s:11px">✦</i>
          <h1>${GAME_TITLE}</h1>
        </div>
        <p>六站三十六关　✦　每三关一张成长卡</p>
        <div class="hm-menu-buttons">
          <button type="button" class="hm-resume" data-act="resume" hidden>继续战役</button>
          <button type="button" data-act="campaign">主线出发</button>
          <button type="button" data-act="start"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M7 15 12 3l3 4-2 1 4 7M2 18q10-6 20 0-1 4-10 4T2 18Z M9 12h6"/></svg>六波考核</button>
          <button type="button" data-act="book"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15M6 9l2 .5M6 13l2 .5M16 9.5l2-.5M16 13.5l2-.5"/></svg>法术图鉴</button>
          <button type="button" data-act="trial" title="三波短战斗，对战${['goblin','thrower','priest'].map(kind => ENEMIES[kind].floorNames[1]).join('、')}"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 22V3q4-2 8 0t8 0v11q-4 2-8 0t-8 0M10 8v1m5 0v1"/></svg>敌人试玩</button>
        </div>
        <div class="hm-campaign-menu" role="group" aria-label="分层演练与战役手册">
          <button type="button" data-act="lineup" title="挑选人物、法杖和专属大招">小队换人</button>
          <button type="button" data-floor="2" aria-label="第四站演练 · 双桥工坊"><b>4</b>双桥工坊</button>
          <button type="button" data-floor="3" aria-label="第六站演练 · 星轨观测台"><b>6</b>星轨观测台</button>
          <a href="./campaign.html" target="_blank" rel="noopener">战役手册</a>
        </div>
      </div>
      <div class="hm-menu-hint" role="note" aria-label="操作说明">
        <span><kbd class="w" data-bind="move">WASD</kbd>移动 <kbd class="w" data-bind="dash">Shift</kbd>冲刺</span>
        <span><kbd class="el" style="--c:var(--el-fire, #ff5a2a)" data-bind="fire">Q</kbd><kbd class="el" style="--c:var(--el-water, #29c7ff)" data-bind="water">F</kbd><kbd class="el" style="--c:var(--el-lightning, #ffe135)" data-bind="lightning">E</kbd><kbd class="el" style="--c:var(--el-rock, #b5895a)" data-bind="rock">R</kbd>装填元素</span>
        <span><kbd class="w">左键</kbd>前放 <kbd class="w">右键</kbd>自放 <kbd class="w" data-bind="ult">G</kbd>大招</span>
        <span class="hm-extra-key"><kbd class="w">中键</kbd>转视角</span><span class="hm-extra-key"><kbd class="w">Tab</kbd>图鉴</span>
        <span class="hm-zoom-tip"><i class="in"><kbd class="w">滚轮</kbd> 放大看角色</i><i class="out">指向角色看属性　<kbd class="w">Esc</kbd> 返回</i></span>
      </div>
    </section>
    <section class="hm-combat-hud" aria-label="战斗状态" aria-hidden="true" hidden inert>${COMBAT_HUD}</section>
    <section class="hm-awards" aria-label="考核结算" aria-hidden="true" hidden inert><div class="hm-award-card"></div></section>`;
  root.appendChild(layer);
  const menu = layer.querySelector('.hm-menu');
  const hud = layer.querySelector('.hm-combat-hud');
  // Keep the normal HUD below debug controls and the menu/results stacking layer.
  root.appendChild(hud);
  const awardsEl = layer.querySelector('.hm-awards');
  const combat = createCombatHUD(hud, root);
  let currentState;

  const resume = layer.querySelector('[data-act="resume"]');
  const campaign = layer.querySelector('[data-act="campaign"]');
  const pickTip = layer.querySelector('.hm-pick-tip');
  function refreshResume() {
    const point = callbacks.getCheckpoint?.();
    resume.hidden = !point;
    layoutCache = null;
    flag(menu, 'has-save', !!point);
    flag(resume, 'hm-primary', !!point);
    flag(campaign, 'hm-primary', !point);
    if (point) {
      const { floor, stage, station } = point.run.current;
      const saved = point.looks ? studioRole(point.playerRole,point.looks[ROLE_ORDER.indexOf(point.playerRole)]) : ROLES[point.playerRole];
      text(resume, `继续战役 ${station??floor}-${stage} · ${saved.shortName}${point.localOnly ? '（仅本页）' : ''}`);
    }
    text(campaign, point ? '从头开始' : '主线出发');
    const completed = callbacks.getCompleted?.() ?? 0;
    for (const button of layer.querySelectorAll('[data-floor]')) {
      const station = CAMPAIGN_ORDER.indexOf(Number(button.dataset.floor))+1;
      button.disabled = station>completed;
      button.title = button.disabled ? `通过第 ${station} 站后开放` : '单层演练';
    }
  }
  resume.addEventListener('click', () => {
    if (!resume.hidden && callbacks.onResume?.() === false) refreshResume();
  });
  campaign.addEventListener('click', () => callbacks.onCampaign?.({}));
  for (const button of layer.querySelectorAll('[data-floor]')) button.addEventListener('click',()=>callbacks.onCampaign?.({floor:Number(button.dataset.floor),practice:true}));
  layer.querySelector('[data-act="start"]').addEventListener('click', callbacks.onStart);
  layer.querySelector('[data-act="trial"]').addEventListener('click', () => callbacks.onTrial?.());
  layer.querySelector('[data-act="book"]').addEventListener('click', callbacks.onBook);

  // 选角：四个单选按钮，方向键切换；选择存进 localStorage，开局时 main 读 role
  const roleStyle = document.createElement('style');
  roleStyle.textContent = ROLE_CSS;
  document.head.appendChild(roleStyle);
  const pickButtons = [...layer.querySelectorAll('[data-role]')];
  const blurb = layer.querySelector('.hm-role-blurb');
  let role = 'master';
  function pickRole(id) {
    if (!ROLES[id]) return;
    role = id;
    for (const b of pickButtons) {
      const on = b.dataset.role === id;
      attr(b, 'aria-checked', on);
      attr(b, 'tabindex', on ? 0 : -1);
    }
    text(blurb, `${ROLES[id].name}：${ROLES[id].blurb}`);
    try { localStorage.setItem(ROLE_KEY, id); } catch {}
  }
  pickButtons.forEach((b, i) => {
    b.addEventListener('click', () => pickRole(b.dataset.role));
    b.addEventListener('keydown', (e) => {
      const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
      if (!step) return;
      e.preventDefault();
      const next = pickButtons[(i + step + pickButtons.length) % pickButtons.length];
      pickRole(next.dataset.role);
      next.focus();
    });
  });
  pickRole(savedRole());
  function restoreLineup(looks, save = false) {
    if (!setLineup(looks, save)) return;
    for (const button of pickButtons) {
      const member = ROLES[button.dataset.role];
      button.querySelector('b').textContent = member.shortName;
      button.title = `${member.name}：${member.blurb}`;
      button.style.setProperty('--c',member.color);
    }
    roleCard(null);
    pickRole(role);
    refreshResume();
  }
  layer.querySelector('[data-act="lineup"]').addEventListener('click', () => editLineup(role, looks => restoreLineup(looks,true)));
  const plateOf = Object.fromEntries(pickButtons.map((b) => [b.dataset.role, b]));

  // menuCast 用来摆人：卡片内容底边、键位条顶边、名牌尺寸（200ms 缓存一次，避免每帧读布局）
  let layoutAt = -Infinity, layoutCache = null;
  function menuLayout() {
    const now = performance.now();
    if (layoutCache && layoutCache.width === innerWidth && layoutCache.height === innerHeight && now - layoutAt < 200) return layoutCache;
    layoutAt = now;
    const card = menu.querySelector('.hm-menu-card');
    const shown = [...card.children].filter((e) => e.offsetHeight > 0);
    const last = shown[shown.length - 1] ?? card;
    const hint = menu.querySelector('.hm-menu-hint').getBoundingClientRect();
    const plate = plateOf[role] ?? pickButtons[0];
    layoutCache = {
      width: innerWidth, height: innerHeight,
      top: Math.min(card.getBoundingClientRect().bottom, last.getBoundingClientRect().bottom + 4),
      bottom: hint.height > 0 ? hint.top : innerHeight,
      plateW: plate.offsetWidth || 90, plateH: plate.offsetHeight || 44,
    };
    return layoutCache;
  }

  function placePlates(list) {
    let feet = 0;
    for (const p of list) {
      const b = plateOf[p.id];
      if (!b) continue;
      flag(b, 'placed', p.ok);
      if (p.ok) feet = Math.max(feet, p.y);
      b.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px) translate(-50%, 0)`;
    }
    const top = Math.round(feet + (layoutCache?.plateH ?? 0) + 19);
    pickTip.hidden = !feet || !layoutCache || top + 27 > layoutCache.bottom;
    if (!pickTip.hidden) pickTip.style.top = `${top}px`;
  }

  // 菜单缩放：卡片随镜头凑近渐隐，过半后隐藏（不挡人物、也退出键盘焦点）；名牌一直可点
  function menuZoom(z) {
    menu.style.setProperty('--hm-zoom', z.toFixed(3));
    flag(menu, 'zoomed', z > 0.45);
    if (z <= 0.45) roleCard(null);
  }

  // 属性卡贴在鼠标右侧，放不下就翻到左侧，上下夹在屏幕内；id 为空时收起
  const card = layer.querySelector('.hm-role-card');
  let cardId = null;
  function roleCard(id, x = 0, y = 0) {
    if (!ROLES[id] || currentState !== 'MENU') {
      if (cardId) { cardId = null; flag(card, 'show', false); }
      return;
    }
    if (id !== cardId) {
      cardId = id;
      card.innerHTML = roleCardHtml(id);
      card.style.setProperty('--c', ROLES[id].color);
    }
    flag(card, 'show', true);
    const w = card.offsetWidth, h = card.offsetHeight, pad = 14;
    const gap = Math.min(innerHeight * .26, Math.max(22, innerWidth / 2 - w - pad));
    const stacked = innerWidth < 540 && innerHeight > 480;
    const right = innerWidth - w - pad;
    const beside = x + 22 <= right ? Math.min(x + gap, right) : Math.max(pad, x - gap - w);
    const left = stacked ? (innerWidth - w) / 2 : beside;
    const bottom = innerHeight - h - (innerHeight > 610 ? 68 : 56);
    const top = Math.max(pad, stacked ? bottom : Math.min(y - h * .45, bottom));
    card.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px) rotate(-.6deg)`;
  }

  function state(s) {
    if (s === currentState) return;
    currentState = s;
    if (s === 'MENU') refreshResume();
    roleCard(null);
    const playing = s === 'PLAYING' || s === 'WAVE_CLEAR';
    const showHud = playing || s === 'CAMP_REWARD';
    screenVisible(menu, s === 'MENU');
    flag(menu, 'hide', s !== 'MENU');
    screenVisible(hud, showHud);
    flag(hud, 'show', showHud);
    const results = s === 'VICTORY' || s === 'DEFEAT';
    screenVisible(awardsEl, results);
    flag(awardsEl, 'show', results);
    combat.state(s);
    placeMute();
  }

  function placeMute() {
    const button = root.querySelector('[data-act="mute"]');
    const parent = currentState === 'MENU' ? menu.querySelector('.hm-menu-options') : root.querySelector('.hm-debug');
    if (button && parent && button.parentElement !== parent) parent.appendChild(button);
    if (button) {
      const muted = button.getAttribute('aria-pressed')==='true';
      if (currentState==='MENU') text(button, muted ? '🔇 关' : '🔊 开');
      else button.innerHTML = sticker(muted ? 'silent' : 'voice');
    }
  }

  function updateHUD(d) {
    if (d.state && d.state !== currentState) state(d.state);
    combat.updateHUD(d);
  }

  function showAwards(result, stats) {
    renderAwards(
      awardsEl.querySelector('.hm-award-card'),
      result,
      stats,
      callbacks.onRestart,
      callbacks.onRetry,
      () => root.querySelector('[data-act="mute"]')?.getAttribute('aria-pressed') === 'true',
    );
    state(result);
  }

  function mute(isMuted) {
    // One shared control: inside the menu card there, in the debug toolbar during play.
    let b = root.querySelector('[data-act="mute"]');
    if (!b) {
      b = document.createElement('button');
      b.type = 'button'; b.className = 'hm-btn mute'; b.dataset.act = 'mute';
      root.appendChild(b);
      b.addEventListener('click', () => callbacks.onMute?.());
    }
    attr(b, 'title', isMuted ? '打开声音' : '静音');
    attr(b, 'aria-label', isMuted ? '打开声音' : '静音');
    attr(b, 'aria-pressed', !!isMuted);
    placeMute();
  }

  state('MENU');
  return { state, banner: combat.banner, update: combat.update, updateHUD, showAwards, mute, menu, hud, pickRole, restoreLineup, menuLayout, placePlates, menuZoom, roleCard, get role() { return role; } };
}
