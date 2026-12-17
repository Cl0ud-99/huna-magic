import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { assign, seats, chooseVoice, studentSizes } from '../src/classroom/seats.js';
import { conversations, caught, classmates, createConversations, facePartner, lineExpressions, mouthLevel, relayOnPick } from '../src/classroom/interactions.js';
import { ClassTrip, destinations, partyRoles } from '../src/classroom/trip.js';
import { RELEASED, ROLES } from '../src/roles.js';
import { MAP_BOSSES, STATION_BOSSES, restoreStudentLooks } from '../src/cast.js';
import { signatures } from '../src/studio/signatures.js';
import { clips, voiceChoices, voicePool, voiceReply } from '../src/studio/voices.js';

test('教室每人一座，空位不进名册，语音与气泡都对应在座学生',()=>{
  const students = seats.map(seat=>seat.id).filter(Boolean);
  assert.equal(seats.length,25);
  assert.equal(students.length,16);
  assert.equal(new Set(students).size,students.length);
  assert.deepEqual(new Set(students),new Set(RELEASED));
  const folder = new URL('../src/classroom/',import.meta.url);
  const model = readFileSync(new URL('students.glb',folder));
  const {nodes,scenes} = JSON.parse(model.subarray(20,20+model.readUInt32LE(12)));
  const actors = scenes[0].nodes.map(index=>nodes[index]);
  assert.deepEqual(actors.map(actor=>actor.name),students);
  const names = actors.map(actor=>actor.extras.name);
  assert.deepEqual(names.sort(),'耄耋 永雏塔菲 千早爱音 雪王 露比 咕咕嘎嘎 豆包 猪猪侠 奶龙 灭建国 牢大 嘉然 神乐七奈 理塘丁真 浣彩霞 赛马娘'.split(' ').sort());
  const clips = new Set();
  for (const actor of actors) {
    const voices = voicePool(actor.name);
    assert.ok(voiceChoices(voices).length > 0,actor.name);
    assert.deepEqual(actor.extras.voices,voices,actor.name);
    if (actor.name === 'snowbell') {
      assert.equal(voices.length,23);
      assert.equal(actor.extras.skill,'曼波冲线');
      assert.ok(existsSync(new URL('../../public/audio/sfx/hero/hero.snowbell.mp3',folder)));
    }
    for (const clip of voices) {
      assert.ok(!clips.has(clip));
      clips.add(clip);
      assert.ok(existsSync(new URL(`voices/${clip}.mp3`,folder)));
    }
  }
  assert.equal(clips.size,162);
  const owners = clip => actors.filter(actor=>voicePool(actor.name).includes(clip)).map(actor=>actor.name);
  assert.deepEqual(owners('anonCry'),['anon_school']);
  assert.deepEqual(owners('snapNow'),['spring']);
  assert.deepEqual(owners('snapAntWhere'),['spring']);
  assert.deepEqual(owners('snapAntHalfDay'),['spring']);
  assert.deepEqual(owners('snapSquirrel'),['spring']);
  assert.deepEqual(owners('snapAntPlace'),['postcoon']);
  assert.deepEqual(owners('snapIntro'),[]);
  assert.deepEqual(owners('berryScreamLaugh'),['berry']);
  assert.deepEqual(owners('snapTooFar'),['postcoon']);
  assert.deepEqual(owners('snapBully'),['postcoon']);
  assert.deepEqual(owners('snapLaugh'),['postcoon']);
  assert.deepEqual(owners('coonToday'),['postcoon']);
  assert.deepEqual(new Set(Object.values(conversations).flat(2).map(([speaker])=>speaker)),new Set(students));
  assert.deepEqual(new Set(Object.keys(caught)),new Set(students));
});

