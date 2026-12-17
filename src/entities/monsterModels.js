import { ball, band, block, drum, hoop, pipe } from './clayParts.js';
import { bead, gold, ink, ivory, leaves, outfits, rig, sides, stack, star } from './enemyDetails.js';

const red='#ed4d52', mint='#42d9c1';
const accents=['#87d246','#f18b3e','#9977ee','#ff6276','#7acac0','#9c62cb'];

function signature(floor,slot,color) {
  const parts=[];
  const pair=(shape,tint,width,height,front=0)=>{
    for(const side of sides)parts.push([shape(side),tint,side*width,height,front]);
  };
  if(floor===1){
    if(slot===1)parts.push([ball(.24),color,0,.34],[band(.22,.04),'#498c43',0,.26]);
    if(slot===3){
      parts.push([ball(.42),'#57824c',0,.1,-.29],[hoop(.27,.06),ivory,0,.1,-.61]);
      pair(side=>drum(.03,.048,.37).rotateZ(-side*.35),color,.19,.37,.12);
      pair(()=>bead(.088),gold,.25,.56,.12);
    }
    if(slot===5)for(let index=0;index<8;index++)parts.push([bead(.15),ivory,.29*Math.sin(index*.785),.29+.21*Math.cos(index*.785)]);
    if(slot===9)parts.push([block(.42,.13,.13),red,0,.35],[block(.13,.42,.13),red,0,.35]);
    if(slot===10)parts.push(...leaves(.38,.04,1.52),[bead(.09),gold,0,.32,.13]);
    if(slot===11){
      pair(side=>block(.085,.43,.07).rotateZ(side*.55),'#97b2cf',.11,.31);
      pair(()=>hoop(.082,.035,10),red,.11,.5);
    }
    if(slot===13){
      pair(()=>ball(.22,.42,.22),red,.19,.04,-.18);
      pair(()=>bead(.07),ink,.24,.21,-.36);
    }
  }else if(floor===2){
    if(slot===3){
      for(const side of sides)parts.push(...stack(.33).map(([shape,tint,,height])=>[shape,tint,.22*side,.18+height]));
      pair(()=>block(.19,.24,.28),'#a8543f',.34,-.02);
    }else if(slot===5){
      pair(side=>bead(.18,.075,.1).rotateZ(side*.63),'#619fae',.36,.07);
      parts.push([drum(0,.11,.35,5).rotateX(1.57),gold,0,-.09,.46],[bead(.095,.17,.09).rotateZ(-.52),red,.04,.33]);
    }else if(slot===11){
      parts.push([drum(.07,.075,.24),ink,0,.35],[hoop(.188,.047),red,0,.45],[block(.35,.05,.04),red,0,.45],
        [block(.05,.35,.04),red,0,.45],[bead(.07),gold,0,.45,.03]);
    }else parts.push([drum(.3,.32,.14,6),ink,0,.3],[band(.22,.054,6),gold,0,.38]);
    if(slot===13)pair(side=>hoop(.15,.072).rotateY(.38*side),red,.49,.12,.15);
  }else if(floor===3){
    if(slot===1)parts.push([pipe(.075,[[-.14,.51,0],[-.16,.32,0],[0,.23,0],[.16,.32,0],[.14,.51,0]]),gold],[star(.093),ivory,0,.446]);
    if(slot===3){
      for(let index=-2;index<=2;index++){
        const angle=index*.55;
        parts.push([bead(.18,.35,.09).rotateZ(-angle),index%2?'#78ccf0':'#ffabe8',.31*Math.sin(angle),.28*Math.cos(angle),-.15]);
      }
      parts.push([bead(.1),ivory,0,.31,.14]);
    }
    if(slot===5){
      pair(side=>hoop(.15,.045).scale(.68,1.22,1).rotateZ(-side*.36),gold,.33,.24);
      parts.push([block(.39,.062,.1),gold,0,.42]);
      for(const offset of [-.1,0,.1])parts.push([block(.022,.25,.03),ivory,offset,.32]);
    }
    if(slot===13)parts.push([ball(.32,.32,.1),ink,0,.38,-.2],[hoop(.32,.047),gold,0,.38,-.14]);
  }else if(floor===4){
    if(slot===0)parts.push([ball(.387,.23,.37),'#52c9f1',0,.19],[band(.382,.042),ivory,0,.145],[star(.11),gold,0,.246,.35]);
    if(slot===2)parts.push([drum(.24,.356,.22,8),'#915338',0,.245],[band(.35,.033,8),gold,0,.15],[block(.1,.28,.15),mint,0,.4]);
    if(slot===3){
      parts.push([drum(.37,.4,.18,10),'#25868d',0,.24]);
      for(let index=0;index<10;index++){
        const angle=index*Math.PI/5;
        parts.push([block(.079,.2,.076).rotateY(angle),mint,.38*Math.sin(angle),.235,.38*Math.cos(angle)]);
      }
    }
    if(slot===4)parts.push([drum(.24,.32,.21),gold,0,.236],[band(.245,.032),ivory,0,.34],[bead(.18,.1,.17),mint,0,.37]);
    if(slot===6)parts.push([hoop(.354,.04).rotateY(1.57).rotateZ(-.82),ivory],[band(.35,.036).rotateZ(-.82),mint],[bead(.098),gold,.246,.24]);
    if(slot===1||slot===13)parts.push([drum(.09,.16,.27),ivory,0,.36],[band(.103,.04),red,0,.42],[bead(.115),ivory,0,.52]);
    if(slot===5)parts.push([drum(.04,.23,.27,5),mint,0,.37]);
    if(slot===7)parts.push([hoop(.107,.04).rotateX(.63),ivory,0,.37]);
    if(slot===10)parts.push([pipe(.042,[[-.17,.24,0],[.13,.34,0],[-.13,.45,0],[.12,.56,0]]),gold],[bead(.11),mint,.12,.57]);
    if(slot===11)parts.push([ball(.38,.17,.36),ivory,0,.19],[ball(.27,.155,.25),ivory,.045,.338],[bead(.123),red,-.035,.506]);
  }else if(floor===5){
    if(slot===1)parts.push([ball(.27,.49,.19).rotateZ(-.5),'#eb8541',.35,.07,-.31],[bead(.2),ivory,.52,.42,-.28]);
    if(slot===4)parts.push([drum(.19,.52,.2),gold,0,.32]);
    if(slot===2)parts.push([drum(.09,.427,.22,8),'#f56a59',0,.285],[bead(.073),gold,0,.424]);
    if(slot===3)parts.push([block(.64,.66,.38),'#a75e39',0,.05,-.33],[drum(.122,.122,.92).rotateZ(1.57),gold,0,.383,-.18]);
    if(slot===6)pair(side=>drum(.024,.117,.43).rotateZ(-side*.46),gold,.28,.326);
    if(slot===8){
      pair(side=>hoop(.14,.05).rotateY(side*.6),gold,.31,.19);
      parts.push([bead(.257,.14,.225),ivory,0,.314]);
    }
    if(slot===10){
      pair(()=>hoop(.121,.031,12),gold,.134,.02,.365);
      parts.push([bead(.115,.08,.083),'#ff9490',0,-.09,.369]);
    }
    if(slot===11)parts.push([drum(.18,.52,.115,9),'#de9838',0,.24],[drum(.12,.25,.24,9),gold,0,.39],[band(.237,.04),red,0,.322]);
    if(slot===13)for(let index=0;index<3;index++){
      const angle=index*2.094;
      parts.push([block(.14,.46,.09).rotateZ(-angle),ivory,.39*Math.sin(angle),.28+.39*Math.cos(angle),-.27]);
    }
    if(slot===0)pair(side=>ball(.31,.097,.16).rotateZ(side*.48),ivory,.4,.08);
    if(slot===5){
      pair(side=>drum(.016,.15,.54,3).rotateZ(-side*.94),'#4558a5',.417,.181);
      parts.push([drum(.008,.08,.21,4).rotateX(1.57),gold,0,-.064,.389]);
    }
    if(slot===7)for(let index=-2;index<=2;index++)parts.push([bead(.174),ivory,.175*index,.41-.06*index*index]);
    if(slot===9){
      pair(side=>bead(.22,.12,.16).rotateZ(-side*.42),ivory,.365,-.023);
      parts.push([bead(.12,.225,.1).rotateZ(.5),red,-.053,.339],[drum(.01,.1,.255,6).rotateX(1.57),gold,0,-.07,.4]);
    }
  }else{
    if(slot===0)parts.push([drum(.015,.22,.36).rotateZ(-.22),color,.045,.35]);
    else if(slot===7)parts.push([drum(.16,.17,.23),ink,0,.25],[drum(.12,.12,.12),gold,0,.41]);
    else if(slot===10)parts.push([block(.12,.46,.07).rotateZ(.24),red,0,.41]);
    else if(slot===11){
      pair(()=>bead(.161,.17,.08),'#ff98a3',.31,.184);
      parts.push([block(.55,.21,.38),'#ff98a3',0,.292],[bead(.065),red,0,-.073,.36]);
    }else if(slot===3){
      pair(side=>bead(.135,.18,.12).rotateZ(side*.54),red,.407,.077);
      parts.push([block(.56,.23,.48),'#c13c5f',0,.27],[block(.5,.108,.49),ivory,0,.27]);
    }else if(slot===5)parts.push([bead(.067),gold,0,.272,.164],[block(.095,.26,.088).rotateZ(-.18),gold,.026,.523,.1]);
    else if(slot===6){
      parts.push([block(.74,.168,.431),'#e99336',0,.24],[block(.12,.25,.2),red,0,.4]);
      for(let index=-2;index<=2;index++)parts.push([block(.026,index%2 ? .056 : .1,.04),ink,index*.137,.268,.22]);
    }else if(slot===8){
      pair(()=>hoop(.128,.03,12),gold,.141,.018,.358);
      pair(side=>drum(0,.136,.26,5).rotateZ(-side*.42),color,.21,.29);
      parts.push([drum(.01,.069,.14,4).rotateX(1.57),gold,0,-.059,.394]);
    }else if(slot===9){
      for(const offset of [-.14,0,.14])pair(side=>block(.31,.065,.09).rotateZ(side*offset*3),ink,.388,offset);
    }else pair(side=>block(.39,.1,.53).rotateZ(side*.31),ivory,.18,.29);
    if(slot===4)pair(side=>block(.4,.07,.39).rotateZ(side*.5),color,.46,.04);
  }
  if((floor===6&&slot===1)||(floor===4&&slot===9))pair(side=>drum(.02,.108,.49,4).rotateZ(-side*.22),ivory,.18,.49);
  if(slot===13)parts.push([drum(.22,.16,.135,6),gold,0,.42],[star(.1),red,0,.45,.2]);
  return parts;
}

