import { MathUtils } from 'three';
import { ISLAND } from '../config.js';
import { flightClouds } from './clouds.js';
import { playUiSound } from '../soundBank.js';

const muted = () => document.querySelector('#sound')?.getAttribute('aria-pressed') === 'true';

const { smoothstep, lerp, degToRad } = MathUtils;
const nextFrame = () => new Promise(resolve=>requestAnimationFrame(resolve));

export async function flyToIsland({renderer,scene,islands,entries,selected,ring},arrival) {
  const {group,turn,model,map} = selected;
  const view = arrival.camera.clone();
  const scale = group.scale.x;
  const initialPitch = group.rotation.x;
  const initialTurn = turn.rotation.y;
  const initialYaw = -initialTurn-model.rotation.y;
  const center = model.position.clone();
  const others = entries.filter(entry=>entry!==selected);
  const metersPerPixel = (map.id===1 ? ISLAND.radius/21 : 1)/scale;
  const initialHeight = innerHeight*metersPerPixel;
  const fromLeft = (innerWidth*.5-group.position.x)/innerHeight;
  const fromBottom = .5-group.position.y/innerHeight;
  const {target,offset} = arrival;
  const heading = Math.atan2(offset.x,offset.z)-initialYaw;
  const turnBy = Math.atan2(Math.sin(heading),Math.cos(heading));
  const endPitch = Math.asin(offset.y/offset.length());
  const atlas = document.querySelector('#atlas');
  const passage = document.querySelector('#passage');
  const title = passage.querySelector('.seal');
  const clouds = flightClouds(passage);
  const canvas = renderer.domElement;
  const duration = 2250;

  function aim(progress) {
    const pan = smoothstep(progress,0,.4);
    const zoom = smoothstep(progress,0,1);
    const yaw = initialYaw + turnBy*smoothstep(progress,0,.86);
    const pitch = lerp(initialPitch,endPitch,zoom)+.18*Math.sin(Math.PI*zoom);
    view.rotation.set(-pitch,yaw,0,'YXZ');
    view.aspect = arrival.camera.aspect;
    view.fov = arrival.camera.fov;
    view.zoom = 1/lerp(.01,1,pan);
    const frustum = 2*Math.tan(degToRad(view.fov/2));
    const distance = offset.length()*(initialHeight/(frustum*offset.length()))**(1-zoom);
    const drift = distance*frustum*(1-pan);
    view.position.set(fromLeft*drift,fromBottom*drift,distance*view.zoom)
      .applyQuaternion(view.quaternion).addScaledVector(target,smoothstep(progress,.35,1));
    view.near = Math.max(arrival.camera.near,distance*(view.zoom-1));
    view.far = Math.max(arrival.camera.far,distance*view.zoom+200);
    view.updateProjectionMatrix();
    return {pan,pitch,yaw};
  }

  function draw(progress) {
    const {pan,pitch,yaw} = aim(progress);
    const blend = smoothstep(progress,.43,.57);
    if (blend<1) {
      scene.quaternion.copy(view.quaternion);
      islands.scale.setScalar(metersPerPixel);
      islands.position.copy(group.position).multiplyScalar(-metersPerPixel);
      group.rotation.x = pitch;
      turn.rotation.y = -yaw-model.rotation.y;
      model.position.copy(center).multiplyScalar(1-pan);
      ring.material.opacity = 1-smoothstep(progress,.14,.39);
      const retreat = 1-smoothstep(progress,0,.36);
      for (const item of others) {
        item.group.scale.setScalar(item.size*item.scale*retreat);
        item.group.visible = retreat>0;
      }
      renderer.render(scene,view);
    }
    if (blend>0) arrival.render(view);
    atlas.style.opacity = 1-smoothstep(progress,0,.13);
    const edge = blend*124-12;
    canvas.style.maskImage = blend>0 && blend<1
      ? `linear-gradient(to top right,transparent ${edge-12}%,#000 ${edge+12}%)` : '';
    canvas.style.opacity = blend===1 ? 0 : 1;
    title.style.opacity = smoothstep(progress,.17,.31)-smoothstep(progress,.72,.89);
    clouds.draw(progress);
  }

  try {
    aim(.47);
    arrival.render(view);
    draw(0);
    let clouded = false;
    let previous = await nextFrame();
    let elapsed = 0;
    while (elapsed<duration) {
      const now = await nextFrame();
      elapsed += Math.min(now-previous,120);
      previous = now;
      const progress = elapsed / duration;
      if (!clouded && progress >= 0.36) {
        clouded = true;
        playUiSound('cloud', muted());
      }
      if (elapsed<duration) draw(progress);
    }
    playUiSound('touchdown', muted());
  } finally {
    clouds.remove();
    atlas.style.opacity = canvas.style.opacity = canvas.style.maskImage = title.style.opacity = '';
    scene.quaternion.identity();
    islands.scale.setScalar(1);
    islands.position.set(0,0,0);
    group.rotation.x = initialPitch;
    turn.rotation.y = initialTurn;
    model.position.copy(center);
    ring.material.opacity = 1;
    for (const item of others) {
      item.group.visible = true;
      item.group.scale.setScalar(item.size*item.scale);
    }
  }
}
