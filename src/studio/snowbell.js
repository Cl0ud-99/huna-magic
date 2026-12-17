import * as THREE from 'three';

export const race = { length:8, halfWidth:1.6, radius:3, duration:.84 };

export function buildRace() {
  const track = new THREE.Group();
  track.name = 'ult-model-snowbell';
  const pony = new THREE.Group();
  pony.name = 'snowPony';
  track.add(pony);
  const snow = '#fff8ed', ice = '#64ebf5', gold = '#ffbc34', ink = '#272044', red = '#ff4861';
  const sphere = new THREE.SphereGeometry(1,14,10);
  const materials = new Map();
  function place(parent, geometry, color, position) {
    if (!materials.has(color)) materials.set(color,new THREE.MeshStandardMaterial({color,roughness:.52}));
    const mesh = new THREE.Mesh(geometry,materials.get(color));
    mesh.position.fromArray(position);
    parent.add(mesh);
    return mesh;
  }
  function oval(parent, color, position, size) {
    const mesh = place(parent,sphere,color,position);
    mesh.scale.fromArray(size);
    return mesh;
  }
  oval(pony,snow,[0,0,0],[.52,.49,.92]);
  oval(pony,ice,[0,.17,-.12],[.54,.39,.49]);
  oval(pony,red,[0,.31,-.12],[.53,.28,.45]);
  oval(pony,snow,[0,.43,.59],[.385,.79,.4]).rotation.x=.4;
  oval(pony,red,[0,.38,.58],[.43,.19,.47]).rotation.x=.38;
  oval(pony,gold,[0,.27,1],[.14,.14,.14]);
  oval(pony,snow,[0,1,.97],[.52,.51,.64]);
  oval(pony,'#ffc6ac',[0,.81,1.45],[.384,.28,.32]);
  const legs = [];
  for (const side of [-1,1]) {
    oval(pony,ink,[side*.335,1.07,1.408],[.08,.117,.091]);
    oval(pony,snow,[side*.353,1.114,1.49],[.027,.035,.02]);
    oval(pony,ink,[side*.155,.872,1.728],[.036,.044,.022]);
    oval(pony,snow,[side*.304,1.47,.85],[.113,.32,.127]).rotation.z=-side*.27;
    oval(pony,'#ff958d',[side*.32,1.51,.927],[.066,.197,.07]).rotation.z=-side*.27;
    for (const front of [-1,1]) {
      const leg = new THREE.Group();
      leg.position.set(side*.31,-.19,front*.51);
      pony.add(leg);
      oval(leg,snow,[0,-.264,0],[.165,.385,.171]);
      oval(leg,ink,[0,-.58,.041],[.18,.15,.202]);
      oval(leg,gold,[0,-.459,.002],[.175,.06,.179]);
      legs.push({leg,phase:side*.49+(front>0?0:Math.PI)});
    }
  }
  for (let index=0; index<6; index++) {
    const tone = index%2 ? '#008fac' : ice;
    oval(pony,tone,[0,1.45-index*.14,1.27-index*.255],[.21,.22,.34]).rotation.x=.58;
    oval(pony,tone,[Math.sin(index)*.08,.13+Math.sin(index*.8)*.18,-.82-index*.194],
      [.19-index*.017,.19-index*.018,.278]).rotation.x=.46;
  }
  const rails = new THREE.MeshBasicMaterial({color:ice,transparent:true,opacity:.8,depthWrite:false});
  const tape = new THREE.Group();
  tape.position.z=race.length;
  track.add(tape);
  for (const side of [-1,1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(.058,.035,race.length),rails);
    rail.position.set(side*race.halfWidth,.07,race.length/2);
    track.add(rail);
    place(tape,new THREE.CylinderGeometry(.045,.06,1.32,8),gold,[side*race.halfWidth,.66,0]);
    oval(tape,gold,[side*race.halfWidth,1.34,0],[.104,.104,.104]);
  }
  for (let column=0; column<12; column++) {
    const width = 2*race.halfWidth/12;
    for (let row=0; row<2; row++) {
      place(tape,new THREE.BoxGeometry(width,.22,.035),(column+row)%2 ? red : snow,
        [(column-5.5)*width,.84+row*.22,0]);
    }
  }
  const flakes = [];
  const shard = new THREE.OctahedronGeometry(.14);
  for (let index=0; index<18; index++) {
    const flake = place(track,shard,[snow,ice,gold][index%3],[0,0,0]);
    flake.visible = false;
    flakes.push(flake);
  }
  function advance(elapsed) {
    const progress = Math.min(1,elapsed/race.duration);
    const beat = progress*Math.PI*4;
    const after = THREE.MathUtils.clamp((elapsed-race.duration)/.44,0,1);
    const stride = Math.sin(beat);
    pony.position.set(0,.95+.26*stride**2+after*1.6,progress*race.length);
    pony.rotation.x = -.14*stride-.55*after;
    pony.scale.setScalar(Math.min(1,.18+progress*9,Math.max(0,1-after*1.4)));
    for (const {leg,phase} of legs) leg.rotation.x = Math.cos(beat+phase)*.96;
    tape.visible = progress<1;
    rails.opacity = .8*(1-after);
    for (const [index,flake] of flakes.entries()) {
      const angle = index*2*Math.PI/flakes.length;
      const spread = race.radius*after;
      flake.visible = after>0;
      flake.position.set(spread*Math.cos(angle),.5+Math.sin(after*Math.PI)*(1+index%4*.47),
        race.length+spread*Math.sin(angle));
      flake.rotation.set(beat+index,after*6,angle);
      flake.scale.setScalar(1.6*(1-after));
    }
  }
  advance(0);
  return {track,advance};
}
