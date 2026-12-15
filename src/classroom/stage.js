import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import modelUrl from './students.glb?url';
import { buildRoom } from './room.js';
import { daylight } from './light.js';
import { createRegister } from './register.js';
import { createMagic } from './magic.js';
import { seats, chatter } from './seats.js';

function paperPlane() {
  const plane = new THREE.Group();
  for (const side of [-1,1]) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute([
      .43,0,0, -.3,.06,.33*side, -.21,0,.04*side,
      .43,0,0, -.21,0,.04*side, -.22,-.15,0,
    ],3));
    geometry.addGroup(0,3,0);
    geometry.addGroup(3,3,1);
    plane.add(new THREE.Mesh(geometry,[side===1?'#fffbe0':'#bce0ff','#6b97c3'].map(color=>new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide}))));
  }
  return plane;
}

const rear = ['nailong_baby','spring','laoda'];
const front = ['taffy','anon_school'];
const sizes = {maodie:1,taffy:.87,anon_school:.9,xuewang:.98,lubi:.91,gugugaga:1,doubao:1.05,zhuzhuxia:.97,dario:1.27,nailong_baby:1.38,spring:1.08,laoda:1.15};
const caught = {taffy:'老师，我俩在对口型。',anon_school:'……我在听！',nailong_baby:'我没扔！',spring:'他扔的。',laoda:'我只负责接。'};
const clamp = THREE.MathUtils.clamp;

