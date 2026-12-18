import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { seats } from './seats.js';
import { dial, gradient, texture, windowBackdrop, windowOverlay, mural, starSprite, haloDial, crescentSprite, saturnSprite, wood } from './paint.js';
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
  const group=new THREE.Group();
  group.position.set(1.22,1.078,-1.8);
  group.add(bell);
  scene.add(group);
  return group;
}

const TAU = Math.PI * 2;

export function clockHandAngles(date = new Date()) {
  const frac = date.getMilliseconds() / 1000;
  const ease = frac < 0.16
    ? Math.sin((frac / 0.16) * Math.PI * 0.5) * 1.07
    : 1 + 0.07 * Math.exp(-(frac - 0.16) * 16) * Math.cos((frac - 0.16) * 26);
  const tickSec = date.getSeconds() + Math.min(1.08, Math.max(0, ease));
  const second = -(tickSec / 60) * TAU;
  const minute = -((date.getMinutes() + (date.getSeconds() + frac) / 60) / 60) * TAU;
  const hour = -(((date.getHours() % 12) + date.getMinutes() / 60) / 12) * TAU;
  return { hour, minute, second };
}

function animatedWindow(backdropMap, overlayMap) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uBackdrop: { value: backdropMap },
      uOverlay: { value: overlayMap },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform sampler2D uBackdrop;
      uniform sampler2D uOverlay;
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
        for (int i = 0; i < 4; i++) {
          v += a * vnoise(p);
          p = rot * p * 2.02 + vec2(17.1, 31.7);
          a *= 0.5;
        }
        return v;
      }

      float cloudSample(vec2 p, float t, float cover, float softness) {
        vec2 q = vec2(
          fbm(p * 0.55 + vec2(0.0, t * 0.025)),
          fbm(p * 0.55 + vec2(4.7, -t * 0.02))
        );
        float n = fbm(p + q * 0.52);
        return smoothstep(cover, cover + softness, n);
      }

      void main() {
        vec4 mask = texture2D(uBackdrop, vUv);
        if (mask.a < 0.45) discard;

        vec3 ray = normalize(vWorldPos - cameraPosition);
        float el = ray.y;

        float skyV = clamp((el - 0.04) / 0.40, 0.02, 0.97);
        vec3 skyCol = texture2D(uBackdrop, vec2(0.5, skyV)).rgb;

        vec3 sunDir = normalize(vec3(-0.74, 0.46, -0.49));
        float sunAmt = max(dot(ray, sunDir), 0.0);
        skyCol += vec3(1.0, 0.905, 0.61) * pow(sunAmt, 6.0) * 0.16;

        vec2 sun2D = normalize(vec2(-0.82, -0.57));

        // 远景高空云层
        float denomFar = max(el + 0.045, 0.045);
        vec2 pFar = ray.xz * (7.8 / denomFar) + vec2(-uTime * 0.18, uTime * 0.035);
        float dFar = cloudSample(pFar * 0.52, uTime, 0.47, 0.34);
        float dFarSun = cloudSample(pFar * 0.52 + sun2D * 0.35, uTime, 0.47, 0.34);
        float farLit = clamp(0.62 + (dFar - dFarSun) * 1.4, 0.0, 1.0);
        vec3 farCol = mix(vec3(0.40, 0.60, 0.81), vec3(0.95, 0.97, 0.98), farLit);
        float hazeFar = 1.0 - smoothstep(0.06, 0.28, el);
        farCol = mix(farCol, skyCol, hazeFar * 0.55);
        float farAlpha = dFar * 0.68 * smoothstep(0.03, 0.13, el);

        // 近景 3D 体积感积云层
        float denomNear = max(el + 0.065, 0.065);
        vec2 pNear = ray.xz * (4.2 / denomNear) + vec2(-uTime * 0.42, uTime * 0.075);
        float dNear = cloudSample(pNear * 0.55, uTime, 0.45, 0.32);
        float dS1 = cloudSample(pNear * 0.55 + sun2D * 0.28, uTime, 0.45, 0.32);
        float dS2 = cloudSample(pNear * 0.55 + sun2D * 0.72, uTime, 0.45, 0.32);
        float lit = clamp(0.64 + (dNear - dS1) * 1.55 + (dNear - dS2) * 0.65 - dNear * 0.18, 0.0, 1.0);
        vec3 shadowCol = mix(vec3(0.23, 0.42, 0.67), vec3(0.40, 0.60, 0.81), smoothstep(0.0, 0.48, lit));
        vec3 nearCol = mix(shadowCol, vec3(1.00, 0.99, 0.87), smoothstep(0.28, 0.92, lit));
        nearCol += vec3(1.00, 0.84, 0.44) * pow(sunAmt, 3.0) * (1.0 - dNear * 0.65) * 0.42;
        float hazeNear = 1.0 - smoothstep(0.07, 0.24, el);
        nearCol = mix(nearCol, skyCol, hazeNear * 0.52);
        float nearAlpha = dNear * 0.92 * smoothstep(0.04, 0.14, el);

        vec3 col = mix(skyCol, farCol, farAlpha);
        col = mix(col, nearCol, nearAlpha);

        vec4 ov = texture2D(uOverlay, vUv);
        col = mix(col, ov.rgb, ov.a);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
}

