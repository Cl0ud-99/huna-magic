import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import modelUrl from './students.glb?url';
import { buildRoom } from './room.js';
import { daylight } from './light.js';
import { createRegister } from './register.js';
import { createMagic } from './magic.js';
import { restingPoses, seats, studentSizes } from './seats.js';
import { caught, createConversations, facePartner, lineExpressions, mouthLevel, relayOnPick } from './interactions.js';
import { clips, performVoice, voicePool } from '../studio/voices.js';
import { moodFace } from '../ui/moodFace.js';
import { getSetting } from '../settings.js';

const seatLift = {maodie:.045,nailong:.09,zhuzhuxia:.03,laoda:-.11};
const clamp = THREE.MathUtils.clamp;

function classroomFace(head) {
  if (!head?.children.length) return;
  const poses = new Map(head.children.map(mesh=>[mesh.userData.mood,mesh]));
  for (const mesh of poses.values()) mesh.visible = false;
  let shown = poses.get('neutral');
  shown.visible = true;
  return {get mode() { return shown.userData.mood; }, voice(mode,amount=0) {
    const next = poses.get(mode) ?? poses.get('neutral');
    if (next!==shown) {
      shown.visible = false;
      shown = next;
      shown.visible = true;
    }
    if (shown.morphTargetInfluences) shown.morphTargetInfluences[0] = amount/1.31;
  }};
}

let castLoad;
export function loadStudents() {
  return castLoad ??= new GLTFLoader().loadAsync(modelUrl).catch(error=>{
    castLoad=null;
    throw error;
  });
}