test('六名守关角色及四款暂时隐藏的造型不参与点名，圣诞达里奥继续守第五站',()=>{
  const bosses = Object.values(MAP_BOSSES).map(boss=>boss.look);
  assert.deepEqual(bosses,['armor','xuewang','dario_xmas','taffy_cat','maodie_maid','anon']);
  assert.equal(STATION_BOSSES[4].look,'dario_xmas');
  const hidden = ['fizz','melon','dario','nailong_baby'];
  assert.deepEqual(new Set([...RELEASED,...bosses,...hidden]),new Set(Object.keys(signatures)));
  const team=['nailong','doubao','taffy','xuewang_ball'];
  for (const look of [...bosses,...hidden]) {
    assert.throws(()=>partyRoles([look]),RangeError);
    assert.throws(()=>partyRoles([look,...team.slice(1)]),RangeError);
  }
  const roles=partyRoles(team);
  assert.deepEqual(roles.map(role=>role.look),team);
  assert.deepEqual(roles.slice(0,2).map(role=>role.shortName),['奶龙','豆包']);
  assert.deepEqual(restoreStudentLooks(['nailong_baby']),['nailong']);
  assert.deepEqual(restoreStudentLooks(['berry','digger','taffy','chili']),['berry','snowbell','taffy','chili']);
  assert.deepEqual(restoreStudentLooks(['dario_xmas','dario','fizz','melon']),['taffy','xuewang_ball','maodie','anon_school']);
});

test('雪铃好友双向可见，点名接力和四段双人对白不挤掉原有搭档',()=>{
  const friends=['maodie','taffy','anon_school','gugugaga'];
  assert.deepEqual(classmates('snowbell'),friends);
  assert.deepEqual(classmates('maodie'),['leopard','snowbell']);
  assert.ok(classmates('taffy').includes('berry'));
  const relay=relayOnPick(['snowbell'],'snowbell');
  assert.deepEqual(new Set(relay.map(([id])=>id)),new Set(['snowbell',...friends]));
  for(const friend of friends){
    assert.ok(classmates(friend).includes('snowbell'));
    const story=relayOnPick(['snowbell',friend],friend);
    assert.deepEqual(new Set(story.map(([id])=>id)),new Set(['snowbell',friend]));
    assert.equal(relayOnPick([friend,'snowbell'],'snowbell'),story);
  }
  assert.equal(relayOnPick(['maodie'],'maodie'),null);
  assert.equal(relayOnPick(['snowbell','berry'],'berry'),null);
});

test('每两段熟人和全班各演一次，每十段五组熟人各一次，同组抽完才重排',()=>{
  const students = new Set(RELEASED);
  const {recess,...favorites} = conversations;
  for (const roll of [0,.4,.999]) {
    const next = createConversations(students,()=>roll);
    const stories = Array.from({length:recess.length*2},next);
    for (let index=0;index<stories.length;index+=2) {
      assert.notEqual(recess.includes(stories[index]),recess.includes(stories[index+1]));
    }
    const cycle=Object.keys(favorites).length*2;
    for (let index=0;index+cycle<=stories.length;index+=cycle) {
      for (const group of Object.values(favorites)) {
        assert.equal(stories.slice(index,index+cycle).filter(lines=>group.includes(lines)).length,1);
      }
    }
    for (const group of Object.values(conversations)) {
      const drawn = stories.filter(lines=>group.includes(lines));
      for (let index=0;index<drawn.length;index+=group.length) {
        const batch = drawn.slice(index,index+group.length);
        assert.equal(new Set(batch).size,batch.length);
        if (index) assert.notEqual(batch[0],drawn[index-1]);
      }
    }
  }
});