export function monsterModel({floor,slot,name}) {
  const model=rig(floor), {coat,scarf,boot}=outfits[floor];
  const color=accents[floor-1], trim=slot%2?mint:gold;
  const face=slot===0&&floor===5?ivory:slot===0&&floor===6?ink:slot%2?color:coat;
  const body=[[drum(.26,.285,.36),coat,0,.33],[band(.273,.045),trim,0,.25]];
  const head=[[ball(.36,.34,.35),face],...signature(floor,slot,face)];
  for(const side of sides){
    body.push([bead(.12,.1,.16),boot,side*.15,.1,.04]);
    head.push([bead(.083,.105,.046),ivory,side*.134,.02,.323],
      [bead(.048,.071,.029),ink,side*.131,.014,.36],[bead(.018),ivory,side*.13,.051,.385]);
  }
  if(slot===3||slot===9)body.push([hoop(.33,.04),trim,0,.47,-.25]);
  if(slot===5)body.push([star(.16),gold,0,.34,.31]);
  if(slot===6||slot===7)body.push([ball(.38,.32,.39),color,0,.37],[band(.38,.03),ivory,0,.35]);
  if(slot===11)body.push([drum(.2,.2,.31),scarf,-.3,.34,.18],[band(.2,.03),ivory,-.3,.46,.18]);
  model.part(model.yaw,'coat',body);
  model.head=model.part(model.yaw,'head',head,0,.73,.01);
  const hand=[[bead(.1),trim]];
  if(slot<=1&&floor===4)hand.push([drum(.04,.04,.37),boot,0,.16],[drum(.1,.1,.28).rotateZ(1.57),gold,0,.38]);
  if(slot===6&&floor===6)hand.push([block(.14,.91,.06),gold,0,.3]);
  if(slot===9)hand.push([block(.25,.25,.08),gold,0,.17],[star(.1),ivory,0,.17,.05]);
  model.arm=model.part(model.yaw,'arm',hand,.324,.396,.14);
  if(slot===2){
    const plate=floor===5?drum(.11,.52,.26,8).rotateX(1.57):block(.79,.8,.13);
    model.shield=model.part(model.yaw,'shield',[[plate,floor===5?scarf:'#995337'],[star(.2),gold,0,0,.16]],0,.49,.47);
  }
  if(slot===4)model.pot=model.part(model.arm,'pot',[[ball(.18),color],[band(.165,.027),gold]],0,.23,.05);
  if(slot===8)model.drum=model.part(model.yaw,'drum',[[drum(.21,.23,.25),scarf],[band(.22,.041),gold,0,.11]],0,.39,.34);
  if(slot===10)model.reel=model.part(model.arm,'reel',[[hoop(.145,.043),gold],[drum(.06,.06,.2).rotateX(1.57),scarf]],0,.22,.09);
  model.yaw.scale.setScalar(slot===13?1.64:slot===2||slot===3?1.18:1);
  model.root.name=name;
  return model;
}
