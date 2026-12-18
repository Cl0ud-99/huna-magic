export const bossTechniques = {
  maodie_maid: [
    {name:'三道爪风', cue:'clawFanCue', impact:'clawFanHit', pattern:'fan', color:'#30d2cc', width:1.5, reach:15, force:5},
    {name:'旋风扫尾', cue:'tailSpinCue', impact:'tailSpinHit', pattern:'ring', color:'#c991ff', inner:2.9, radius:6.3, force:-5},
  ],
  taffy_cat: [
    {name:'年糕连弹', cue:'mochiBounceCue', impact:'mochiBounceHit', pattern:'trail', color:'#fc8baa', radius:1.8, gap:2.9, force:4},
    {name:'双槌夹击', cue:'twinMalletCue', impact:'twinMalletHit', pattern:'rails', color:'#ffc452', width:2.1, reach:17, force:7},
  ],
  anon: [
    {name:'交叉缝线', cue:'crossStitchCue', impact:'crossStitchHit', pattern:'cross', color:'#ff62a2', width:1.45, reach:13, force:-4},
    {name:'回针三连', cue:'backstitchCue', impact:'backstitchHit', pattern:'trail', color:'#9875ff', radius:1.6, gap:2.6, force:5, sideways:true},
  ],
  xuewang: [
    {name:'冰锥齐射', cue:'icicleVolleyCue', impact:'icicleVolleyHit', pattern:'fan', color:'#49cfff', width:1.9, reach:17, force:5, water:true},
    {name:'碎冰环', cue:'frostRingCue', impact:'frostRingHit', pattern:'ring', color:'#52edec', inner:2.5, radius:6.8, force:7},
  ],
  dario_xmas: [
    {name:'双列审判', cue:'twinVerdictCue', impact:'twinVerdictHit', pattern:'rails', color:'#ec4964', width:2.4, reach:19, force:-5},
    {name:'落星封印', cue:'starSealCue', impact:'starSealHit', pattern:'cross', color:'#bd79ff', width:1.8, reach:16, force:6},
  ],
  armor: [
    {name:'金甲震地', cue:'armorQuakeCue', impact:'armorQuakeHit', pattern:'trail', color:'#ffa63c', radius:2.25, gap:3.4, force:8},
    {name:'天穹裂隙', cue:'skyRiftCue', impact:'skyRiftHit', pattern:'fan', color:'#c275ff', width:1.7, reach:19, force:7, rays:5},
  ],
};

export function techniqueWindup(skill,enraged=false) {
  return (enraged ? .81 : .97) + (skill.pattern==='ring' ? .15 : 0);
}

export function techniqueZones(skill, origin, target) {
  const yaw = Math.atan2(target.x-origin.x,target.z-origin.z);
  const east = Math.sin(yaw), south = Math.cos(yaw);
  const zone = (point,offset,angle=yaw,delay=0) => ({
    x:point.x+offset*Math.sin(angle), z:point.z+offset*Math.cos(angle), angle, delay,
    width:skill.width, length:skill.reach, radius:skill.radius, inner:skill.inner ?? 0,
  });
  switch (skill.pattern) {
    case 'fan': {
      const rays = skill.rays ?? 3;
      return Array.from({length:rays},(_,index) => zone(origin,skill.reach/2,yaw+(index-(rays-1)/2)*.44));
    }
    case 'ring':
      return [zone(target,-(skill.radius+skill.inner)/2)];
    case 'trail':
      return [-1,0,1].map(step=>zone(target,step*skill.gap,yaw+(skill.sideways?Math.PI/2:0),(step+1)*.22));
    case 'cross':
      return [-1,1].map(side=>zone(target,0,yaw+side*Math.PI/4));
    case 'rails':
      return [0,1].map(side=>zone({x:origin.x+south*side*3.7,z:origin.z-east*side*3.7},skill.reach/2));
  }
}

export function insideTechnique(zone, point) {
  const east = point.x-zone.x, south = point.z-zone.z;
  if (zone.radius) {
    const distance = Math.hypot(east,south);
    return distance >= zone.inner && distance <= zone.radius;
  }
  const sine = Math.sin(zone.angle), cosine = Math.cos(zone.angle);
  return Math.abs(east*cosine-south*sine) <= zone.width/2 &&
    Math.abs(east*sine+south*cosine) <= zone.length/2;
}