export async function createStage(canvas, bubble, onPick, onLook) {
  const renderer = new THREE.WebGLRenderer({canvas,antialias:true});
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(55,1,.1,25);
  camera.position.y = 1.7;
  buildRoom(scene);
  const register = createRegister(scene);
  const plane = paperPlane();
  scene.add(plane);
  const cast = await new GLTFLoader().loadAsync(modelUrl);
  const cloth = daylight(new THREE.MeshPhongMaterial({vertexColors:true,side:THREE.DoubleSide,specular:'#28212a',shininess:22}));
  let gaze = '', target = 0, limit = 0, time = 0, team = [], quietUntil = 0, caughtUntil = 0;
  let frontTime = 0, rearTime = 0, beat = 0, episode = 0, line = 0;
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
    for (const mesh of model.children) mesh.material = cloth;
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
    const size = sizes[id] ?? 1;
    if (id==='laoda') model.children[1].scale.setScalar(1.79);
    model.scale.setScalar(size);
    const angle = Math.atan2(-x,-z);
    students.set(id,{...seat,...model.userData,model,button,size,angle,index,stand:0,tilt:0,turn:0,nod:0});
  }
  const magic = createMagic(scene,students);
  function center(id) {
    const student = students.get(id);
    target = clamp(student.angle,-limit,limit);
  }
  function turn(direction) {
    target = clamp(target + direction * Math.min(limit,.34),-limit,limit);
    look('');
  }
  function resize() {
    const aspect = innerWidth/innerHeight;
    const halfHeight = clamp(.89/aspect,.467,.64);
    camera.aspect = aspect;
    camera.fov = THREE.MathUtils.radToDeg(2*Math.atan(halfHeight));
    limit = Math.max(0,.715-Math.atan(halfHeight*aspect));
    target = clamp(target,-limit,limit);
    camera.rotation.y = target;
    document.getElementById('classroom').classList.toggle('narrow',limit>0);
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(1.25,devicePixelRatio,Math.sqrt(2200000/(innerWidth*innerHeight))));
    renderer.setSize(innerWidth,innerHeight,false);
  }
  resize();
  window.addEventListener('resize',resize);
  function select(next) {
    if (team.length!==next.length || next.some((id,index)=>id!==team[index])) {
      const signing=team.length ? next.findIndex(id=>id && !team.includes(id)) : -1;
      register.sign(next.map(id=>students.get(id)?.name),signing,time);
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
  function pose(student,delta,speaker,whisper,flight) {
    const {id,index,x,z,floor,level,model,eye,angle,size,button} = student;
    const attention = gaze===id || team.includes(id);
    const chat = front.includes(id) ? whisper : 0;
    const side = id==='taffy' ? 1 : -1;
    const live = speaker===id;
    const phase = time*(1.5+index%5*.28)+index*4;
    const peeking = Math.max(0,Math.sin(time*.55+index*1.64))**5;
    const asleep = !attention && !live && ['maodie','lubi','gugugaga'].includes(id) ? peeking : 0;
    const laughing = !attention && (id==='nailong_baby' || chat>0) ? Math.max(0,Math.sin(time*1.6+index))**4 : 0;
    let turn = Math.sin(phase*.45)*.25*peeking;
    if (chat) turn = side*chat*.8;
    if (flight && level===2) turn = clamp((plane.position.x-x)*.26,-.51,.51);
    const bounce = (live?.028:0)*Math.abs(Math.sin(time*12)) + laughing*.045*Math.sin(time*21);
    student.stand = THREE.MathUtils.damp(student.stand,team.includes(id)?1:0,11,delta);
    student.turn = THREE.MathUtils.damp(student.turn,attention?0:turn,9,delta);
    student.tilt = THREE.MathUtils.damp(student.tilt,attention?0:chat*(-side*.115)+.065*Math.sin(phase*.72)*peeking,10,delta);
    student.nod = THREE.MathUtils.damp(student.nod,attention?-.08:asleep*.65 + (live?.09*Math.sin(time*12):0) - (flight && level===2?.16:0),10,delta);
    const height = floor+[1.23,1.26,1.43][level]+student.stand*.24 + .014*Math.sin(phase)+bounce-asleep*.1;
    model.position.set(x-student.tilt*.42,height-eye*size-(id==='laoda'?.145:0),z);
    const head = model.children[1];
    model.rotation.set(head?0:student.nod*.48,angle+student.turn*(head?.28:1),student.tilt*.6,'YXZ');
    if (head) head.rotation.set(student.nod,student.turn*.72,student.tilt,'YXZ');
    point.set(x-student.tilt*.61,height,z).applyMatrix4(camera.matrixWorldInverse);
    const unit = innerHeight*camera.projectionMatrix.elements[5]/(-2*point.z);
    point.applyMatrix4(camera.projectionMatrix);
    student.screenX = Math.round((1+point.x)*innerWidth/2);
    student.screenY = Math.round((1-point.y)*innerHeight/2);
    const width = Math.max(34,Math.round(unit*Math.min(size*1.09,1.26)));
    const boxHeight = Math.max(34,Math.round(unit*size*.86));
    student.radius = boxHeight/2;
    button.style.width = `${width}px`;
    button.style.height = `${boxHeight}px`;
    button.style.transform = `translate(${student.screenX-width/2}px,${student.screenY-boxHeight/2}px)`;
  }
  function speak(id,text) {
    const actor = students.get(id);
    bubble.hidden = !actor || actor.screenX<0 || actor.screenX>innerWidth;
    if (bubble.hidden) return;
    if (bubble.textContent!==text) bubble.textContent = text;
    const below = actor.level===0;
    bubble.classList.toggle('below',below);
    const half = bubble.offsetWidth/2;
    const left = clamp(actor.screenX,half+6,innerWidth-half-6);
    const top = actor.screenY+(below?1:-1)*(actor.radius*.92+10);
    bubble.style.left = `${left}px`;
    bubble.style.top = `${top}px`;
    bubble.style.setProperty('--tip',`${actor.screenX-left}px`);
  }
  let previous = 0, view = null, frameId;
  function frame(now) {
    frameId = requestAnimationFrame(frame);
    if (document.hidden || now-previous<40 || document.querySelector('#register[open]')) return;
    const delta = Math.min(.12,(now-previous)/1000);
    previous = now;
    if (view) {
      view.draw(renderer,delta);
      return;
    }
    time += delta;
    camera.rotation.y = THREE.MathUtils.damp(camera.rotation.y,target,12,delta);
    camera.updateMatrixWorld();
    const frontPaused = front.includes(gaze);
    const rearPaused = rear.includes(gaze);
    if (!frontPaused) frontTime += delta;
    if (!rearPaused) rearTime += delta;
    if (!frontPaused && !rearPaused && time>quietUntil) beat += delta;
    const lines = chatter[episode];
    if (beat>2.55) {
      beat = 0;
      if (++line===lines.length) { line=0; episode=(episode+1)%chatter.length; beat=-3; }
    }
    const [speaker,text] = chatter[episode][line];
    const talking = beat>=0 && beat<2.35 && time>quietUntil;
    const whisper = !frontPaused && !front.some(id=>team.includes(id)) && (front.includes(speaker) || frontTime%10<4.3) ? 1 : 0;
    const arc = (rearTime+.42)%9 / 3.2;
    const reverse = Math.floor((rearTime+.42)/9)%2;
    plane.visible = !rearPaused && arc<=1;
    register.update(time);
    magic.update(time,team,plane,arc,reverse);
    for (const student of students.values()) pose(student,delta,talking?speaker:'',whisper,plane.visible);
    if (frontPaused || rearPaused) speak(time<caughtUntil && time>quietUntil?gaze:null,caught[gaze]);
    else speak(talking?speaker:null,text);
    renderer.render(scene,camera);
  }
  frame(performance.now());
  return {renderer,students,select,turn,center,show(next) {
    look('');
    cancelAnimationFrame(frameId);
    if (next === 'battle' || next === 'menu') return;
    view = next;
    resize();
    previous = performance.now()-80;
    frameId = requestAnimationFrame(frame);
  }};
}