function buildMuralRig(scene) {
  const mx = px => (px / 1536) * 9.1;
  const my = py => 4.65 + (0.5 - (168 + py) / 576) * 3.46;
  const starMap = starSprite();
  const haloMap = haloDial();
  const group = new THREE.Group();
  scene.add(group);

  const halo = new THREE.Mesh(
    new THREE.PlaneGeometry(2.15, 2.15),
    new THREE.MeshBasicMaterial({ map: haloMap, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.88 })
  );
  halo.position.set(0, my(0), -9.86);
  group.add(halo);

  const innerHalo = new THREE.Mesh(
    new THREE.PlaneGeometry(1.42, 1.42),
    new THREE.MeshBasicMaterial({ map: haloMap, color: '#a8f0e8', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.42 })
  );
  innerHalo.position.set(0, my(0), -9.858);
  group.add(innerHalo);

  const starGeo = new THREE.PlaneGeometry(1, 1);
  const makeStarMat = (color = '#ffffff', opacity = 0.9) => new THREE.MeshBasicMaterial({
    map: starMap, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending,
  });

  const orbitSpecs = [
    [740, 102, 0.12, 0.16, '#b7f5ef'],
    [740, 102, 0.12, -0.14, '#fff7cc'],
    [775, 107, -0.13, 0.19, '#ffe29c'],
    [775, 107, -0.13, -0.15, '#ffd485'],
    [365, 123, -0.13, 0.24, '#a6f4ea'],
    [365, 123, -0.13, -0.21, '#fff5bf'],
  ];
  const orbiters = [];
  for (let i = 0; i < 10; i++) {
    const [wide, high, tilt, speed, color] = orbitSpecs[i % orbitSpecs.length];
    const mesh = new THREE.Mesh(starGeo, makeStarMat(color, 0.95));
    const trail = new THREE.Mesh(starGeo, makeStarMat(color, 0.55));
    group.add(trail, mesh);
    orbiters.push({
      wide, high, tilt,
      theta0: (i / 10) * TAU + (i % 3) * 0.7,
      speed: speed * (0.85 + (i % 4) * 0.12),
      size: 0.15 + (i % 3) * 0.045,
      phase: i * 1.37,
      mesh, trail,
    });
  }

  const twinklers = [];
  const majorCoords = [[186,35,18],[261,-14,7],[339,8,12],[426,-47,20],[478,-38,8],[536,108,14],[244,178,10]];
  for (const side of [-1, 1]) {
    for (const [idx, [left, top, size]] of majorCoords.entries()) {
      const phase = idx * 1.15 + (side > 0 ? 0.5 : 0);
      const mesh = new THREE.Mesh(starGeo, makeStarMat('#fff6c8', 0.9));
      mesh.position.set(mx(side * left), my(top), -9.848);
      group.add(mesh);
      twinklers.push({ mesh, baseScale: size * 0.022, speed: 1.5 + (idx % 4) * 0.45, phase, spin: 0.25 * side });
    }
  }
  for (let idx = 0; idx < 18; idx++) {
    const px = ((idx * 389 + 73) % 1400) - 700;
    const py = ((idx * 169 + 41) % 340) - 105;
    if (Math.hypot(px, py) < 165) continue;
    const mesh = new THREE.Mesh(starGeo, makeStarMat(idx % 3 ? '#fff7cf' : '#c7fff2', 0.85));
    mesh.position.set(mx(px), my(py), -9.849);
    group.add(mesh);
    twinklers.push({ mesh, baseScale: 0.16 + (idx % 3) * 0.06, speed: 1.3 + (idx % 5) * 0.38, phase: idx * 0.92, spin: (idx % 2 ? 1 : -1) * 0.18 });
  }

  const moonBaseY = my(58);
  const moon = new THREE.Mesh(
    new THREE.PlaneGeometry(0.54, 0.54),
    new THREE.MeshBasicMaterial({ map: crescentSprite(), transparent: true, depthWrite: false })
  );
  moon.position.set(mx(-500), moonBaseY, -9.845);
  group.add(moon);

  const saturnBaseY = my(40);
  const saturn = new THREE.Mesh(
    new THREE.PlaneGeometry(0.68, 0.48),
    new THREE.MeshBasicMaterial({ map: saturnSprite(), transparent: true, depthWrite: false })
  );
  saturn.position.set(mx(493), saturnBaseY, -9.845);
  group.add(saturn);

  const moonlet = new THREE.Mesh(starGeo, makeStarMat('#ffe8a6', 0.95));
  moonlet.scale.setScalar(0.14);
  group.add(moonlet);

  const shooting = new THREE.Group();
  const streak = new THREE.Mesh(starGeo, makeStarMat('#fffbe8', 0));
  streak.scale.set(0.95, 0.065, 1);
  const meteorHead = new THREE.Mesh(starGeo, makeStarMat('#fff6b8', 0));
  meteorHead.scale.setScalar(0.18);
  meteorHead.position.x = 0.42;
  shooting.add(streak, meteorHead);
  shooting.rotation.z = -0.28;
  shooting.position.set(0, 5.4, -9.842);
  shooting.visible = false;
  group.add(shooting);

  function update(time) {
    halo.rotation.z = time * 0.11;
    innerHalo.rotation.z = -time * 0.17;

    for (const o of orbiters) {
      const place = (target, th, scaleMul) => {
        const lx = o.wide * Math.cos(th), ly = o.high * Math.sin(th);
        const px = Math.cos(o.tilt) * lx - Math.sin(o.tilt) * ly;
        const py = Math.sin(o.tilt) * lx + Math.cos(o.tilt) * ly;
        target.position.set(mx(px), my(py), -9.852);
        const s = o.size * scaleMul * (0.85 + 0.25 * Math.sin(time * 2.2 + o.phase));
        target.scale.setScalar(s);
        target.rotation.z = time * 0.6 + o.phase;
      };
      const th = o.theta0 + time * o.speed;
      place(o.mesh, th, 1);
      place(o.trail, th - 0.14 * Math.sign(o.speed), 0.62);
    }

    for (const s of twinklers) {
      const w = 0.5 + 0.5 * Math.sin(time * s.speed + s.phase);
      s.mesh.scale.setScalar(s.baseScale * (0.72 + 0.42 * w));
      s.mesh.material.opacity = 0.45 + 0.55 * w;
      s.mesh.rotation.z = time * s.spin + s.phase;
    }

    moon.position.y = moonBaseY + Math.sin(time * 0.9) * 0.035;
    moon.rotation.z = Math.sin(time * 0.7) * 0.07;

    saturn.position.y = saturnBaseY + Math.sin(time * 0.8 + 1.4) * 0.03;
    saturn.rotation.z = Math.sin(time * 0.65) * 0.08;
    moonlet.position.set(saturn.position.x + Math.cos(time * 1.4) * 0.34, saturn.position.y + Math.sin(time * 1.4) * 0.12, -9.843);

    const cycle = time % 5.5;
    if (cycle < 0.9) {
      const p = cycle / 0.9;
      const alpha = Math.sin(p * Math.PI);
      shooting.visible = true;
      shooting.position.set(THREE.MathUtils.lerp(-3.8, 3.6, p), THREE.MathUtils.lerp(5.9, 4.6, p), -9.842);
      streak.material.opacity = alpha * 0.85;
      meteorHead.material.opacity = alpha;
    } else {
      shooting.visible = false;
    }
  }

  return { group, halo, innerHalo, orbiters, twinklers, moon, saturn, moonlet, shooting, update };
}