test('全班每两人都有相互接话的机会，四种道具交给下一位，换座后照常回应',()=>{
  const students = new Set(RELEASED);
  const stories = Object.values(conversations).flat();
  const pairs = new Set(), props = new Set();
  assert.equal(new Set(stories.map(lines=>lines[0][1])).size,stories.length);
  for (const lines of stories) {
    for (const [index,[id,text,pass]] of lines.entries()) {
      assert.ok(text && students.has(id));
      const next = lines[index+1]?.[0];
      if (pass) {
        assert.ok(next);
        props.add(pass);
      }
      if (!next) continue;
      assert.notEqual(id,next);
      pairs.add([id,next].sort().join('/'));
    }
  }
  assert.equal(pairs.size,students.size*(students.size-1)/2);
  assert.deepEqual(props,new Set(['plane','note','sweet','paper']));
  for (const [group,pair] of [[conversations.homework,['doubao','nailong']],[conversations.delivery,['spring','postcoon']],[conversations.cat,['maodie','leopard']]]) {
    for (const lines of group) assert.deepEqual(new Set(lines.map(([id])=>id)),new Set(pair));
  }
  assert.deepEqual(new Set(conversations.club.flat().map(([id])=>id)),new Set(['anon_school','chili','gugugaga','taffy','berry']));
  assert.ok(conversations.club.some(lines=>new Set(lines.map(([id])=>id)).size===5));
  const left = {angle:.36,level:2}, right = {angle:-.12,level:0};
  assert.ok(facePartner(left,right).turn>0 && facePartner(left,right).nod>0);
  assert.ok(facePartner(right,left).turn<0 && facePartner(right,left).nod<0);
  const duo = createConversations(new Set(['nailong','doubao']),()=>.7);
  assert.ok(conversations.homework.includes(duo()));
  assert.equal(createConversations(new Set(['doubao']))(),null);
});

test('三排同学在眼睛高度的可见宽度接近，计入边座斜向镜头的透视',()=>{
  const model = readFileSync(new URL('../src/classroom/students.glb',import.meta.url));
  const length = model.readUInt32LE(12);
  const {nodes,meshes,accessors,bufferViews} = JSON.parse(model.subarray(20,20+length));
  for (const {id,x,z,level} of seats.filter(seat=>seat.id)) {
    const actor = nodes.find(node=>node.name===id);
    const head = nodes[actor.children[1]??actor.children[0]];
    const eye = actor.extras.eye-(head.matrix?.[13]??head.translation?.[1]??0);
    const position = accessors[meshes[head.mesh].primitives[0].attributes.POSITION];
    if (id==='nailong') assert.ok(position.max[1]-eye>.65,'奶龙头顶应有吸盘和木柄');
    const view = bufferViews[position.bufferView];
    const offset = 28+length+(view.byteOffset??0)+(position.byteOffset??0);
    let left = Infinity, right = -Infinity;
    for (let index=0; index<position.count; index++) {
      const start = offset+index*(view.byteStride??12);
      if (Math.abs(model.readFloatLE(start+4)-eye)>.055) continue;
      left = Math.min(left,model.readFloatLE(start));
      right = Math.max(right,model.readFloatLE(start));
    }
    const width = (right-left)*studentSizes[id]*Math.hypot(x,z)/-z;
    const target = [.83,.84,.93][level];
    assert.ok(Math.abs(width-target)<.13,`${id} ${width}`);
  }
});

test('每句对白双方的表情均已烘焙，常规说话、爱音哭声和蚁人问答均可张口',()=>{
  const model = readFileSync(new URL('../src/classroom/students.glb',import.meta.url));
  const {nodes,scenes,meshes,accessors} = JSON.parse(model.subarray(20,20+model.readUInt32LE(12)));
  const faces = new Map();
  for (const index of scenes[0].nodes) {
    const actor = nodes[index];
    const head = nodes[actor.children.at(-1)];
    const moods = new Map(head.children.map(child=>[nodes[child].extras.mood,nodes[child]]));
    for (const mood of ['neutral','talk','laugh','smirk','shock','deadpan','angry','sad']) {
      assert.ok(moods.has(mood),`${actor.name} ${mood}`);
    }
    faces.set(actor.name,moods);
  }
  for (const lines of Object.values(conversations).flat()) {
    for (const [index,[speaker,text]] of lines.entries()) {
      const listener = (lines[index+1] ?? lines[index-1])[0];
      const {speaking,listening} = lineExpressions(lines,index);
      assert.ok(faces.get(speaker).has(speaking),`${speaker} ${speaking} ${text}`);
      assert.ok(faces.get(listener).has(listening),`${listener} ${listening} ${text}`);
    }
  }
  const speech = RELEASED.map(id=>faces.get(id).get('talk'));
  for (const face of [...speech,faces.get('anon_school').get('sob'),faces.get('spring').get('sus'),faces.get('postcoon').get('sly')]) {
    const surface = meshes[face.mesh].primitives[0];
    const target = accessors[surface.targets[0].POSITION];
    assert.equal(target.count,accessors[surface.attributes.POSITION].count);
    assert.ok(target.max.some((value,axis)=>value>target.min[axis]),face.name);
  }
});

