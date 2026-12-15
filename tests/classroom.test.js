import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { assign, seats, chatter, chooseVoice } from '../src/classroom/seats.js';
import { ClassTrip, destinations, partyRoles } from '../src/classroom/trip.js';
import { ROLES } from '../src/roles.js';

test('教室每人一座，空位不进名册，语音与气泡都对应在座学生',()=>{
  const students = seats.map(seat=>seat.id).filter(Boolean);
  assert.equal(seats.length,25);
  assert.equal(students.length,19);
  assert.equal(new Set(students).size,students.length);
  const folder = new URL('../src/classroom/',import.meta.url);
  const model = readFileSync(new URL('students.glb',folder));
  const {nodes,scenes} = JSON.parse(model.subarray(20,20+model.readUInt32LE(12)));
  const actors = scenes[0].nodes.map(index=>nodes[index]);
  assert.deepEqual(actors.map(actor=>actor.name),students);
  const names = actors.map(actor=>actor.extras.name);
  assert.deepEqual(names.sort(),'耄耋 永雏塔菲 千早爱音 雪王 露比 咕咕嘎嘎 豆包 猪猪侠 达里奥 奶龙 灭建国 牢大 嘉然 神乐七奈 药水哥 理塘丁真 刘华强 浣红霞 范小勤'.split(' ').sort());
  const clips = new Set();
  for (const {extras} of actors) {
    assert.ok(extras.voices.length > 0);
    for (const clip of extras.voices) {
      assert.ok(!clips.has(clip));
      clips.add(clip);
      assert.ok(existsSync(new URL(`voices/${clip}.mp3`,folder)));
    }
  }
  assert.equal(clips.size,90);
  assert.deepEqual(new Set(chatter.flat().map(([speaker])=>speaker)),new Set(students));
});

test('每位同学在自己的语音里随机抽取，有多条时连续两次不重复',()=>{
  const pool = ['taffyA','taffyB','taffyC'];
  assert.equal(chooseVoice(pool,undefined,()=>.4),'taffyB');
  assert.equal(chooseVoice(pool,'taffyB',()=>0),'taffyA');
  assert.equal(chooseVoice(pool,'taffyB',()=>.999),'taffyC');
  assert.equal(chooseVoice(['catHiss'],'catHiss'),'catHiss');
});

test('牢大在教室里收起双臂，站起时也不会伸到邻座',()=>{
  const model = readFileSync(new URL('../src/classroom/students.glb',import.meta.url));
  const {nodes,meshes,accessors} = JSON.parse(model.subarray(20,20+model.readUInt32LE(12)));
  const actor = nodes.find(node=>node.name==='laoda');
  const body = meshes[nodes[actor.children[0]].mesh];
  const bounds = accessors[body.primitives[0].attributes.POSITION];
  assert.ok(bounds.min[0]>-.44 && bounds.max[0]<.44);
});

test('点名可替换、取消，不能重复入队',()=>{
  const team = ['maodie',null,'taffy',null];
  assert.deepEqual(assign(team,1,'xuewang'),{team:['maodie','xuewang','taffy',null],slot:3});
  assert.deepEqual(assign(team,0,'xuewang'),{team:['xuewang',null,'taffy',null],slot:1});
  assert.deepEqual(assign(team,1,'taffy'),{team:['maodie',null,null,null],slot:2});
  assert.deepEqual(assign(['taffy'],0,'maodie'),{team:['maodie'],slot:0});
});

test('六张地图任选首站，连打三十六关，难度跟站次变化',()=>{
  assert.deepEqual(destinations().filter(map=>!map.status).map(map=>map.id),[1,2,3,4,5,6]);
  for (const {id} of destinations()) {
    const first = new ClassTrip(id);
    assert.equal(first.current.floor,id);
    assert.equal(first.current.difficulty,'简单');
  }
  assert.throws(()=>new ClassTrip(7),RangeError);
  assert.throws(()=>new ClassTrip(),RangeError);
  const path=[6,3,4,1,5,2];
  const run=new ClassTrip(path[0]);
  assert.equal(run.total,36);
  for (let wave=1;wave<=36;wave++) {
    const station=Math.ceil(wave/6);
    assert.equal(run.current.floor,path[station-1]);
    assert.equal(run.current.station,station);
    assert.equal(run.current.difficulty,['简单','普通','进阶','困难','专家','大师'][station-1]);
    assert.equal(run.current.stage,(wave-1)%6+1);
    const result=run.clearWave(wave);
    if (wave%3===0) {
      assert.equal(result.final,wave===36);
      assert.ok(run.choose(result.options[0].id));
    }
    if (wave===36) break;
    if (wave%6) assert.ok(run.advance());
    else {
      assert.ok(run.awaitingMap);
      assert.equal(destinations(run.route).filter(map=>map.status==='已通过').length,station);
      for (const visited of run.route) assert.equal(run.advance(visited),false);
      assert.ok(run.advance(path[station]));
    }
  }
  assert.ok(run.finished);
  assert.equal(run.build.length,12);
  assert.deepEqual(run.route,path);
  assert.equal(run.advance(4),false);
});

test('单人加强只给本局加一心，组队按点名顺序上场',()=>{
  for (const {id} of seats.filter(seat=>seat.id)) {
    const solo=partyRoles([id],false);
    assert.equal(solo.length,1);
    assert.equal(solo[0].look,id);
    assert.equal(partyRoles([id],true)[0].hp,solo[0].hp+1);
    assert.equal(ROLES.master.hp,solo[0].hp);
  }
  const team=['taffy','laoda','nailong_baby','maodie'];
  const roles=partyRoles(team,true);
  assert.deepEqual(roles.map(role=>role.look),team);
  assert.equal(roles[0].hp,ROLES.master.hp);
  assert.throws(()=>partyRoles(['laoda','laoda','taffy','maodie']),RangeError);
});
