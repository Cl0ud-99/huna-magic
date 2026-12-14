import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Vector3 } from 'three';
import { createCampaignEnemy } from '../src/entities/campaignEnemies.js';
import { createCampaignBoss } from '../src/entities/campaignBoss.js';
import { Headmaster } from '../src/entities/boss.js';
import { WizardVisual } from '../src/entities/wizard.js';
import { updateSheep } from '../src/entities/sheep.js';
import { createMenuCast } from '../src/menuCast.js';
import { ROLES } from '../src/roles.js';
import { campaignBossHarness } from './helpers/campaignBossHarness.js';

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

test('菜单与战斗各有相同的四种立体帽饰，不改变施法原点', t => {
  const { env } = campaignBossHarness(t);
  const { members } = createMenuCast(env);
  const shapes = new Set(), origins = [];
  for (const { id, v } of members) {
    const battle = new WizardVisual(env.scene, env.particles, { ...ROLES[id].visual, aimRing: true });
    const hat = v.m.hat.getObjectByName(id), other = battle.m.hat.getObjectByName(id);
    assert.ok(hat?.isMesh && other?.isMesh, id);
    assert.deepEqual(hat.geometry.attributes.position.array, other.geometry.attributes.position.array);
    shapes.add(hat.geometry.attributes.position.array.join(','));
    budget(hat, 1, 750);
    origins.push(battle.m.crystal.getWorldPosition(new Vector3()));
  }
  assert.equal(shapes.size, 4);
  assert.ok(origins.every(p => p.equals(origins[0])));
});