test('说话时口型随音节变化，省略号和句尾闭嘴',()=>{
  const text = '豆包，接住我的作业！';
  const levels = Array.from({length:48},(_,index)=>mouthLevel(text,index*.05));
  assert.ok(levels.every(level=>level>=0 && level<=1.31));
  assert.ok(levels.some(level=>level>.8));
  assert.equal(levels[0],0);
  assert.equal(levels.at(-1),0);
  assert.equal(mouthLevel('……',.2),0);
  assert.equal(mouthLevel(text,1.6,1.65),0);
});

test('点名与战斗共用录音，响指归灭建国，浣彩霞答句与反呛仅随对话触发不单独抽取',()=>{
  assert.equal(Object.keys(clips).length,172);
  const responses = voicePool('postcoon');
  assert.equal(responses.length,14);
  assert.equal(responses.at(-1),'snapAntPlace');
  assert.equal(chooseVoice(responses,undefined,()=>.999),'snapLaugh');
  assert.equal(chooseVoice(responses,'snapLaugh',()=>.999),'coonWatch');
  assert.equal(voicePool('spring').length,22);
  assert.equal(chooseVoice(voicePool('spring'),undefined,()=>.999),'snapAntWhere');
  assert.ok(!voiceChoices(voicePool('spring')).includes('snapSquirrel'));
  assert.ok(!voiceChoices(responses).includes('snapAntPlace'));
  assert.deepEqual(voiceReply('spring','snapAntWhere'),{look:'postcoon',clip:'snapAntPlace'});
  assert.deepEqual(voiceReply('armor','snapAntHalfDay'),{look:'postcoon',clip:'snapAntPlace'});
  assert.deepEqual(voiceReply('spring','snapAntHalfDay'),{look:'postcoon',clip:'snapAntPlace'});
  assert.deepEqual(voiceReply('postcoon','snapAntPlace'),{look:'spring',clip:'snapSquirrel'});
  assert.equal(voiceReply('spring','snapSquirrel'),null);
  const looks = Object.keys(signatures);
  assert.deepEqual(new Set(looks.filter(id=>voicePool(id).includes('snapNow'))),new Set(['spring','armor']));
  assert.deepEqual(new Set([...looks,'digger'].flatMap(voicePool)),new Set(Object.keys(clips)));
  for (const clip of Object.values(clips)) assert.ok(existsSync(new URL(clip.url)));
});

test('每位同学在自己的语音里随机抽取，有多条时连续两次不重复',()=>{
  const pool = ['taffyA','taffyB','taffyC'];
  assert.equal(chooseVoice(pool,undefined,()=>.4),'taffyB');
  assert.equal(chooseVoice(pool,'taffyB',()=>0),'taffyA');
  assert.equal(chooseVoice(pool,'taffyB',()=>.999),'taffyC');
  assert.equal(chooseVoice(['catCalm'],'catCalm'),'catCalm');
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
  assert.deepEqual(assign(team,1,'xuewang_ball'),{team:['maodie','xuewang_ball','taffy',null],slot:3});
  assert.deepEqual(assign(team,0,'xuewang_ball'),{team:['xuewang_ball',null,'taffy',null],slot:1});
  assert.deepEqual(assign(team,1,'taffy'),{team:['maodie',null,null,null],slot:2});
  assert.deepEqual(assign(['taffy'],0,'maodie'),{team:['maodie'],slot:0});
});

