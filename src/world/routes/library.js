import { ball, block, band, drum, pipe } from '../../entities/clayParts.js';
import { star } from '../../entities/enemyDetails.js';

const brass='#dc933b',gold='#ffcf62',ink='#252044',leather='#5e2547',teal='#168c9b';
const sides=[-1,1];

export function binding(){
  const parts=[[block(.56,.065,36.3),leather,0,.025],[block(1.41,.062,12.1),'#a70d40',1.05,.05,11.43],
    [block(1.4,1.84,.09),'#a70d40',1.05,-.89,17.5],[star(.47,.06).rotateX(-Math.PI/2),gold,1.05,.101,15.41]];
  for(const side of sides){
    parts.push([block(.067,.06,35.9),brass,.33*side,.031],
      [block(.053,.028,12.08),gold,1.05+side*.58,.084,11.44],
      [block(.048,1.83,.1),gold,1.05+side*.58,-.89,17.51]);
    for(const south of [-17.95,17.95]){
      const east=21.85*side;
      parts.push([block(.72,2.35,.63),brass,east,-.99,south],
        [block(.48,.32,.48).rotateY(.785),leather,east,.13,south],[ball(.21,.17,.21),teal,east,.29,south]);
    }
    for(let index=0;index<5;index++){
      const south=index*6-14;
      parts.push([block(.51,.54,1.8),index%2?teal:leather,side*22.28,-.73,south],
        [block(.55,.11,1.84),brass,side*22.29,-.43,south],
        [star(.27,.046).rotateX(-Math.PI/2),gold,side*22.28,-.35,south]);
    }
  }
  for(let index=0;index<17;index++){
    for(const side of sides)parts.push([block(.93,.055,.1).rotateY(side*.7),'#efb66a',0,.074,-16.62+index*2.04]);
  }
  for(const south of [-17.85,-8.4,.54,8.4,17.85]){
    parts.push([block(1.11,.15,.68),brass,0,.066,south],[block(.77,.18,.46),leather,0,.082,south],
      [block(.32,.19,.32).rotateY(.785),gold,0,.093,south]);
  }
  return parts;
}

export function inkpot(side){
  const parts=[[drum(.97,1.05,.22,12),ink,0,.14],[band(.94,.078,24),brass,0,.26],
    [drum(.92,.84,.53,12),'#413477',0,.52],[drum(.55,.92,.34,12),ink,0,.96],
    [drum(.61,.55,.28,16),brass,0,1.2],[drum(.45,.45,.05,16),ink,0,1.36],
    [band(.56,.084,24),gold,0,1.35],[star(.32,.082),gold,0,.67,.94],
    [pipe(.068,[[0,1.3,0],[side*.82,2.59,.1],[side*1.49,3.42,.09],[side*2.25,4.16,-.31]]),'#ffebae']];
  for(let index=0;index<12;index++){
    const along=index/11,width=.61*Math.sin(Math.PI*(.08+along*.9))**.62;
    const east=side*(.56+1.59*along),height=2.2+1.94*along,depth=-.04-.36*along**3;
    for(const edge of sides){
      const slope=side*(edge>0?1.36:-.33);
      const size=width*(index===5&&edge===1?.55:1);
      parts.push([ball(.16,size,.104).rotateZ(-slope),edge>0?'#148a9f':'#47cec2',
        east+Math.sin(slope)*size*.72,height+Math.cos(slope)*size*.72,depth]);
    }
  }
  for(let index=0;index<8;index++){
    const angle=index*Math.PI/4;
    parts.push([star(.17,.028).rotateX(-Math.PI/2),gold,Math.sin(angle)*1.57,.17,Math.cos(angle)*1.57]);
  }
  return parts;
}
