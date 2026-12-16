import { Box3, Color, DirectionalLight, HemisphereLight, OrthographicCamera, Scene, Vector3, Vector4 } from 'three';
import { DIFFICULTY, MAPS } from '../campaign/route.js';
import { STATION_BOSSES } from '../cast.js';
import { miniature } from '../world/routes/models.js';
import { disposeModel } from '../entities/trainingModels.js';

const pictures = new Map();
function preview(renderer, map) {
  if (pictures.has(map.id)) return pictures.get(map.id);
  const canvas = document.createElement('canvas');
  const source = renderer.domElement;
  const ratio = renderer.getPixelRatio();
  canvas.width = Math.min(360,source.width,Math.floor(source.height*2));
  canvas.height = Math.floor(canvas.width/2);
  const scene = new Scene(), model = miniature(map.id);
  const light = new DirectionalLight('#fff1cf',3);
  light.position.set(-16,35,18);
  scene.background = new Color(map.color).lerp(new Color('#fff5db'),.55);
  scene.add(model,light,new HemisphereLight('#fffafa','#edc5ad',1.8));
  const camera = new OrthographicCamera(-1,1,.5,-.5,.1,220);
  const center = new Box3().setFromObject(model).getCenter(new Vector3());
  camera.position.copy(center).add(new Vector3(12,78,65));
  camera.lookAt(center);
  camera.updateMatrixWorld();
  const bounds = new Box3();
  model.traverse(mesh => {
    const vertices = mesh.geometry?.attributes.position;
    if (!vertices) return;
    const position = new Vector3();
    for (let index=0; index<vertices.count; index++) {
      bounds.expandByPoint(position.fromBufferAttribute(vertices,index).applyMatrix4(mesh.matrixWorld).applyMatrix4(camera.matrixWorldInverse));
    }
  });
  const size = bounds.getSize(new Vector3());
  const offset = bounds.getCenter(new Vector3());
  const half = Math.max(size.x/2,size.y)*1.08;
  camera.left=offset.x-half; camera.right=offset.x+half;
  camera.top=offset.y+half/2; camera.bottom=offset.y-half/2;
  camera.updateProjectionMatrix();
  const viewport = renderer.getViewport(new Vector4()), scissor = renderer.getScissor(new Vector4());
  const clipped = renderer.getScissorTest();
  try {
    renderer.setViewport(0,0,canvas.width/ratio,canvas.height/ratio);
    renderer.setScissor(0,0,canvas.width/ratio,canvas.height/ratio);
    renderer.setScissorTest(true);
    renderer.render(scene,camera);
    canvas.getContext('2d').drawImage(source,0,source.height-canvas.height,canvas.width,canvas.height,0,0,canvas.width,canvas.height);
    pictures.set(map.id,canvas);
    return canvas;
  } finally {
    renderer.setViewport(viewport); renderer.setScissor(scissor); renderer.setScissorTest(clipped);
    disposeModel(scene,model);
  }
}

export function chooseMap(renderer, visited, select, cancel) {
  const dialog = document.createElement('dialog');
  dialog.className = 'hm-atlas';
  dialog.setAttribute('aria-labelledby','atlas-title');
  dialog.innerHTML = `<style>
    .hm-atlas{width:min(94vw,1060px);max-height:92dvh;box-sizing:border-box;border:4px solid #61384a;border-radius:26px;color:#442e47;padding:clamp(14px,3vh,32px);background:radial-gradient(ellipse at top,#fffcdf,#ffdfa7);box-shadow:0 8px #40273c,0 22px 52px #1d122677;font-family:'HM Maiyuan',system-ui,sans-serif;text-align:center}
    .hm-atlas::backdrop{background:#201931ef}.hm-atlas h2{font-size:clamp(22px,3.5vh,36px);margin:0 0 5px}.hm-atlas p{margin:4px 0 18px;font-weight:600;font-size:14px}
    .hm-atlas section{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}.hm-atlas button{font:inherit;color:inherit;cursor:pointer;border-radius:16px;border:2px solid #693f52;background:#fff9de;box-shadow:0 4px #693f52;overflow:hidden;padding:0 0 10px;position:relative;transition:transform .15s}
    .hm-atlas button:enabled:hover,.hm-atlas button:focus-visible{outline:4px solid #ffac32;transform:translateY(-3px)}.hm-atlas button:disabled{cursor:default;filter:grayscale(.85);opacity:.64}
    .hm-atlas figure{margin:0;height:clamp(94px,20vh,176px);background:var(--tint);display:grid;place-items:center;overflow:hidden}.hm-atlas canvas{width:100%;height:100%;object-fit:contain;cursor:inherit;min-height:0;position:absolute;inset:0}.hm-atlas figure{position:relative}
    .hm-atlas strong{display:block;font-size:clamp(16px,2.3vh,22px);margin:8px 0 3px}.hm-atlas small{display:block;font-size:13px;padding:0 4px}.hm-atlas span{position:absolute;top:7px;left:7px;background:#392641df;color:#fff8d9;border-radius:9px;padding:3px 8px;font-weight:700;font-size:13px}.hm-atlas .back{padding:6px 18px;margin-top:18px;font-size:14px}
    @media(max-width:700px){.hm-atlas section{grid-template-columns:repeat(2,1fr);gap:10px}.hm-atlas figure{height:105px}.hm-atlas small{font-size:12px}}
  </style><h2 id="atlas-title">${visited.length?'选择下一站':'选择起点'} · 第 ${visited.length+1} 站 / 6 · ${DIFFICULTY[visited.length]}</h2>
  <p>本站 Boss · ${STATION_BOSSES[visited.length].name}<br>${visited.length?'队伍、能量和成长卡已保留':'任选一张地图，从简单难度开始'} · 每站六关 · 每三关选一张成长卡</p><section></section>`;
  const grid = dialog.querySelector('section');
  function finish(callback,id) {
    if (!dialog.open) return;
    dialog.close(); dialog.remove(); callback(id);
  }
  const queue = MAPS.map(map => {
    const button = document.createElement('button');
    const order = visited.indexOf(map.id);
    button.disabled = order !== -1;
    button.dataset.map = map.id;
    button.style.setProperty('--tint',`color-mix(in srgb, ${map.color} 45%, #fff5db)`);
    button.innerHTML = `<figure></figure><span>${button.disabled?`✓ 第 ${order+1} 站`:`地图 0${map.id}`}</span><strong>${map.arena}</strong><small>${map.theme}</small>`;
    button.onclick = () => finish(select,map.id);
    grid.append(button);
    return () => button.querySelector('figure').append(preview(renderer,map));
  });
  if (cancel) {
    const back = document.createElement('button');
    back.className='back'; back.textContent='返回选人'; back.onclick=()=>finish(cancel);
    dialog.append(back);
  }
  dialog.oncancel = event => { event.preventDefault(); if (cancel) finish(cancel); };
  document.body.append(dialog); dialog.showModal();
  function drawNext() {
    if (!dialog.open) return;
    queue.shift()();
    if (queue.length) requestAnimationFrame(drawNext);
  }
  requestAnimationFrame(drawNext);
}
