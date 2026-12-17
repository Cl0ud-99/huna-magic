// 实体：玩家小豆人法师"师父"（键鼠输入驱动的 Hero）；并导出粒子系统、英雄基类与法师模型
import { PLAYER } from './config.js';
import { ROLES } from './roles.js';
import { Hero } from './entities/hero.js';
import { WizardVisual } from './entities/wizard.js';
import { spellCtx } from './spells.js';
import { startSprint } from './studentTalents.js';

export { ParticleSystem } from './entities/particles.js';
export { WizardVisual, Hero };

export class Player extends Hero {
  constructor({ scene, physics, particles, slots }) {
    const role = ROLES.master;
    super({ scene, physics, particles, slots, name: role.name, voice: role.voice, team: 'player', kind: 'player', visual: role.visual, visualKey: role.look });
    this.applyRole(role); // 开局时 main 会换成玩家选中的角色
  }

  setInput(moveDir, aimPoint, aimY, airAim = false) {
    this.moveDir.copy(moveDir);
    this.aimPoint.copy(aimPoint);
    this.aimY = aimY;
    this.airAim = airAim;
  }

  // Shift 冲刺：沿当前移动方向猛冲一小段；冷却中、被控住或没在移动时返回 false
  dash(dir) {
    if (!this.canAct() || dir.lengthSq() < 1e-6 || this.dashT > 0) return false;
    const b = this.body;
    this.dashT = PLAYER.dashCooldown * (this.campaignPerks?.dashCdMul ?? 1);
    startSprint(this,dir);
    b.vel.x = dir.x * PLAYER.dashSpeed;
    b.vel.z = dir.z * PLAYER.dashSpeed;
    // 短暂的硬直让冲刺速度先冲出去，而不是立刻被地面摩擦拉回行走速度。
    b.stun = Math.max(b.stun, PLAYER.dashStun);
    this.particles.emit('ring', b.pos, { color: '#bfe9ff' });
    this.particles.emit('dust', b.pos);
    this.visual.kick('recoil');
    spellCtx.sfx('whoosh', b.pos);
    return true;
  }

  squashTest() {
    if (this.state !== 'alive') return;
    this.body.statuses.squashed = PLAYER.squashTime;
    this.particles.emit('land', this.body.pos, { radius: 0.7, strength: 10 });
  }
}
