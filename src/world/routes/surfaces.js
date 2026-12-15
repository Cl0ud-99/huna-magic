import { CanvasTexture, SRGBColorSpace } from 'three';
import { mulberry32 } from '../../util.js';
import { feltTile, FELT_SPAN } from '../textures.js';
import { mushrooms, outlines, pens } from './terrain.js';

const turn=Math.PI*2, sides=[-1,1];
const ivory='#fff0bf', raspberry='#a42945', petrol='#195466';

function stroke(brush,color,width,dash=[]){
  brush.strokeStyle=color;brush.lineWidth=width;brush.setLineDash(dash);brush.stroke();brush.setLineDash([]);
}
function fill(brush,color){brush.fillStyle=color;brush.fill();}
function trace(brush,points){
  brush.beginPath();
  for(const [east,south] of points)brush.lineTo(east,south);
}
function disc(brush,east,south,radius,color){
  brush.beginPath();brush.arc(east,south,radius,0,turn);fill(brush,color);
}
function wash(brush,east,south,radius,color){
  const fade=brush.createRadialGradient(east,south,0,east,south,radius);
  fade.addColorStop(0,color);fade.addColorStop(1,color.slice(0,7)+'00');
  brush.fillStyle=fade;brush.fillRect(east-radius,south-radius,2*radius,2*radius);
}
function sparkle(brush,east,south,radius,color){
  brush.save();brush.translate(east,south);brush.scale(radius,radius);
  trace(brush,[[0,-1],[.19,-.22],[.77,0],[.19,.22],[0,1],[-.19,.22],[-.77,0],[-.19,-.22]]);
  fill(brush,color);brush.restore();
}

function pinball(brush){
  brush.fillStyle='#e48b4a';brush.fillRect(-26,-21,52,42);
  for(let index=0;index<24;index++){
    brush.rotate(turn/24);
    trace(brush,[[0,0],[0,-35],[4.61,-35]]);fill(brush,'#f09a51');
  }
  wash(brush,0,0,23,'#ffcf75b0');
  trace(brush,outlines[4]);brush.closePath();
  stroke(brush,raspberry,3.4);stroke(brush,ivory,3.08);stroke(brush,'#cc3b43',2.74);
  stroke(brush,'#ffb248',2.2,[.86,.86]);stroke(brush,raspberry,1.28);
  brush.fillStyle='#562339';brush.fillRect(-2.7,18.18,5.4,1.82);
  for(const east of [-1.62,0,1.62]){
    trace(brush,[[east-.59,18.71],[east,19.41],[east+.59,18.71]]);stroke(brush,'#ffbb49',.26);
  }
  brush.lineJoin='round';brush.lineCap='round';
  for(const side of sides){
    brush.save();brush.scale(side,1);
    for(const [east,south,radius] of [[18,-14,1],[15,-12,.55],[6,-7,.52],[4,10,.84],[5.4,11.4,.4],[13,-5,.44],[20,-16,.46]]){
      sparkle(brush,east,south,radius,ivory);
    }
    brush.beginPath();brush.moveTo(10,-10);brush.bezierCurveTo(20,-9,6,6,10,9);
    stroke(brush,'#b8473e95',.42);stroke(brush,'#ffe699',.17,[.38,.52]);
    for(let wing=0;wing<3;wing++){
      const height=wing*.95;
      trace(brush,[[5,height-1],[11-wing*1.12,height-2],[10-wing*1.12,height-.98],[5,height]]);
      brush.closePath();stroke(brush,'#b54738',.34);fill(brush,wing===1?'#ffbe48':ivory);
    }
    trace(brush,[[3.65,19.6],[4.3,18.4],[10.94,15.88],[9.86,19.6]]);
    brush.closePath();stroke(brush,raspberry,.45);fill(brush,petrol);stroke(brush,ivory,.1);
    for(let index=0;index<5;index++)disc(brush,5.65+index,18.64-index*.26,.16,'#ffcc63');
    brush.restore();
  }
  for(const [east,south] of mushrooms){
    wash(brush,east+.4,south+.4,3.4,'#74243cd0');
    disc(brush,east,south,2.35,raspberry);stroke(brush,ivory,.13);
    disc(brush,east,south,2.11,petrol);stroke(brush,'#ffbb48',.19,[.41,.33]);
  }
  for(const [radius,color] of [[6.57,raspberry],[6.35,ivory],[6.16,petrol],[5.3,'#ffbc4b'],[5.07,'#c93542'],[4.79,'#e84836']])disc(brush,0,0,radius,color);
  stroke(brush,'#ffb463',.11,[.22,.31]);
  for(let index=0;index<32;index++){
    brush.rotate(turn/32);
    if(index%4)disc(brush,0,-5.73,.105,ivory);else sparkle(brush,0,-5.73,.38,'#ffcc4f');
  }
  const badge=Array.from({length:10},(_,index)=>{
    const angle=index*turn/10,radius=index%2?1.98:4.18;
    return [Math.sin(angle)*radius,-Math.cos(angle)*radius];
  });
  trace(brush,badge);brush.closePath();stroke(brush,raspberry,.72);stroke(brush,ivory,.39);fill(brush,'#ffbf26');
  for(let index=0;index<5;index++){
    brush.rotate(turn/5);trace(brush,[[0,0],[0,-4.16],[1.17,-1.61]]);fill(brush,'#ffe563');
  }
  for(const side of sides){
    brush.beginPath();brush.ellipse(.7*side,-.07,.16,.38,0,0,turn);fill(brush,'#632c42');
    disc(brush,.72*side,-.23,.068,'#ffffff');
    brush.beginPath();brush.ellipse(1.12*side,.38,.28,.14,0,0,turn);fill(brush,'#f1823d');
  }
  brush.beginPath();brush.arc(0,.16,.42,.46,Math.PI-.46);stroke(brush,'#632c42',.12);
}

