// Node没有Canvas：只替换纹理绘制接口，保留真实Three模型、物理与战斗逻辑。
export function installCanvas(t){
 const previous=globalThis.document;
 const gradient={addColorStop(){}};
 const paint=new Proxy({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),measureText:text=>({width:String(text).length*12}),createRadialGradient:()=>gradient,createLinearGradient:()=>gradient},{get(target,key){return key in target?target[key]:()=>{};}});
 globalThis.document={createElement(tag){if(tag!=='canvas')throw new Error(`测试只允许Canvas纹理，收到${tag}`);return {width:0,height:0,getContext:()=>paint};}};
 t.after(()=>{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;});
}
