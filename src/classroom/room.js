import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { seats } from './seats.js';
import { dial, gradient, texture, windows, mural, wood } from './paint.js';
import { daylight, lightRoom } from './light.js';

const walnut = '#70423b', oak = '#935e4a', honey = '#bf8763', brass = '#f2b85b', dark = '#482736';
const parchment = '#ffebbc', wine = '#a03842', periwinkle = '#959bdc';
const covers = [wine, '#699ad2', '#36527d', '#bd6737', '#77518e', '#97b69a'];

function deskBell(scene) {
  const metal = texture(256,256,pen=>{
    pen.fillStyle=gradient(pen.createLinearGradient(0,0,0,256),'#fff6ba','#e7a246','#9e4b23','#692e1d','#ffb948','#fff3a1','#8a4826');
    pen.fillRect(0,0,256,256);
    pen.globalCompositeOperation='screen';
    for (const [left,top,width,height,alpha] of [[85,85,36,105,1],[61,119,7,87,.8],[205,91,24,118,.56],[164,77,67,41,.48]]) {
      pen.save(); pen.translate(left,top); pen.scale(width,height); pen.globalAlpha=alpha;
      pen.fillStyle=gradient(pen.createRadialGradient(0,0,0,0,0,1),'#fffbbd','#ffc855a3','#ffc34800');
      pen.fillRect(-1,-1,2,2); pen.restore();
    }
  });
  const profile = [[0,0],[.16,0],[.168,.006],[.17,.013],[.169,.018],[.162,.023],[.144,.026],
    [.148,.033],[.145,.04],[.132,.048],[.126,.06],[.122,.063],[.124,.068],[.12,.073],
    [.109,.118],[.102,.135],[.091,.151],[.078,.163],[.058,.172],[.042,.175],
    [.045,.18],[.046,.186],[.04,.191],[.026,.193],[.019,.205],[.014,.236],
    [.015,.25],[.028,.256],[.029,.263],[.023,.27],[0,.27]];
  const shape=new THREE.LatheGeometry(profile.map(pair=>new THREE.Vector2(...pair)),64);
  const crown=new THREE.SphereGeometry(.041,32,20).translate(0,.297,0);
  const bell=new THREE.Mesh(mergeGeometries([shape,crown]),new THREE.MeshMatcapMaterial({matcap:metal}));
  bell.position.set(1.22,1.078,-1.8); scene.add(bell);
}

