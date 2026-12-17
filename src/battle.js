// 波次管理：紫色传送门召唤敌人、第一层 6 波（见 config.js 的 WAVES：第 3 波精英、第 6 波老院长）、波次间补 4 桶 + 3 箱
import * as THREE from 'three';
import { WAVES, ISLAND } from './config.js';
import { APOTHEM } from './physics.js';
import { enemyStarts } from './world/floor2/spawns.js';
import { starStarts } from './world/starDisc.js';
import { ENEMY_CLASSES } from './entities/enemies.js';
import { TrainingGoblin, GoblinThrower, WarDrumPriest } from './entities/trainingEnemies.js';
import { AttackDirector } from './entities/enemyTactics.js';
import { projectiles } from './spells/projectile.js';
import { Headmaster } from './entities/boss.js';
import { createCampaignEnemy } from './entities/campaignEnemies.js';
import { createCampaignBoss } from './entities/campaignBoss.js';
import { dropIn } from './entities/champion.js';
import { RouteEnemy } from './entities/routeEnemies.js';
import { MAP_BOSSES } from './cast.js';
import { monsters, summonedMonster } from './campaign/monsters.js';
import { createMonster } from './entities/monsters.js';
import { glowMaterial, haloSprite } from './util.js';
import { spellCtx as ctx } from './spells.js';

const portals = [];
const previewRing = new THREE.RingGeometry(.79, .96, 32);
const previewColor = glowMaterial('#dc82ff', { side: THREE.DoubleSide });
function clearPreview(group) {
  for (const mark of group.markers ?? []) mark.removeFromParent();
}
const tmp = new THREE.Vector3();

function makePortal(scene, x, z, playSound = true) {
  const g = new THREE.Group();
  g.position.set(x, 0.08, z);
  const mat = glowMaterial('#a55bff', { transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.09, 8, 32), mat);
  ring.rotation.x = Math.PI / 2;
  const inner = new THREE.Mesh(new THREE.CircleGeometry(0.66, 32), glowMaterial('#6d36c8', { transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide }));
  inner.rotation.x = -Math.PI / 2;
  g.add(ring, inner, haloSprite('#a55bff', 2.2, 0.75));
  scene.add(g);
  const p = { g, ring, mat, t: 0, life: 1.25, x, z };
  portals.push(p);
  if (playSound) ctx.sfx('portal', tmp.set(x, 0.1, z));
  return p;
}

export class Battle {
  constructor(env) {
    Object.assign(this, env);
    this.waves = env.waves ?? WAVES;
    this.enemyAttacks = new AttackDirector();
    this.enemies = [];
    this.boss = null;
    this.wave = 0;
    this.done = false;
    this.completed = false;
    this.pendingReinforcements = [];
    this.waveTime = 0;
    this.spawnEnemy = this.spawnEnemy.bind(this);
  }

  // 顶部大血条显示谁：老院长优先，其次活着的精英怪
  get champion() { return this.boss ?? this.enemies.find((e) => e.elite && !e.dead && e.hp > 0) ?? null; }

  positions(count,reinforcing=false) {
    if (this.world.arena?.positions) return this.world.arena.positions(count,this.physics);
    if (this.world.arena?.floor === 2) return enemyStarts(count,this.physics,reinforcing);
    if (this.world.arena?.floor === 3) return starStarts(count,reinforcing);
    const radius = APOTHEM - 2.6 * ISLAND.scale;
    return Array.from({length:count},(_,index)=>{
      const angle = index/count * Math.PI * 2 + Math.random() * .35;
      return { x: Math.sin(angle) * radius, z: Math.cos(angle) * radius };
    });
  }

  // 精英 / 老院长的出生点：喷泉池边（岛中央，离岛边最远），在玩家所在的那一侧
  center(r) {
    const p = this.heroes?.[0]?.body?.pos;
    const a = p && Math.hypot(p.x, p.z) > 0.5 ? Math.atan2(p.x, p.z) : Math.random() * Math.PI * 2;
    return { x: Math.sin(a) * r, z: Math.cos(a) * r };
  }