test('主线按六站顺序自动推进，三十六关、十二张成长卡且不能跳关',()=>{
  const path=[1,4,6,2,5,3];
  assert.deepEqual(destinations().map(map=>map.id),path);
  assert.deepEqual(destinations().map(map=>map.state),['current','next','locked','locked','locked','locked']);
  for (const id of path.slice(1)) assert.throws(()=>new ClassTrip(id),RangeError);
  assert.throws(()=>new ClassTrip(7),RangeError);
  const run=new ClassTrip();
  assert.equal(run.total,36);
  for (let wave=1;wave<=36;wave++) {
    const station=Math.ceil(wave/6);
    assert.equal(run.current.floor,path[station-1]);
    assert.equal(run.current.station,station);
    assert.equal(run.current.difficulty,['简单','普通','进阶','困难','专家','大师'][station-1]);
    assert.equal(run.current.stage,(wave-1)%6+1);
    if (wave%6===0) {
      assert.equal(run.current.mapBoss,STATION_BOSSES[station-1]);
      assert.equal(run.current.bossHp,52+15*(station-1));
    }
    const restored=ClassTrip.fromSnapshot(run.snapshot());
    assert.equal(restored.linear,true);
    assert.deepEqual(restored.current,run.current);
    const result=run.clearWave(wave);
    if (wave%3===0) {
      assert.equal(result.final,wave===36);
      assert.ok(run.choose(result.options[0].id));
    }
    if (wave===36) break;
    if (wave%6) assert.ok(run.advance());
    else {
      assert.ok(run.awaitingMap);
      const maps=destinations({completed:station,current:path[station]});
      assert.equal(maps.filter(map=>map.status==='已通过').length,station);
      assert.deepEqual(maps.filter(map=>map.selectable).map(map=>map.id),[path[station]]);
      for (const id of path) if (id!==path[station]) assert.equal(run.advance(id),false);
      assert.ok(run.advance());
    }
  }
  assert.ok(run.finished);
  assert.equal(run.build.length,12);
  assert.deepEqual(run.route,path);
  assert.equal(run.advance(4),false);
});

test('仅过关地图可演练，保留相应难度、首领和预设成长，毕业后解锁自由挑战',()=>{
  const path=[1,4,6,2,5,3];
  for (let completed=0;completed<=path.length;completed++) {
    const available=options=>destinations({completed,...options}).filter(map=>map.selectable).map(map=>map.id);
    assert.deepEqual(available({}),[1]);
    assert.deepEqual(available({mode:'practice'}),path.slice(0,completed));
    assert.deepEqual(available({mode:'free',visited:[4]}),completed===6?[1,6,2,5,3]:[]);
    if (completed<6) {
      assert.throws(()=>new ClassTrip(path[completed],'practice',completed),RangeError);
      assert.throws(()=>new ClassTrip(5,'free',completed),RangeError);
    }
    if (completed>0) {
      const practice=new ClassTrip(path[completed-1],'practice',completed);
      assert.equal(practice.current.station,completed);
      assert.equal(practice.total,6);
      assert.equal(practice.build.length,(completed-1)*2);
      assert.equal(practice.waves[5].mapBoss,STATION_BOSSES[completed-1]);
    }
  }
  const free=new ClassTrip(3,'free',6);
  assert.equal(free.current.difficulty,'简单');
  assert.equal(free.linear,false);
  assert.equal(free.total,36);
});

test('单人加强只给本局加一心，组队按点名顺序上场',()=>{
  for (const {id} of seats.filter(seat=>seat.id)) {
    const solo=partyRoles([id],false);
    assert.equal(solo.length,1);
    assert.equal(solo[0].look,id);
    assert.equal(partyRoles([id],true)[0].hp,solo[0].hp+1);
    assert.equal(ROLES.master.hp,solo[0].hp);
  }
  const team=['taffy','laoda','nailong','maodie'];
  const roles=partyRoles(team,true);
  assert.deepEqual(roles.map(role=>role.look),team);
  assert.equal(roles[0].hp,ROLES.master.hp);
  assert.throws(()=>partyRoles(['laoda','laoda','taffy','maodie']),RangeError);
});