export function buildRoom(scene) {
  const batches = [[], []];
  const cube = new THREE.BoxGeometry().toNonIndexed();
  const sphere = new THREE.SphereGeometry(1,28,18).toNonIndexed();
  const cylinder = new THREE.CylinderGeometry(1,1,1,32).toNonIndexed();
  const put = (shape, color, xyz, size, rotation = [0,0,0], lit = true) => {
    const geometry = shape.clone();
    geometry.deleteAttribute('uv');
    geometry.scale(...size).applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rotation))).translate(...xyz);
    const tint = new THREE.Color(color);
    const rgb = new Float32Array(geometry.attributes.position.count*3);
    for (let index=0; index<rgb.length; index+=3) tint.toArray(rgb,index);
    geometry.setAttribute('color',new THREE.BufferAttribute(rgb,3));
    batches[lit ? 0 : 1].push(geometry);
  };
  const box = (color, xyz, size, rotation) => put(cube,color,xyz,size,rotation);
  const round = (color, xyz, size, radius=.035) => put(new RoundedBoxGeometry(...size,2,radius),color,xyz,[1,1,1]);
  const gold = (xyz, size) => put(cylinder,brass,xyz,size);
  const plane = (map, xyz, size, angle=0) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(...size), new THREE.MeshBasicMaterial({ map, alphaTest:.45 }));
    mesh.position.set(...xyz); mesh.rotation.y=angle; scene.add(mesh);
  };
  const panes = windows();
  box('#ca9d76',[0,3.4,-10.15],[14.6,7.2,.25]);
  plane(mural(),[0,4.65,-9.88],[9.1,3.46]);
  box(walnut,[0,6.85,-5],[14.6,.3,11]);
  for (const side of [-1,1]) {
    box('#e1b17f',[7.2*side,3.4,-5],[.3,7,11]);
    for (const depth of [-2,-5,-8]) {
      plane(panes,[7*side,3.75,depth],[2.65,4.7],-side*Math.PI/2);
      box(oak,[6.95*side,1.38,depth],[.4,.19,2.9]);
      box(walnut,[6.93*side,3.4,depth-1.47],[.3,7,.25]);
    }
    plane(panes,[5.74*side,4.4,-9.91],[2.15,3.73]);
    for (const offset of [4.56,6.94]) box(walnut,[offset*side,3.35,-9.6],[.18,6.7,.68]);
  }
  for (const depth of [-2.6,-5.5,-8.5]) {
    box(dark,[0,6.56,depth],[14.2,.35,.32]);
    for (const side of [-1,1]) {
      box(walnut,[side*5.9,5.9,depth],[2.72,.3,.32],[0,0,-side*.62]);
      if (depth!==-8.5) continue;
      const axis = side * 3.45;
      const base = 4.96;
      box(dark,[axis,(6.6+base)/2,depth],[.03,6.6-base,.03]);
      put(cylinder,'#fff4b9',[axis,base,depth],[.164,.42,.164],undefined,false);
      for (const sign of [-1,1]) {
        gold([axis,base+sign*.215,depth],[.216,.07,.216]);
        put(new THREE.ConeGeometry(.2,.18,24).toNonIndexed(),walnut,[axis,base+sign*.318,depth],[1,1,1],[sign===1?0:Math.PI,0,0]);
      }
      for (const offset of [-.15,.15]) box(oak,[axis+offset,base,depth+.07],[.025,.44,.025]);
      put(sphere,brass,[axis,base-.418,depth],[.047,.066,.047]);
    }
  }
  box(walnut,[0,6.39,-9.7],[14.3,.32,.6]);
  box(brass,[0,6.2,-9.53],[14.3,.052,.5]);
  plane(dial(),[0,5.25,-9.6],[1.05,1.05]);
  const shadow = texture(128,128,pen=>{
    const gradient = pen.createRadialGradient(64,64,0,64,64,64);
    gradient.addColorStop(0,'#300f1bc0'); gradient.addColorStop(.56,'#390c184f'); gradient.addColorStop(1,'#3b142000');
    pen.fillStyle = gradient; pen.fillRect(0,0,128,128);
  });
  const spots = [], panels = [], tops = [];
  function shade(x,y,z,width,depth) {
    spots.push(new THREE.PlaneGeometry(width,depth).rotateX(-Math.PI/2).translate(x,y,z));
  }
  for (let level=0; level<3; level++) {
    const {floor,z} = seats.find(seat=>seat.level===level);
    const depth = level===0 ? 6.1 : 2.15;
    const center = level===0 ? -2.58 : z-.18;
    box(walnut,[0,floor-1.15,center],[14.1,2.25,depth]);
    box('#845140',[0,floor-.025,center],[14.1,.05,depth]);
  }
  const wad = new THREE.IcosahedronGeometry(1,0);
  const books = {maodie:1,anon_school:2,zhuzhuxia:1,gugugaga:1,postcoon:2,digger:1};
  for (const [index, {x,floor,z,level,column,id}] of seats.entries()) {
    const top = floor+.84, front = z+.53+.046*Math.sin(index*3.9);
    const width = [1.215,1.165,1.285][level];
    const chair = x+(id ? .06 : .17)*Math.sin(index*2.7);
    round(walnut,[chair,floor+.59,z-.31],[.86,.72,.12],.06);
    round('#8885b6',[chair,floor+.66,z-.232],[.72,.51,.076]);
    round(walnut,[chair,floor+.4,z],[.9,.15,.72]);
    box(walnut,[x,top-.47,front+.25],[width+.036,.83,.08]);
    panels.push(new THREE.PlaneGeometry(width+.035,.83).translate(x,top-.47,front+.293));
    box(walnut,[x,top-.133,front+.29],[width+.034,.07,.034]);
    round(honey,[x,top-.042,front],[width,.105,.76]);
    tops.push(new THREE.PlaneGeometry(width-.047,.71).rotateX(-Math.PI/2).translate(x,top+.011,front));
    if (id) shade(x,top+.013,front-.24,1.45,.62);
    const spare = !id && level===0;
    const side = index%2 ? 1 : -1;
    const stack = spare ? 3 : books[id] ?? (!id && column===2 ? 2 : 0);
    const book = x+(spare ? .17 : side*.29);
    if (stack) shade(book,top+.014,front+.036,.75,.56);
    for (let layer=0;layer<stack;layer++) {
      const cover = covers[(index+2*layer)%covers.length];
      const angle = .43*Math.sin(index*2.1+layer*2.5);
      const axis = book+layer*.036*side, base = top+.012+layer*.086, depth = front+.03-layer*.04;
      for (const offset of [.008,.078]) box(cover,[axis,base+offset,depth],[.403,.016,.31],[0,angle,0]);
      box(parchment,[axis,base+.043,depth],[.38,.054,.293],[0,angle,0]);
      box(brass,[axis,base+.088,depth],[.093,.007,.093],[0,angle+.785,0]);
    }
    if (spare || id==='taffy' || id==='doubao' || id==='chili') {
      const center = x+(spare ? -.23 : side*.25);
      const angle = side*.38;
      shade(center,top+.014,front+.127,.63,.47);
      box('#fff2cd',[center,top+.021,front+.127],[.35,.009,.33],[0,angle,0]);
      for (const line of [-.06,0,.06]) box('#887aa5',[center+line*Math.sin(angle),top+.027,front+.127+line*Math.cos(angle)],[.215,.003,.011],[0,angle,0]);
      box('#ffa443',[center+.062,top+.042,front+.206],[.34,.029,.029],[0,-angle*1.6,0]);
    }
    if (spare || id==='xuewang_ball' || id==='laoda' || (!id && column===7)) {
      const center = x+(spare ? -.43 : side*.32);
      shade(center,top+.014,front,.34,.31);
      put(wad,'#fff4d9',[center,top+.081,front],[.078,.073,.088],[.27,index,.38]);
      put(wad,'#f2dbb5',[center+.11,top+.058,front+.073],[.057,.052,.063],[.08,1,.19]);
    }
    if (id==='gugugaga') {
      const bottle=x-side*.39;
      put(sphere, '#228690',[bottle,top+.101,front],[.098,.106,.098]);
      gold([bottle,top+.2,front],[.058,.065,.058]);
    }
  }
  round(walnut,[0,.94,-1.69],[6,.22,1.41]);
  box(oak,[0,1.048,-1.69],[6,.026,1.35]);
  tops.push(new THREE.PlaneGeometry(6,1.35).rotateX(-Math.PI/2).translate(0,1.062,-1.69));
  const grain=wood();
  for (const [parts,color] of [[panels,'#edd7d0'],[tops,'#fffcdf']]) {
    const surface=daylight(new THREE.MeshLambertMaterial({map:grain,color}));
    scene.add(new THREE.Mesh(mergeGeometries(parts),surface));
  }
  round(periwinkle,[0,1.071,-1.6],[2.04,.025,1.1]);
  for (const side of [-1,1]) box(brass,[side*.99,1.086,-1.6],[.007,.004,1.04]);
  box(brass,[0,1.086,-2.119],[1.99,.004,.009]);
  for (const side of [-1,1]) {
    const pageX = -1.294+side*.19;
    box(walnut,[pageX,1.084,-1.91],[.4,.049,.54]);
    box(parchment,[pageX,1.129,-1.91],[.378,.056,.51],[0,0,-side*.077]);
    for (const height of [1.117,1.132,1.143]) box('#d3a06f',[pageX,height,-1.653],[.377,.002,.006],[0,0,-side*.077]);
  }
  put(sphere,'#193653',[-1.57,1.159,-2.228],[.104,.101,.104]);
  gold([-1.57,1.081,-2.228],[.092,.023,.092]);
  gold([-1.57,1.226,-2.228],[.082,.014,.082]);
  put(cylinder,periwinkle,[-1.57,1.244,-2.228],[.063,.031,.063]);
  gold([-1.57,1.265,-2.228],[.076,.022,.076]);
  put(cylinder,dark,[-1.57,1.277,-2.228],[.059,.004,.059]);
  put(sphere,'#99e2e2',[-1.57,1.19,-2.135],[.011,.025,.008],[0,0,-.42]);
  put(cylinder,walnut,[1.22,1.075,-1.8],[.172,.022,.172]);
  deskBell(scene);
  shade(1.25,1.066,-1.8,.65,.51);
  shade(-1.29,1.066,-1.91,1.4,.96);
  scene.add(new THREE.Mesh(mergeGeometries(spots),new THREE.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false})));
  scene.add(new THREE.Mesh(mergeGeometries(batches[0]),daylight(new THREE.MeshLambertMaterial({vertexColors:true}))));
  scene.add(new THREE.Mesh(mergeGeometries(batches[1]),new THREE.MeshBasicMaterial({vertexColors:true})));
  lightRoom(scene);
}