  spawnEnemy(kind, x, z, bossId, bossConfig, slot) {
    if (this.physics.landing) ({x,z}=this.physics.landing({x,z}));
    const wave=this.waves[this.wave-1];
    const floor=wave?.floor??this.world.arena?.floor;
    if(wave?.monsterTeam!==undefined && kind!=='boss'){
      let unit=slot===undefined?summonedMonster(wave,kind):monsters[floor-1][slot];
      const living=this.enemies.filter(enemy=>!enemy.dead && enemy.hp>0);
      const reserved = slot===undefined ? this.pendingReinforcements[0]?.markers?.length ?? 0 : 0;
      if(living.length + reserved >= 6)return null;
      if(unit.slot>=8 && unit.slot<12 && living.some(enemy=>(enemy.monster?.slot>>1)===(unit.slot>>1))){
        unit=monsters[floor-1][wave.monsterTeam];
      }
      const enemy=createMonster(unit,this,x,z,wave.station);
      this.enemies.push(enemy);
      this.ui?.onEncounter?.(enemy);
      return enemy;
    }
    if(floor>=4&&(kind==='elite'||floor===4&&kind==='priest')){
      const enemy=new RouteEnemy(kind,this,x,z,floor);
      this.enemies.push(enemy);
      return enemy;
    }
    if (kind === 'boss') {
      const mapBoss = wave?.mapBoss ?? (floor>=4 ? MAP_BOSSES[floor] : null);
      if (mapBoss?.skill) this.boss = new RouteEnemy(kind,this,x,z,floor,mapBoss);
      else if (bossId) this.boss = createCampaignBoss(this, x, z, bossId, mapBoss);
      else this.boss = new Headmaster(this, x, z, {cfg:bossConfig, mapBoss});
      this.enemies.push(this.boss);
      if (mapBoss) this.ui?.onEncounter?.(this.boss,mapBoss);
      return this.boss;
    }
    const campaignEnemy = createCampaignEnemy(kind, this, x, z);
    if (campaignEnemy) { this.enemies.push(campaignEnemy); return campaignEnemy; }
    const Type = kind === 'goblin' ? TrainingGoblin : kind === 'thrower' ? GoblinThrower : kind === 'priest' ? WarDrumPriest : ENEMY_CLASSES[kind];
    if (!Type) return null;
    const e = new Type(this, x, z);
    this.enemies.push(e);
    return e;
  }

  get pendingCount() { return this.pendingReinforcements.reduce((n,r)=>n+r.list.reduce((m,[,c])=>m+c,0),0); }

  startWave(index) {
    this.wave = index;
    this.waveTime = 0;
    this.completed = false;
    const def = this.waves[index - 1];
    this.pendingReinforcements = (def?.reinforcements ?? []).map(r=>({...r})).sort((a,b)=>a.at-b.at);
    if (!def) return;
    this.world.arena?.start(def);
    if ((def.floor ?? 1) === 1) {
      this.world.props.refill('barrel', index > 1 ? 4 : 0);
      this.world.props.refill('crate', index > 1 ? 3 : 0);
    }
    this.spawnRoster(def.list, def);
  }

  spawnRoster(list, def = {}) {
    const all = (list ?? []).flatMap(([kind,count,slot])=>Array.from({length:count},()=>({kind,slot})));
    const kinds = all.filter(({kind})=>kind!=='boss'&&kind!=='elite');
    const elites = all.filter(({kind})=>kind==='elite');
    const workshop=this.world.arena?.floor===2||!!this.world.arena?.positions;
    const specialCount=workshop?elites.length+Number(!!def.boss):0;
    const points=def.markers?.map(marker=>marker.position) ?? this.positions(kinds.length+specialCount);
    if (def.boss) {
      const p = workshop ? points.shift() : this.center(3.9);
      dropIn(this.spawnEnemy('boss', p.x, p.z, def.bossId, def.bossConfig));
      if (def.bossHp) {
        const partners = this.physics.bodies.filter(body=>body.type==='apprentice' && body.userData.actor?.team==='player').length;
        const health = Math.round(def.bossHp*(1+.12*Math.min(3,partners)));
        this.boss.hp=this.boss.maxHp=health;
      }
    }
    elites.forEach(({kind,slot}, i) => {
      const p = workshop ? points.shift() : this.center(3.6);
      if (i && !workshop) { const a = Math.atan2(p.x, p.z) + i * 2.1; p.x = Math.sin(a) * 3.6; p.z = Math.cos(a) * 3.6; }
      const e = dropIn(this.spawnEnemy(kind, p.x, p.z, undefined, undefined, slot));
      if (e && def.eliteHp) e.hp = e.maxHp = def.eliteHp;
      if (e && def.hpUp) { e.hp += def.hpUp; e.maxHp += def.hpUp; }
    });
    const portalStep = Math.max(1, Math.ceil(kinds.length / 6));
    if (kinds.length > 0 && points[0]) ctx.sfx('appear', tmp.set(points[0].x, 0.1, points[0].z));
    kinds.forEach(({kind,slot}, i) => {
      const p = points[i];
      if (i % portalStep === 0) makePortal(this.scene, p.x, p.z, i === 0);
      const e = this.spawnEnemy(kind,p.x,p.z,undefined,undefined,slot);
      if (!e) return;
      e.spawnAnim = 0.42;
      this.particles?.emit?.('spawnPop', tmp.set(p.x, 0.25, p.z));
      if (def.boss) e.guard = true; // 院长的护卫：不占召唤上限
      if (def.hpUp) { e.hp += def.hpUp; e.maxHp += def.hpUp; }
    });
  }

