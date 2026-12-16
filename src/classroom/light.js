import * as THREE from 'three';
import { gradient, texture } from './paint.js';

export function daylight(material) {
  material.onBeforeCompile = shader=>{
    shader.vertexShader = 'varying vec3 classroomPos;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      classroomPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
    `);
    shader.fragmentShader = 'varying vec3 classroomPos;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float distanceToWall = classroomPos.x + 7.0;
      vec2 windowPos = classroomPos.zy + distanceToWall * vec2(-0.49, 0.68);
      windowPos.x = abs(mod(windowPos.x + 0.5, 3.0) - 1.5);
      float edge = length(vec2(windowPos.x, max(0.0, windowPos.y - 4.45) * 0.72));
      float lit = (1.0 - smoothstep(0.94, 1.3, edge)) * smoothstep(0.0, 0.2, windowPos.x);
      lit *= smoothstep(0.01, 0.22, abs(windowPos.y - 4.45)) * smoothstep(1.38, 1.72, windowPos.y);
      lit *= 1.0 - smoothstep(6.2, 9.2, distanceToWall);
      vec3 sun = normalize(mat3(viewMatrix) * vec3(-1.0, 0.68, -0.49));
      float incidence = max(0.0, dot(normal, sun));
      vec3 warmth = vec3(1.0, 0.64, 0.27);
      outgoingLight += lit * warmth * (diffuseColor.rgb * (0.28 + incidence * 1.5) + 0.032);
      #ifdef PHONG
        float rim = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
        outgoingLight += rim * rim * (warmth * incidence * (0.49 + 0.52 * lit) + vec3(0.018,0.03,0.05));
      #endif
      #include <opaque_fragment>
    `);
  };
  return material;
}

export function lightRoom(scene) {
  scene.background=new THREE.Color('#ffdc99');
  scene.add(new THREE.HemisphereLight('#fff9f3','#d89dad',1.62));
  const key = new THREE.DirectionalLight('#ffe4c0',2.2);
  key.position.set(-6,6,5); scene.add(key);
  const fill = new THREE.DirectionalLight('#c4ecff',1.36);
  fill.position.set(4,3,-2); scene.add(fill);

  const glow = texture(256,256,pen=>{
    const fade=pen.createRadialGradient(128,128,0,128,128,128);
    fade.addColorStop(0,'#fff9c9'); fade.addColorStop(.22,'#ffca777e');
    fade.addColorStop(.54,'#feae4830'); fade.addColorStop(1,'#ff842400');
    pen.fillStyle=fade; pen.fillRect(0,0,256,256);
  });
  const beams = texture(768,512,pen=>{
    pen.transform(1,0,1.48,1,0,0);
    for (const [left,width,alpha] of [[-360,360,.32],[-151,74,.18],[-62,48,.21],[-4,162,.59],[156,36,.16],[218,163,.42],[412,17,.16]]) {
      pen.globalAlpha=alpha;
      pen.fillStyle=gradient(pen.createLinearGradient(left,0,left+width,0),'#fff0b000','#ffefa7ef','#ffe297ff','#ffdfa4dc','#ffe8bc00');
      pen.fillRect(left,0,width,512);
    }
    pen.resetTransform(); pen.globalAlpha=1;
    pen.globalCompositeOperation='destination-in';
    pen.fillStyle=gradient(pen.createLinearGradient(0,0,0,512),'#ffffff00','#ffffffe8','#ffffff88','#ffffff36','#ffffff00');
    pen.fillRect(0,0,768,512);
    pen.fillStyle=gradient(pen.createLinearGradient(0,0,768,0),'#ffffff00','#ffffffff','#ffffffff','#ffffffff','#ffffff00');
    pen.fillRect(0,0,768,512);
  });
  const shine=(map,xyz,width,height,opacity)=>{
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width,height),new THREE.MeshBasicMaterial({
      map,opacity,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    }));
    mesh.position.set(...xyz); scene.add(mesh);
  };
  for (const side of [-1,1]) shine(glow,[side*3.45,4.96,-8.2],1.8,1.96,.67);
  shine(glow,[-5.54,5.24,-9.08],6.1,5.8,.25);
  shine(glow,[5.56,4.1,-9.09],3.8,3.8,.15);
  shine(beams,[-4,4.32,-8.63],8,4.56,.46);
  shine(beams,[-2.45,2.28,-5.12],6.1,4,.42);
}
