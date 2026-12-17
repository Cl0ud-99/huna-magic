import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Vector3 } from 'three';
import { createCampaignEnemy } from '../src/entities/campaignEnemies.js';
import { createCampaignBoss } from '../src/entities/campaignBoss.js';
import { Headmaster } from '../src/entities/boss.js';
import { WizardVisual } from '../src/entities/wizard.js';
import { updateSheep } from '../src/entities/sheep.js';
import { createMenuCast } from '../src/menuCast.js';
import { ROLES, RELEASED, studioRole, validLineup } from '../src/roles.js';
import { ULT } from '../src/config.js';
import { tryUlt, ultReady } from '../src/ultimates.js';
import { updateSpells, clearSpells } from '../src/spells.js';
import { campaignBossHarness } from './helpers/campaignBossHarness.js';
import { createCharacterVoice } from '../src/characterVoice.js';
import { clips } from '../src/studio/voices.js';
import { createAudio } from '../src/audio.js';

test('两款爱音受击或低血量时爆哭，攻击和胜利保持安静，口型随录音变化并正确复位',context=>{
  const {env} = campaignBossHarness(context);
  let seconds=0, plays=0;
  const track = {currentTime:0,play:async()=>{plays++;},pause(){this.currentTime=0;}};
  const speech = createCharacterVoice(track,undefined,undefined,undefined,()=>seconds);
  const audio = createAudio(speech.stop);
  const listener = {body:{pos:new Vector3()}};
  for (const look of ['anon_school','anon']) {
    const visual = new WizardVisual(env.scene,env.particles,{look});
    const actor = look==='anon' ? {m:{studio:visual.m}} : {visual};
    actor.body = {pos:new Vector3(0,0,7)};
    const face = visual.m.face;
    for (const event of ['hurt','low']) {
      seconds+=7;
      const rolls = [0,.99];
      speech.play(actor,event,listener,()=>rolls.shift());
      assert.equal(track.src,clips.anonCry.url);
      assert.equal(track.volume,.32);
      assert.equal(face.mode,'sob');
      const mouth = face.anchor.children[0].geometry.attributes.position;
      const opening = mouth.getY(16);
      track.currentTime = 1.1;
      speech.update();
      assert.notEqual(mouth.getY(16),opening);
      track.onended();
      assert.equal(face.mode,'neutral');
      seconds+=7;
      speech.play(actor,event,listener,()=>0);
      assert.equal(track.src,clips.anonCry.url);
      audio.setMuted(true);
      assert.equal(face.mode,'neutral');
      audio.setMuted(false);
    }
    for (const event of ['ult','kill','victory']) {
      const before=plays;
      speech.play(actor,event,listener,()=>0);
      assert.equal(plays,before);
      assert.equal(face.mode,'neutral');
    }
    visual.dispose();
  }
});

function budget(root, maxMeshes, maxFaces) {
  let meshes = 0, faces = 0;
  root.traverseVisible(o => {
    assert.ok(!o.isLight);
    if (!o.isMesh) return;
    assert.ok(!Array.isArray(o.material));
    meshes++;
    faces += (o.geometry.index ?? o.geometry.attributes.position).count / 3;
  });
  assert.ok(meshes <= maxMeshes && faces <= maxFaces, `${meshes} meshes, ${faces} triangles`);
}

function checkRemoval(actor) {
  const counts = new Map();
  actor.visualRoot.traverse(o => {
    for (const resource of [o.material, !o.isSprite && o.geometry]) {
      if (!resource || counts.has(resource)) continue;
      counts.set(resource, 0);
      resource.addEventListener('dispose', () => counts.set(resource, counts.get(resource) + 1));
    }
  });
  actor.remove(); actor.remove();
  assert.equal(actor.visualRoot.parent, null);
  for (const [resource, count] of counts) assert.equal(count, 1, resource.type);
}

for (const [kind, prop, wind] of [
  ['alchemist', 'flask', 'waterWind'], ['hooker', 'grapple', 'hookWind'], ['warden', 'seal', 'runeWind'],
]) {
  test(`${kind} 道具随蓄力推进，打断后收回，模型避开地面预警和头顶血条`, t => {
    const { env } = campaignBossHarness(t);
    const e = createCampaignEnemy(kind, env, 0, -4);
    const item = e.m.yaw.getObjectByName(prop);
    assert.ok(item?.isMesh && item.visible, prop);
    const pose = () => {
      e.update(.016);
      const box = new Box3().setFromObject(e.visualRoot, true).translate(e.renderPos.clone().negate());
      assert.ok(box.min.y >= -.03 && box.max.y < e.body.height + .3, `${box.min.y} .. ${box.max.y}`);
      return item.matrixWorld.clone();
    };
    const idle = pose();
    e.mode = wind; e.modeT = .7;
    const early = pose();
    e.modeT = .08;
    const late = pose();
    assert.ok(!idle.equals(early) && !early.equals(late));
    e.interrupt();
    assert.ok(pose().equals(idle));
    budget(e.visualRoot, 7, 3000);
    e.remove();
  });

  test(`${kind} 击闪只影响本体，变羊隐藏整套配件，重复清理仅释放一次`, t => {
    const { env } = campaignBossHarness(t);
    const e = createCampaignEnemy(kind, env, 0, -4), other = createCampaignEnemy(kind, env, 1, -4);
    e.flash = .1; e.update(.01);
    e.visualRoot.traverseVisible(o => { if (o.isMesh) assert.equal(o.material.emissiveIntensity, .7); });
    for (const mat of other.m.mats) assert.notEqual(mat.emissiveIntensity, .7);
    e.update(.2);
    assert.deepEqual(e.m.mats.map(m => m.emissiveIntensity), e.baseIntensity);
    e.body.statuses.sheep = 1; updateSheep(.016);
    assert.equal(e.visualRoot.visible, false);
    e.body.statuses.sheep = 0; updateSheep(.016);
    assert.equal(e.visualRoot.visible, true);
    checkRemoval(e); other.remove();
  });
}