function buildClockHands(scene) {
  const root = new THREE.Group();
  root.position.set(0, 5.25, -9.585);
  scene.add(root);

  const handMat = new THREE.MeshBasicMaterial({ color: '#361c2c' });
  const secMat = new THREE.MeshBasicMaterial({ color: '#e53f49' });

  const hourPivot = new THREE.Group();
  const hourMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.048, 0.255), handMat);
  hourMesh.position.y = 0.095;
  hourPivot.add(hourMesh);
  root.add(hourPivot);

  const minutePivot = new THREE.Group();
  minutePivot.position.z = 0.007;
  const minuteMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.030, 0.355), handMat);
  minuteMesh.position.y = 0.145;
  minutePivot.add(minuteMesh);
  root.add(minutePivot);

  const secondPivot = new THREE.Group();
  secondPivot.position.z = 0.014;
  const secondMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.015, 0.395), secMat);
  secondMesh.position.y = 0.1225;
  const secondTail = new THREE.Mesh(new THREE.CircleGeometry(0.026, 16), secMat);
  secondTail.position.y = -0.075;
  const secondTip = new THREE.Mesh(new THREE.CircleGeometry(0.014, 12), new THREE.MeshBasicMaterial({ color: '#ffeca8' }));
  secondTip.position.y = 0.32;
  secondTip.position.z = 0.002;
  secondPivot.add(secondMesh, secondTail, secondTip);
  root.add(secondPivot);

  const capOuter = new THREE.Mesh(new THREE.CircleGeometry(0.056, 20), new THREE.MeshBasicMaterial({ color: '#824130' }));
  capOuter.position.z = 0.02;
  const capInner = new THREE.Mesh(new THREE.CircleGeometry(0.03, 16), new THREE.MeshBasicMaterial({ color: '#ffeca8' }));
  capInner.position.z = 0.023;
  root.add(capOuter, capInner);

  return {
    root, hourPivot, minutePivot, secondPivot,
    update(date = new Date()) {
      const a = clockHandAngles(date);
      hourPivot.rotation.z = a.hour;
      minutePivot.rotation.z = a.minute;
      secondPivot.rotation.z = a.second;
    },
  };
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
  const rounded = new Map();
  function round(color, xyz, size, radius=.035) {
    const key = size.join(',')+','+radius;
    if (!rounded.has(key)) rounded.set(key,new RoundedBoxGeometry(...size,2,radius));
    put(rounded.get(key),color,xyz,[1,1,1]);
  }
  const gold = (xyz, size) => put(cylinder,brass,xyz,size);
  const plane = (map, xyz, size, angle=0) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(...size), new THREE.MeshBasicMaterial({ map, alphaTest:.45 }));
    mesh.position.set(...xyz); mesh.rotation.y=angle; scene.add(mesh);
  };
  const winBackdrop = windowBackdrop();
  const winOverlay = windowOverlay();
  const windowMaterials = [];
  const winPlane = (xyz, size, angle=0) => {
    const mat = animatedWindow(winBackdrop, winOverlay);
    windowMaterials.push(mat);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(...size), mat);
    mesh.position.set(...xyz); mesh.rotation.y=angle; scene.add(mesh);
  };
  box('#ca9d76',[0,3.4,-10.15],[14.6,7.2,.25]);
  plane(mural(),[0,4.65,-9.88],[9.1,3.46]);
  const muralRig = buildMuralRig(scene);
  box(walnut,[0,6.85,-5],[14.6,.3,11]);
  for (const side of [-1,1]) {
    box('#e1b17f',[7.2*side,3.4,-5],[.3,7,11]);
    for (const depth of [-2,-5,-8]) {
      winPlane([7*side,3.75,depth],[2.65,4.7],-side*Math.PI/2);
      box(oak,[6.95*side,1.38,depth],[.4,.19,2.9]);
      box(walnut,[6.93*side,3.4,depth-1.47],[.3,7,.25]);
    }
    winPlane([5.74*side,4.4,-9.91],[2.15,3.73]);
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
  const clockRig = buildClockHands(scene);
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
  const books = {maodie:1,anon_school:2,zhuzhuxia:1,gugugaga:1,postcoon:2,snowbell:1};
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
  const bell=deskBell(scene);
  shade(1.25,1.066,-1.8,.65,.51);
  shade(-1.29,1.066,-1.91,1.4,.96);
  scene.add(new THREE.Mesh(mergeGeometries(spots),new THREE.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false})));
  scene.add(new THREE.Mesh(mergeGeometries(batches[0]),daylight(new THREE.MeshLambertMaterial({vertexColors:true}))));
  scene.add(new THREE.Mesh(mergeGeometries(batches[1]),new THREE.MeshBasicMaterial({vertexColors:true})));
  lightRoom(scene);
  const update = (time = 0, date = new Date()) => {
    for (const mat of windowMaterials) mat.uniforms.uTime.value = time;
    muralRig.update(time);
    clockRig.update(date);
  };
  update(0);
  const backdrop = { windowMaterials, muralRig, clockRig };
  scene.userData.classroomBackdrop = backdrop;
  return { bell, update, backdrop };
}