function meadow(brush,random){
  brush.fillStyle='#80be5b';brush.fillRect(-28,-22,56,44);
  for(let index=0;index<380;index++){
    wash(brush,random()*56-28,random()*44-22,1+random()*5,index%2?'#cce858b3':'#24895594');
  }
  trace(brush,outlines[5]);brush.closePath();stroke(brush,'#287e5036',4);stroke(brush,'#387b5363',1.45);
  brush.beginPath();brush.moveTo(-16,21);brush.bezierCurveTo(-24,9,-20,-13,-12,-12);
  brush.bezierCurveTo(-2,-11,11,-15,16,-10);brush.bezierCurveTo(20,-6,22,10,16,21);
  for(const [width,tint] of [[5.2,'#bcbb4950'],[4.3,'#deb65664'],[3.6,'#edbe71a8'],[2.6,'#ffd89186']])stroke(brush,tint,width);
  for(let index=0;index<1450;index++){
    const east=random()*56-28,south=random()*44-22;
    const tint=index%2?'#376f3747':'#fcff9d55';
    for(const side of sides){
      brush.beginPath();brush.ellipse(east+.084*side,south,.05,.08+random()*.14,side*.83,0,turn);fill(brush,tint);
    }
  }
  for(const [east,south] of [[-24,-3],[0,-19],[24,-3]]){
    wash(brush,east+.6,south+.55,3.7,'#1b533ccc');
    for(let index=0;index<3;index++){
      brush.beginPath();brush.ellipse(east+random()*.46-.23,south+2.2+index*.78,.8-index*.1,.32,random()*.35-.18,0,turn);
      stroke(brush,'#60784a',.14);fill(brush,'#cbb387');
    }
  }
}

function illumination(brush,day){
  const ink=day?'#b26132':'#67517f',accent=day?'#e69732':'#7963a1';
  for(const radius of [4.89,4.68,3.82,2.67]){
    brush.beginPath();brush.arc(0,0,radius,0,turn);stroke(brush,ink,.069);
  }
  for(let index=0;index<32;index++){
    brush.rotate(turn/32);
    if(index%4===0)sparkle(brush,0,-4.22,.41,ink);else disc(brush,0,-4.23,.083,accent);
    trace(brush,[[-.16,-2.85],[0,index%2?-3.21:-3.64],[.16,-2.85]]);fill(brush,accent);
  }
  brush.beginPath();
  if(day)brush.arc(0,0,2.18,0,turn);
  else{
    brush.arc(0,0,2.18,.48,4.38);
    brush.bezierCurveTo(-1.42,.02,.31,1.51,1.94,1.01);
  }
  fill(brush,accent);stroke(brush,ink,.094);
  if(day){
    disc(brush,0,0,1.91,'#ffcd64');stroke(brush,'#fff1ac',.12);
    sparkle(brush,0,0,1.45,'#fff6c0');
  }else{
    sparkle(brush,.71,-.45,.97,'#c88635');sparkle(brush,1.54,-1.33,.37,ink);
  }
}