for (const [kind, part] of [['alchemist', 'valve'], ['archmage', 'astrolabe']]) {
  test(`${kind} 专属机构参与施法，保留水晶、弹簧、狂怒和共享光晕`, t => {
    const h = campaignBossHarness(t);
    const boss = h.track(createCampaignBoss(h.env, 0, -4, kind));
    const dean = h.track(new Headmaster(h.env));
    const m = boss.visual.m, gear = m.yaw.getObjectByName(part);
    assert.ok(gear?.isMesh && gear.visible);
    assert.equal(dean.visualRoot.getObjectByName(part), undefined);
    assert.equal(m.hatSegs.length, 4);
    assert.ok(new Box3().setFromObject(m.yaw, true).max.y < 3.2);
    const rest = gear.quaternion.clone();
    boss.startWind(boss.spells[0], .8); boss.update(.05, .5);
    assert.ok(gear.quaternion.angleTo(rest) > .05);
    assert.ok(m.orbs.every(o => o.group.visible));
    assert.equal(m.crystal.material.color.getHexString(), m.crystalHalo.material.color.getHexString());
    budget(m.yaw, 34, 10000);
    boss.enrage();
    assert.equal(m.mats.trim.color.getHexString(), boss.auraColors.rageInner.slice(1));
    let sharedDisposed = false;
    for (const shared of [m.crystalHalo.geometry, m.crystalHalo.material.map]) {
      const flag = () => { sharedDisposed = true; };
      shared.addEventListener('dispose', flag);
      t.after(() => shared.removeEventListener('dispose', flag));
    }
    checkRemoval(boss);
    assert.equal(sharedDisposed, false);
  });
}

test('菜单和战斗的四个位置使用相同的工作室造型与法杖', t => {
  const { env } = campaignBossHarness(t);
  const { members } = createMenuCast(env);
  const looks = [];
  for (const { id, v } of members) {
    const battle = new WizardVisual(env.scene, env.particles, { ...ROLES[id].visual, aimRing: true });
    assert.equal(v.m.face.look,ROLES[id].look);
    assert.equal(battle.m.face.look,v.m.face.look);
    assert.deepEqual(v.m.crystal.getWorldPosition(new Vector3()),battle.m.crystal.getWorldPosition(new Vector3()));
    looks.push(battle.m.face.look);
    battle.dispose();
  }
  assert.ok(validLineup(looks));
  assert.ok(!validLineup([...looks.slice(1),'unreleased']));
  assert.ok(!validLineup([...looks.slice(1),looks[1]]));
});

test('工作室正式造型逐个创建、施法、结算大招并释放模型', t => {
  const {env,hero} = campaignBossHarness(t);
  const caster = hero(0,0), target = hero(0,2);
  target.team = 'enemy';
  Object.assign(caster,{canAct:()=>true,aimDir:new Vector3(0,0,1),aimPoint:target.body.pos.clone(),maxHp:20});
  assert.equal(RELEASED.length,16);
  for (const look of RELEASED) {
    const role = studioRole('master',look);
    const visual = new WizardVisual(env.scene,env.particles,role.visual);
    assert.equal(visual.m.face.look,look);
    if (look==='nailong') {
      assert.ok(visual.m.hat.visible);
      for (const part of ['suctionCup','plungerHandle']) assert.ok(visual.m.hat.getObjectByName(part)?.visible);
    }
    Object.assign(caster,{role,visual,energy:ULT.max,snapCooldown:0});
    target.hp = 20;
    assert.ok(tryUlt(caster),look);
    assert.equal(caster.energy,0);
    visual.update(.03,1,{pos:caster.body.pos,vel:caster.body.vel,grounded:true,aimPoint:caster.aimPoint,aimY:0,statuses:caster.body.statuses});
    assert.equal(visual.m.rig.state.action,'cast');
    for (let step=0;step<48;step++) updateSpells(.1);
    if (look==='spring') {
      caster.energy = ULT.max;
      assert.equal(caster.snapCooldown,45);
      assert.equal(ultReady(caster),false);
    }
    clearSpells();
    visual.dispose();
    assert.equal(visual.m.root.parent,null);
  }
});