export async function createStage(canvas, bubble, onPick, onLook, onBellRing) {
  const models=loadStudents();
  const quality=getSetting('graphicsQuality');
  const renderer = new THREE.WebGLRenderer({canvas,antialias:quality!=='low'});
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(55,1,.1,25);
  camera.position.y = 1.7;
  const { bell, update: updateRoom, backdrop } = buildRoom(scene);
  if (typeof window !== 'undefined') window.__classroomBackdrop = backdrop;
  const register = createRegister(scene);
  const cast = await models;
  castLoad=null;
  const cloth = daylight(new THREE.MeshPhongMaterial({vertexColors:true,side:THREE.DoubleSide,specular:'#28212a',shininess:22}));
  let gaze = '', target = 0, limit = 0, time = 0, team = [], quietUntil = 0, caughtUntil = 0;
  let bellRingAt = -99, bellCaught = null, bellExcuseIndex = 0, lastChatter = null;
  const bellRestless = new Set(['nailong', 'maodie', 'postcoon', 'spring', 'laoda', 'xuewang_ball', 'zhuzhuxia']);
  const bellConscientious = new Set(['doubao', 'lubi']);
  let beat = 0, line = 0;
  const deskBellBtn = document.createElement('button');
  deskBellBtn.type = 'button';
  deskBellBtn.id = 'desk-bell';
  deskBellBtn.dataset.state = 'idle';
  deskBellBtn.setAttribute('aria-label', '摇响讲台铃');
  deskBellBtn.title = '点一下摇响铃，让全班看老师';
  document.querySelector('#room').insertBefore(deskBellBtn, bubble);
  const students = new Map();
  function look(id) {
    if (id === gaze) return;
    gaze = id;
    caughtUntil = time + 1.65;
    onLook(students.get(id));
  }
  for (const [index,seat] of seats.entries()) {
    const {id,level,x,z} = seat;
    if (!id) continue;
    const model = cast.scene.getObjectByName(id);
    model.traverse(node=>{ if (node.isMesh) node.material = cloth; });
    const face = classroomFace(model.children.at(-1));
    scene.add(model);
    const button = document.createElement('button');
    button.className = 'student';
    button.dataset.id = id;
    button.setAttribute('aria-label',model.userData.name);
    button.onpointerenter = event => { if (event.pointerType !== 'touch') look(id); };
    button.onpointerleave = button.onblur = () => { if (gaze === id) look(''); };
    button.onfocus = () => { if (button.matches(':focus-visible')) { center(id); look(id); } };
    button.onclick = () => onPick(id);
    document.querySelector('#students').append(button);
    const size = studentSizes[id];
    model.scale.setScalar(size);
    const angle = Math.atan2(-x,-z);
    const rest = restingPoses[id] ?? {lean:0,turn:0,drop:0};
    students.set(id,{...seat,...model.userData,voices:voicePool(id),model,face,button,size,angle,index,rest,stand:0,tilt:rest.lean,turn:rest.turn,drop:rest.drop,nod:0,
      bellReactAt:-99,bellShockUntil:-99,bellUntil:-99,bellPeekDur:.9,bellRelaxDamp:6,bellHop:.08,bellPeekSign:1});
  }
  const nextConversation = createConversations(students);
  let lines = nextConversation(), rollCall;
  function voice(actor,clip,track,partner) {
    rollCall?.actor.face?.voice(null);
    rollCall?.partner?.face?.voice(null);
    rollCall = actor ? {actor,clip,track,partner} : null;
  }
  const magic = createMagic(scene,students);
  function ringDeskBell() {
    bellRingAt = time;
    quietUntil = Math.max(quietUntil, time + 3.45);
    for (const student of students.values()) {
      const slowReact = ['maodie', 'lubi', 'gugugaga'].includes(student.id);
      const [minHold, maxHold] = bellRestless.has(student.id) ? [2.5, 3.7]
        : bellConscientious.has(student.id) ? [5.2, 6.5]
        : [3.7, 5.1];
      student.bellReactAt = time + (slowReact ? .07 : 0) + Math.random() * .13;
      student.bellShockUntil = student.bellReactAt + .44 + Math.random() * .2;
      student.bellHop = .065 + Math.random() * .032;
      student.bellUntil = time + minHold + Math.random() * (maxHold - minHold);
      student.bellPeekDur = .75 + Math.random() * .55;
      student.bellRelaxDamp = 3.8 + Math.random() * 4.4;
      student.bellPeekSign = Math.random() < .5 ? -1 : 1;
    }
    const excusePool = ['nailong','maodie','taffy','xuewang_ball','postcoon','anon_school','doubao','gugugaga']
      .map(id => students.get(id)).filter(Boolean);
    const actor = (lastChatter && students.get(lastChatter.id)) || excusePool[(bellExcuseIndex++) % excusePool.length];
    bellCaught = actor ? { actor, line: caught[actor.id] || '……我在听！', until: time + 1.9, startedAt: time } : null;
    beat = -.8;
    line = 0;
    lines = nextConversation();
    deskBellBtn.dataset.state = 'attention';
    deskBellBtn.dataset.attentive = String(students.size);
    deskBellBtn.classList.remove('ringing');
    void deskBellBtn.offsetWidth;
    deskBellBtn.classList.add('ringing');
    onBellRing?.();
  }
  deskBellBtn.onclick = ringDeskBell;
  function center(id) {
    const student = students.get(id);
    target = clamp(student.angle,-limit,limit);
  }
  function turn(direction) {
    target = clamp(target + direction * Math.min(limit,.34),-limit,limit);
    look('');
  }
  let qualityCap = quality==='low' ? 1 : quality==='high' ? 2 : 1.5;
  let lastWidth=0, lastHeight=0, lastDensity=0;
  function setQuality(q) {
    qualityCap = q === 'low' ? 1 : q === 'high' ? 2 : 1.5;
    resize();
  }
  function resize() {
    const density=Math.min(qualityCap,devicePixelRatio,Math.sqrt(2200000/(innerWidth*innerHeight)));
    if (innerWidth===lastWidth && innerHeight===lastHeight && density===lastDensity) return;
    lastWidth=innerWidth;
    lastHeight=innerHeight;
    lastDensity=density;
    const aspect = innerWidth/innerHeight;
    const halfHeight = clamp(.89/aspect,.467,.64);
    camera.aspect = aspect;
    camera.fov = THREE.MathUtils.radToDeg(2*Math.atan(halfHeight));
    limit = Math.max(0,.715-Math.atan(halfHeight*aspect));
    target = clamp(target,-limit,limit);
    camera.rotation.y = target;
    document.getElementById('classroom').classList.toggle('narrow',limit>0);
    camera.updateProjectionMatrix();
    renderer.setDrawingBufferSize(innerWidth,innerHeight,density);
  }
  resize();
  window.addEventListener('resize',resize);
  function select(next) {
    if (team.length!==next.length || next.some((id,index)=>id!==team[index])) {
      const signing=team.length ? next.findIndex(id=>id && !team.includes(id)) : -1;
      register.sign(next.map(id=>students.get(id)?.name),signing,time);
      const story=signing>=0 && relayOnPick(next,next[signing]);
      if (story && story.every(([id])=>students.has(id))) {
        lines=story;
        line=0;
        beat=-.25;
      }
    }
    team = next;
    if (time>.12) quietUntil = time + 1.8;
    for (const {button,id} of students.values()) {
      const number = team.indexOf(id)+1;
      button.setAttribute('aria-pressed',String(number>0));
      button.dataset.number = number || '';
    }
  }
  const point = new THREE.Vector3();
  const bellPoint = new THREE.Vector3();
  function pose(student,delta,speaker,partner,mood,studentAttention=false,studentShock=false) {
    const {id,index,x,z,floor,level,model,eye,angle,size,button,rest} = student;
    const attention = studentAttention || (!partner && (gaze===id || team.includes(id)));
    const chat = !studentAttention && partner && facePartner(student,partner);
    const live = !studentAttention && speaker===student;
    const phase = time*(1.5+index%5*.28)+index*4;
    const peeking = Math.max(0,Math.sin(time*.55+index*1.64))**5;
    const asleep = !attention && !chat && ['maodie','lubi','gugugaga'].includes(id) ? peeking : 0;
    const laughing = !studentAttention && mood==='laugh' ? 1 : 0;
    const peekingOut = studentAttention && (student.bellUntil - time) < student.bellPeekDur;
    const peekAmt = peekingOut ? clamp(1 - (student.bellUntil - time) / student.bellPeekDur, 0, 1) : 0;
    const restPeek = peekAmt > 0 ? student.bellPeekSign * .24 * peekAmt + rest.turn * .35 * peekAmt : 0;
    const turn = attention ? restPeek : chat?.turn ?? rest.turn+Math.sin(phase*.45)*.24*peeking;
    const shockHop = studentShock ? Math.sin(clamp((time - student.bellReactAt)/.32, 0, 1) * Math.PI) * student.bellHop : 0;
    const bounce = (live ? .028 : 0)*Math.abs(Math.sin(time*12)) + laughing*.045*Math.sin(time*21) + shockHop;
    const relaxing = !studentAttention && time >= student.bellUntil && time < student.bellUntil + 1.4;
    const dampTurn = studentAttention ? (peekingOut ? 9 : 16) : relaxing ? student.bellRelaxDamp : 9;
    const dampTilt = studentAttention ? (peekingOut ? 9 : 16) : relaxing ? student.bellRelaxDamp : 10;
    student.stand = THREE.MathUtils.damp(student.stand,team.includes(id)?1:0,11,delta);
    student.turn = THREE.MathUtils.damp(student.turn,turn,dampTurn,delta);
    const tilt = attention ? (peekAmt > 0 ? rest.lean * .35 * peekAmt : 0) : chat ? -turn*.15 : rest.lean+.07*Math.sin(phase*.72)*peeking;
    student.tilt = THREE.MathUtils.damp(student.tilt,tilt,dampTilt,delta);
    const drop = attention ? (peekAmt > 0 ? rest.drop * .3 * peekAmt : 0) : chat ? rest.drop*.2 : rest.drop+asleep*.055;
    student.drop = THREE.MathUtils.damp(student.drop,drop,dampTilt,delta);
    const reaction = mood==='shock' ? -.15 : mood==='sad' ? .13 : 0;
    const nod = studentAttention ? (studentShock ? -.14 : peekAmt > 0 ? rest.drop * .22 * peekAmt : 0) : attention ? 0 : (chat?.nod ?? asleep*.22+rest.drop*.55) + (live ? .09*Math.sin(time*12) : 0) + reaction;
    student.nod = THREE.MathUtils.damp(student.nod,[-.055,.045,.18][level]+nod,dampTilt,delta);
    const height = floor+[1.23,1.27,1.5][level]+(seatLift[id]??0)+student.stand*.16 + .014*Math.sin(phase)+bounce-student.drop;
    const head = model.children[1];
    model.rotation.set(head?0:student.nod*.48,angle+student.turn*(head ? .28 : 1),student.tilt*(head ? .48 : 1),'YXZ');
    if (head) head.rotation.set(student.nod,student.turn*.72,student.tilt,'YXZ');
    const eyeX = x-student.tilt*.76;
    point.set(0,eye*size,0).applyQuaternion(model.quaternion);
    model.position.set(eyeX-point.x,height-point.y,z-point.z);
    point.set(eyeX,height,z).applyMatrix4(camera.matrixWorldInverse);
    const unit = innerHeight*camera.projectionMatrix.elements[5]/(-2*point.z);
    point.applyMatrix4(camera.projectionMatrix);
    student.screenX = Math.round((1+point.x)*innerWidth/2);
    student.screenY = Math.round((1-point.y)*innerHeight/2);
    const width = Math.max(34,Math.round(unit*[.92,.95,1.07][level]));
    const boxHeight = Math.max(34,Math.round(unit*[.83,.84,.95][level]));
    student.radius = boxHeight/2;
    button.style.width = `${width}px`;
    button.style.height = `${boxHeight}px`;
    button.style.transform = `translate(${student.screenX-width/2}px,${student.screenY-boxHeight/2}px)`;
  }
  const faceIcon = document.createElementNS('http://www.w3.org/2000/svg','svg');
  faceIcon.setAttribute('viewBox','0 0 32 32');
  faceIcon.setAttribute('aria-hidden','true');
  const message = document.createElement('span');
  bubble.append(faceIcon,message);
  function speak(actor,text) {
    bubble.hidden = !actor;
    if (bubble.hidden) return;
    const outside = actor.screenX<0 || actor.screenX>innerWidth;
    bubble.classList.toggle('outside',outside);
    if (outside) {
      text = actor.screenX<0 ? `◀ ${actor.name}　${text}` : `${actor.name}　${text} ▶`;
    }
    if (message.textContent!==text || bubble.dataset.speaker!==actor.id) {
      message.textContent = text;
      bubble.dataset.speaker = actor.id;
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        bubble.animate([{scale:'.82',opacity:0},{scale:'1.04',opacity:1},{scale:'1'}],{duration:190,easing:'ease-out'});
      }
    }
    const mood = actor.face?.mode ?? 'neutral';
    if (bubble.dataset.mood!==mood) {
      bubble.dataset.mood = mood;
      faceIcon.innerHTML = moodFace(mood);
    }
    const below = !outside && actor.level===0;
    bubble.classList.toggle('below',below);
    const half = bubble.offsetWidth/2;
    const left = clamp(actor.screenX,half+6,innerWidth-half-6);
    const distance = ['spring','nailong'].includes(actor.id) ? 2.65 : 1.05;
    const offset = actor.level===1 ? actor.radius*.73 : actor.radius*distance+10;
    const top = outside ? innerHeight*.18 : actor.screenY+(below?offset:-offset);
    bubble.style.left = `${left}px`;
    bubble.style.top = `${Math.max(top,bubble.offsetHeight+5)}px`;
    bubble.style.setProperty('--tip',`${clamp(actor.screenX-left,16-half,half-16)}px`);
  }
  let previous = 0, view = null, frameId;
  function frame(now) {
    frameId = requestAnimationFrame(frame);
    if (document.hidden || now-previous<40 || canvas.closest('[inert]') ||
        document.querySelector('#register[open],.hm-player[open]')) return;
    const delta = Math.min(.12,(now-previous)/1000);
    previous = now;
    if (view) {
      view.draw(renderer,delta);
      return;
    }
    time += delta;
    camera.rotation.y = THREE.MathUtils.damp(camera.rotation.y,target,12,delta);
    camera.updateMatrixWorld();
    register.update(time);
    updateRoom(time);
    const bellElapsed = time - bellRingAt;
    if (bell) {
      if (bellElapsed >= 0 && bellElapsed < 1.1) {
        const decay = Math.exp(-bellElapsed * 4.4);
        const hop = Math.sin(clamp(bellElapsed / .28, 0, 1) * Math.PI) * .055;
        bell.position.y = 1.078 + hop;
        bell.rotation.set(Math.cos(bellElapsed * 34) * .12 * decay, 0, Math.sin(bellElapsed * 42) * .28 * decay);
        const squash = 1 + Math.sin(clamp(bellElapsed / .22, 0, 1) * Math.PI) * .08;
        bell.scale.set(squash, 2 - squash, squash);
      } else {
        bell.position.y = 1.078;
        bell.rotation.set(0, 0, 0);
        bell.scale.set(1, 1, 1);
      }
    }
    if (rollCall && (rollCall.track.paused || rollCall.track.ended)) voice();
    if (bellCaught && time >= bellCaught.until) bellCaught = null;
    const quiet = rollCall || time<quietUntil;
    const interrupted = !quiet && beat>=0 && time<caughtUntil && (lines?.[line]?.[0]===gaze || (lines?.[line+1] ?? lines?.[line-1])?.[0]===gaze);
    if (lines && !quiet && !interrupted) {
      beat += delta;
      if (beat>=2.55) {
        beat = 0;
        if (++line===lines.length) { line=0; lines=nextConversation(); beat=-2.5; }
      }
    }
    const [id,text,pass] = lines?.[line] ?? [];
    const chatting = !quiet && !interrupted && beat>=0 && !!lines;
    const speaker = rollCall?.actor ?? (interrupted ? students.get(gaze) : chatting && students.get(id));
    if (chatting && id) lastChatter = students.get(id);
    const partner = rollCall?.partner ?? (chatting && students.get((lines[line+1] ?? lines[line-1])?.[0]));
    if (chatting) {
      for (const participant of [speaker, partner]) {
        if (participant && time < participant.bellUntil) participant.bellUntil = Math.min(participant.bellUntil, time + .2);
      }
    }
    const previousSpeaker = chatting && students.get(lines[line-1]?.[0]);
    const faces = chatting && lineExpressions(lines,line);
    const caughtTime = 1.65-(caughtUntil-time);
    magic.update(time,team,chatting && pass,beat,speaker,partner);
    let attentiveCount = 0;
    for (const student of students.values()) {
      const studentAttention = time >= student.bellReactAt && time < student.bellUntil;
      const studentShock = time >= student.bellReactAt && time < student.bellShockUntil;
      const studentPeeking = studentAttention && (student.bellUntil - time) < student.bellPeekDur;
      if (studentAttention) attentiveCount++;
      const involved = speaker && (student===speaker || student===partner || student===previousSpeaker);
      let mood = null, amount = 0;
      if (studentAttention && !rollCall) {
        if (studentShock) {
          mood = 'shock';
        } else if (bellCaught && student === bellCaught.actor) {
          mood = bellCaught.line.includes('！') ? 'sad' : 'deadpan';
          amount = mouthLevel(bellCaught.line, time - bellCaught.startedAt, 1.9);
        } else if (studentPeeking) {
          mood = bellRestless.has(student.id) ? 'smirk' : 'deadpan';
        } else {
          mood = 'neutral';
        }
      } else if (interrupted && student===speaker) {
        mood = caughtTime<.35 ? 'shock' : caught[gaze].includes('！') ? 'sad' : 'deadpan';
        amount = mouthLevel(caught[gaze],caughtTime,1.65);
      } else if (rollCall && student===partner && rollCall.track.currentTime>.25) {
        mood = (rollCall.clip==='snapAntWhere' || rollCall.clip==='snapAntHalfDay') ? 'smirk' : 'shock';
      } else if (chatting && student===speaker) {
        mood = faces.speaking;
        amount = mouthLevel(text,beat);
      } else if (chatting && student===partner && beat>.36) {
        mood = faces.listening;
      } else if (chatting && student===previousSpeaker && beat>.65) {
        mood = faces.speaking==='shock' ? 'smirk' : 'laugh';
      }
      if (student===rollCall?.actor) performVoice(student.face,rollCall.clip,rollCall.track.currentTime);
      else student.face.voice(mood,amount);
      pose(student,delta,speaker,!studentAttention && involved && (speaker===student ? partner : speaker),mood,studentAttention,studentShock);
    }
    deskBellBtn.dataset.state = attentiveCount > 0 ? 'attention' : 'idle';
    deskBellBtn.dataset.attentive = String(attentiveCount);
    bellPoint.set(1.22, 1.22, -1.8).applyMatrix4(camera.matrixWorldInverse);
    const bellDepth = -bellPoint.z;
    const bellUnit = bellDepth > .2 ? innerHeight * camera.projectionMatrix.elements[5] / (2 * bellDepth) : 0;
    bellPoint.applyMatrix4(camera.projectionMatrix);
    const bellX = Math.round((1 + bellPoint.x) * innerWidth / 2);
    const bellY = Math.round((1 - bellPoint.y) * innerHeight / 2);
    const bellSize = Math.max(46, Math.min(84, Math.round(bellUnit * .23)));
    const bellVisible = bellDepth > .2 && bellX >= -bellSize / 2 && bellX <= innerWidth + bellSize / 2 && bellY >= 0 && bellY <= innerHeight;
    deskBellBtn.hidden = !bellVisible;
    if (bellVisible) {
      deskBellBtn.style.width = `${bellSize}px`;
      deskBellBtn.style.height = `${bellSize}px`;
      deskBellBtn.style.transform = `translate(${bellX - bellSize / 2}px,${bellY - bellSize / 2}px)`;
    }
    if (rollCall?.partner) speak(speaker,clips[rollCall.clip].title);
    else if (bellCaught && time < bellCaught.actor.bellUntil) speak(bellCaught.actor, bellCaught.line);
    else if (interrupted) speak(speaker,caught[gaze]);
    else speak(chatting && beat<2.35 && speaker,text);
    renderer.render(scene,camera);
  }
  await renderer.compileAsync(scene,camera);
  frameId=requestAnimationFrame(frame);
  return {renderer,students,select,turn,center,voice,ringDeskBell,setQuality,show(next) {
    voice();
    look('');
    cancelAnimationFrame(frameId);
    if (next === 'battle' || next === 'menu') return;
    view = next;
    resize();
    previous = performance.now()-80;
    frameId = requestAnimationFrame(frame);
  }};
}