function manuscript(brush,random){
  const paper=brush.createLinearGradient(-22,0,22,0);
  for(const [offset,tint] of [[0,'#98603b'],[.025,'#dba468'],[.12,'#f2c484'],[.25,'#ffe5ad'],[.41,'#edbf80'],[.474,'#bb7b49'],[.5,'#69323d']]){
    paper.addColorStop(offset,tint);paper.addColorStop(1-offset,tint);
  }
  brush.fillStyle=paper;brush.fillRect(-23,-22,46,44);
  for(let index=0;index<175;index++)wash(brush,random()*44-22,random()*40-22,.45+random()*2,'#af601524');
  for(const side of sides){
    brush.save();brush.scale(side,1);
    const ink=side<0?'#ac4b38':'#5c436f';
    trace(brush,[[1.54,-17.3],[11,-19.86],[20.73,-17.22],[20.73,16.48],[11,13.86],[1.54,16.42]]);
    brush.closePath();stroke(brush,ink,.33);stroke(brush,'#f6c05c',.16);
    for(const south of [-17.57,16.31]){
      for(const east of [1.75,20.52]){
        const direction=east<10?1:-1, inward=south<0?1:-1;
        trace(brush,[[east,south],[east+3.22*direction,south-.87],[east,south+3.3*inward]]);fill(brush,ink);
        sparkle(brush,east+.77*direction,south+inward*.73,.58,'#ffcb67');
      }
    }
    for(const south of [-16.7,12.65]){
      trace(brush,[[5,south],[17,south]]);stroke(brush,ink,.085);
      for(const offset of [-4,-2,0,2,4])sparkle(brush,11+offset,south,offset?.34:.75,ink);
    }
    for(const east of [2.19,20.11]){
      trace(brush,[[east,-14.74],[east,13.77]]);stroke(brush,ink,.07);
      for(let row=0;row<13;row++)sparkle(brush,east,-13.28+row*2.17,.21,ink);
    }
    brush.translate(11,-1.34);
    brush.save();brush.globalAlpha=.76;illumination(brush,side<0);brush.restore();
    brush.globalAlpha=.52;
    for(let row=-12;row<=11;row++){
      const south=row*1.08;
      for(let east=-7.7;east<7.54;east+=.56+random()*.17){
        if(Math.hypot(east,south)<5.55||random()<.13)continue;
        if(pens.some(([penX,penZ])=>Math.hypot((11+east)*side-penX,south-1.34-penZ)<3.45))continue;
        const height=.3+random()*.26;
        trace(brush,[[east,south],[east+.11,south-height],[east+.32,south-random()*.38],[east+.42,south-height*.84]]);
        stroke(brush,'#8e553e',.082);
        if(random()<.5){trace(brush,[[east,south-.16],[east+.4,south-.16]]);stroke(brush,'#8e553e',.072);}
      }
    }
    brush.restore();
  }
  for(const [east,south] of pens){
    wash(brush,east+.28,south+.21,1.94,'#5b264bba');
    brush.beginPath();brush.arc(east,south,2.66,0,turn);stroke(brush,'#97502e',.09,[.12,.27]);
  }
}

export function paintSurface(material,floor,preview){
  if(typeof document==='undefined')return;
  const canvas=document.createElement('canvas');
  const scale=preview?9:24;
  canvas.width=56*scale;canvas.height=44*scale;
  const brush=canvas.getContext('2d');
  if(!brush?.setTransform)return;
  brush.setTransform(scale,0,0,scale,canvas.width/2,canvas.height/2);
  const random=mulberry32(45600+floor);
  ({4:pinball,5:meadow,6:manuscript})[floor](brush,random);
  if(!preview){
    brush.globalCompositeOperation='overlay';brush.globalAlpha=floor===5?.72:.24;
    for(let east=-28;east<28;east+=FELT_SPAN)for(let south=-22;south<22;south+=FELT_SPAN){
      brush.drawImage(feltTile(),east,south,FELT_SPAN,FELT_SPAN);
    }
  }
  const texture=new CanvasTexture(canvas);
  texture.colorSpace=SRGBColorSpace;
  texture.offset.set(.5,.5);texture.repeat.set(1/56,1/44);
  material.color.set('#ffffff');material.map=texture;
  material.addEventListener('dispose',()=>texture.dispose());
}

export function fireScript(material){
  if(typeof document==='undefined')return;
  const canvas=document.createElement('canvas');
  canvas.width=816;canvas.height=120;
  const brush=canvas.getContext('2d');
  if(!brush?.setTransform)return;
  brush.setTransform(48,0,0,48,408,60);
  brush.fillStyle='#dc341b';brush.fillRect(-8.5,-1.25,17,2.5);
  for(const side of sides){
    trace(brush,[[-8.5,side*1.09],[8.5,side*1.09]]);stroke(brush,'#ffbe43',.09);
    for(let index=1;index<=5;index++)sparkle(brush,(index-.5)*1.65*side,0,.24,'#ff9c32');
  }
  for(let index=-4;index<=4;index++){
    brush.save();brush.translate(index*1.65,0);
    brush.beginPath();brush.moveTo(-.46,-.32);brush.bezierCurveTo(-.41,.38,.17,-.38,-.05,-.86);
    brush.bezierCurveTo(1.74,.87,-1.12,1.35,-.46,-.32);fill(brush,'#ffb020');
    trace(brush,[[-.24,.36],[.06,-.14],[.24,.37],[0,.6]]);fill(brush,'#fff7b3');
    brush.restore();
  }
  const texture=new CanvasTexture(canvas);texture.colorSpace=SRGBColorSpace;
  material.color.set('#ffffff');material.map=texture;
  material.addEventListener('dispose',()=>texture.dispose());
}
