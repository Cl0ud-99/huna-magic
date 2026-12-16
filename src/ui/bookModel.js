import { WebGLRenderer, Scene, Group, HemisphereLight, DirectionalLight, OrthographicCamera, Box3, Vector3 } from 'three';
import { buildWizard, animateWizardRig } from '../studio/entities/wizardModel.js';
import { performVoice } from '../studio/voices.js';
import { monsterModel } from '../entities/monsterModels.js';
import { boarModel, slimeModel, shieldModel, goblinModel } from '../entities/enemyModels.js';
import { campaignModel } from '../entities/campaignModels.js';
import { buildModel } from '../entities/routeEnemies.js';

function miniature(entry) {
  const {floor,slot,kind,look} = entry;
  if (look) {
    const model = buildWizard({look,accessories:true,ground:false});
    model.crystalHalo.visible = model.pointer.visible = false;
    return model;
  }
  if (floor>3 && (slot===12 || floor===4 && slot===8)) return buildModel(floor,kind);
  if (kind==='alchemist' || kind==='warden' || slot===10 && [2,3].includes(floor)) return campaignModel(kind,floor);
  if (floor<=3) {
    if (slot===2) return shieldModel(floor);
    if (slot===6) return boarModel(floor);
    if (slot===7) return slimeModel(floor);
    if ([0,4,8,12].includes(slot)) return goblinModel(floor,kind);
  }
  return monsterModel(entry);
}

export function createBookModel() {
  const renderer = new WebGLRenderer({alpha:true,antialias:true});
  const scene = new Scene();
  const frame = new Group();
  const lamp = new DirectionalLight(0xfff6e4,2.1);
  lamp.position.set(3,5,4);
  scene.add(frame,lamp,new HemisphereLight(0xfffaff,0xffd7e5,2));
  const camera = new OrthographicCamera(-1,1,1,-1,.1,50);
  camera.position.set(0,.42,6);
  camera.lookAt(0,0,0);
  const canvas = renderer.domElement;
  canvas.className = 'sugar-figure';
  canvas.setAttribute('aria-label','拖动旋转，轻点做动作');
  let actor, animation, last, drag, clip, track, time, bounce, angle;
  let reaction = 0;
  const resize = new ResizeObserver(()=>{
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    const density = Math.min(devicePixelRatio,2,760/Math.max(width,height));
    renderer.setSize(Math.round(width*density),Math.round(height*density),false);
    camera.right = Math.max(1,width/height);
    camera.left = -camera.right;
    camera.top = Math.max(1,height/width);
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
    renderer.render(scene,camera);
  });
  resize.observe(canvas);
  function react() {
    bounce = .54;
    actor.setExpression?.(['laugh','smirk','shock','angry','neutral'][reaction++%5]);
  }
  canvas.onpointerdown = event=>{
    canvas.setPointerCapture(event.pointerId);
    drag = {start:event.clientX,angle};
  };
  canvas.onpointermove = event=>{ if (drag) angle = drag.angle+(event.clientX-drag.start)*.018; };
  canvas.onpointerup = event=>{
    if (drag && Math.abs(drag.start-event.clientX)<5) react();
    drag = null;
  };
  canvas.onpointercancel = ()=>{ drag = null; };
  function tick(now) {
    animation = requestAnimationFrame(tick);
    if (now-last<30) return;
    const delta = Math.min(.06,(now-last)/1000);
    last = now;
    time += delta;
    bounce = Math.max(0,bounce-delta);
    const hop = Math.sin(bounce/.54*Math.PI);
    if (actor.face) {
      if (clip && !track.paused) performVoice(actor.face,clip,track.currentTime,'pick');
      else actor.face.voice(null);
      animateWizardRig(actor,delta,{action:'idle'});
    } else if (actor.arm) actor.arm.rotation.x = Math.sin(time*4)*.22-hop;
    frame.rotation.y = angle+.13*Math.sin(time*1.15);
    frame.rotation.z = .1*hop;
    frame.position.y = .1*hop+.015*Math.sin(time*3.6);
    renderer.render(scene,camera);
  }
  function clear() {
    cancelAnimationFrame(animation);
    frame.clear();
    canvas.remove();
    track = clip = actor = drag = null;
  }
  function show(target,entry) {
    clear();
    actor = miniature(entry);
    const root = actor.root;
    const bounds = new Box3();
    root.updateMatrixWorld(true);
    root.traverseVisible(part=>{
      if (!part.isMesh) return;
      if (!part.geometry.boundingBox) part.geometry.computeBoundingBox();
      bounds.union(part.geometry.boundingBox.clone().applyMatrix4(part.matrixWorld));
    });
    const size = bounds.getSize(new Vector3());
    root.position.sub(bounds.getCenter(new Vector3()));
    frame.scale.setScalar(1.72/Math.max(size.x,size.y,size.z*.8,.01));
    frame.add(root);
    frame.position.set(0,0,0);
    angle = -.21;
    frame.rotation.set(0,angle,0);
    target.replaceChildren(canvas);
    last = performance.now();
    bounce = time = 0;
    renderer.render(scene,camera);
    animation = requestAnimationFrame(tick);
  }
  return {show,clear,react,speak(id,audio){clip=id;track=audio;},dispose(){
    clear();
    resize.disconnect();
    renderer.dispose();
    renderer.forceContextLoss();
  }};
}