  clear() {
    this.world.arena?.stop();
    for (const group of this.pendingReinforcements) clearPreview(group);
    this.pendingReinforcements = [];
    this.waveTime = 0;
    for (const shot of [...projectiles]) if (shot.enemyTrial) shot.dispose();
    this.enemyAttacks.clear();
    for (const e of this.enemies) {
      if (e.remove) e.remove();
      else if (e.body) { this.physics.remove(e.body); this.scene.remove(e.visualRoot); }
    }
    this.enemies.length = 0;
    this.boss = null;
    this.wave = 0;
    this.completed = false;
    this.done = false;
    for (const p of portals) { this.scene.remove(p.g); p.mat.dispose(); }
    portals.length = 0;
  }

  update(dt, t, heroes) {
    this.heroes = heroes;
    if (this.wave > 0 && !this.completed) {
      this.waveTime += dt;
      for (const group of this.pendingReinforcements) {
        if(group.remaining!==undefined){
          if(group!==this.pendingReinforcements[0]||this.enemies.filter(enemy=>!enemy.dead&&enemy.hp>0).length>group.remaining)break;
          delete group.remaining;
          group.at=this.waveTime+1.2;
        }
        if (group.at - this.waveTime > 1.2 + 1e-6) break;
        if (group.markers) continue;
        const count = group.list.reduce((n,[,qty])=>n+qty,0);
        group.markers = this.positions(count,true).map(({x,z}) => {
          const mark = new THREE.Mesh(previewRing,previewColor);
          mark.name = 'reinforcement-preview';
          mark.rotation.x = -Math.PI / 2;
          mark.position.set(x,.06,z);
          this.scene.add(mark);
          return mark;
        });
      }
      while (this.pendingReinforcements.length && this.pendingReinforcements[0].remaining===undefined && this.pendingReinforcements[0].at <= this.waveTime) {
        const group = this.pendingReinforcements.shift();
        clearPreview(group);
        this.spawnRoster(group.list, {hpUp:this.waves[this.wave-1]?.hpUp,markers:group.markers});
        this.onReinforcement?.(group);
      }
    }
    for (let i = portals.length - 1; i >= 0; i--) {
      const p = portals[i];
      p.t += dt;
      p.ring.rotation.z += dt * 2;
      p.g.scale.setScalar(1 + Math.sin(p.t * 14) * 0.08);
      p.mat.opacity = Math.max(0, 0.8 * (1 - p.t / p.life));
      if (p.t > p.life) { this.scene.remove(p.g); p.mat.dispose(); portals.splice(i, 1); }
    }
    for (const e of [...this.enemies]) {
      if (e.dead) continue;
      e.control(dt, heroes);
      if (this.world.arena?.floor >= 2 && !e.dead && e.body.drive.lengthSq() && !['charge','lunge','lungeWind'].includes(e.mode)) {
        this.world.arena.walk(e.body, e.body.drive, e.target?.body.pos ?? e.aimPoint);
      }
      e.update?.(dt, t);
    }
    this.enemies = this.enemies.filter((e) => !e.dead);
    if (this.boss?.dead) this.boss = null;
    if (!this.completed && this.enemies.some(e => e.hp > 0)) {
      this.world.arena?.step(dt, heroes, this.enemies, this.boss?.enraged,this.boss?.overloaded);
    }
    const pendingShots = [...projectiles].some(shot => shot.enemyTrial && !shot.done);
    if (this.wave > 0 && this.enemies.length === 0 && !this.pendingCount && !pendingShots && !this.completed) {
      this.completed = true;
      this.world.arena?.stop(true);
      this.onWaveClear?.(this.wave);
    }
  }
}
