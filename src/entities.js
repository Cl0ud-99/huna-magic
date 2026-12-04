// 实体：玩家小豆人法师"师父"（键鼠输入驱动的 Hero）；并导出粒子系统、英雄基类与法师模型
import { PLAYER } from './config.js';
import { Hero } from './entities/hero.js';
import { WizardVisual } from './entities/wizard.js';

export { ParticleSystem } from './entities/particles.js';
export { WizardVisual, Hero };

export class Player extends Hero {
  constructor({ scene, physics, particles, slots }) {
    super({ scene, physics, particles, slots, name: '师父', voice: 'player', team: 'player', kind: 'player' });
  }

  setInput(moveDir, aimPoint, aimY) {
    this.moveDir.copy(moveDir);
    this.aimPoint.copy(aimPoint);
    this.aimY = aimY;
  }

  squashTest() {
    if (this.state !== 'alive') return;
    this.body.statuses.squashed = PLAYER.squashTime;
    this.particles.emit('land', this.body.pos, { radius: 0.7, strength: 10 });
  }
}
